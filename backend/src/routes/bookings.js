import { Router } from 'express';
import mongoose from 'mongoose';
import { authenticate, authorizeAdmin } from '../middlewares/auth.js';
import Booking from '../models/Booking.js';
import Event from '../models/Event.js';
import User from '../models/User.js';
import Venue from '../models/Venue.js';
import {
  calculateBookingPricing,
  generateBookingReference,
  MAX_TICKETS_PER_ORDER,
} from '../utils/bookingPricing.js';

const bookingsRouter = Router();

function createHttpError(message, statusCode, name = 'ValidationError') {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.name = name;
  return err;
}

function formatBookingResponse(booking) {
  const obj = booking.toObject ? booking.toObject() : booking;
  const subtotal = obj.unitPrice * obj.quantity;
  const bookingFee = Math.max(0, obj.totalAmount - subtotal);

  return {
    ...obj,
    subtotal,
    bookingFee,
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

bookingsRouter.use(authenticate);

bookingsRouter.get('/admin/summary', authorizeAdmin, async (_req, res) => {
  const [
    totalEvents,
    totalVenues,
    totalBookings,
    confirmedBookings,
    cancelledBookings,
    totalUsers,
  ] = await Promise.all([
    Event.countDocuments(),
    Venue.countDocuments(),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'confirmed' }),
    Booking.countDocuments({ status: 'cancelled' }),
    User.countDocuments(),
  ]);

  res.status(200).json({
    summary: {
      totalEvents,
      totalVenues,
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      totalUsers,
    },
  });
});

bookingsRouter.get('/admin', authorizeAdmin, async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const statusParam = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const filter = {};
  if (statusParam === 'confirmed' || statusParam === 'cancelled') {
    filter.status = statusParam;
  }
  if (search) {
    filter.bookingReference = new RegExp(escapeRegex(search), 'i');
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .select('-__v')
      .populate('user', 'name email role')
      .populate({
        path: 'event',
        select: 'title slug sport league eventDate status venue',
        populate: { path: 'venue', select: 'name city' },
      })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  res.status(200).json({
    bookings: bookings.map(formatBookingResponse),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

bookingsRouter.post('/', async (req, res) => {
  const eventId = req.body?.eventId;
  const ticketCategoryId = req.body?.ticketCategoryId;
  const quantity = Number(req.body?.quantity);

  if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
    throw createHttpError('A valid eventId is required.', 400);
  }

  if (!ticketCategoryId || !mongoose.Types.ObjectId.isValid(ticketCategoryId)) {
    throw createHttpError('A valid ticketCategoryId is required.', 400);
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    throw createHttpError('Quantity must be a positive integer.', 400);
  }

  if (quantity > MAX_TICKETS_PER_ORDER) {
    throw createHttpError(
      `Maximum ${MAX_TICKETS_PER_ORDER} tickets are allowed per order.`,
      400
    );
  }

  const session = await mongoose.startSession();
  let createdBookingId;

  try {
    session.startTransaction();

    const event = await Event.findById(eventId).session(session);
    if (!event) {
      throw createHttpError('Event not found.', 404, 'NotFoundError');
    }

    if (event.status !== 'upcoming') {
      throw createHttpError(
        `Bookings are only allowed for upcoming events (current status: ${event.status}).`,
        409,
        'ConflictError'
      );
    }

    const category = event.ticketCategories.id(ticketCategoryId);
    if (!category) {
      throw createHttpError('Ticket category not found for this event.', 404, 'NotFoundError');
    }

    if (category.availableQuantity < quantity) {
      throw createHttpError(
        `Insufficient tickets available. Only ${category.availableQuantity} remaining in ${category.name}.`,
        409,
        'ConflictError'
      );
    }

    const decrementedEvent = await Event.findOneAndUpdate(
      {
        _id: event._id,
        status: 'upcoming',
        ticketCategories: {
          $elemMatch: {
            _id: category._id,
            availableQuantity: { $gte: quantity },
          },
        },
      },
      {
        $inc: { 'ticketCategories.$.availableQuantity': -quantity },
      },
      { new: true, session }
    );

    if (!decrementedEvent) {
      throw createHttpError(
        'Tickets are no longer available in the requested quantity.',
        409,
        'ConflictError'
      );
    }

    const pricing = calculateBookingPricing(category.price, quantity);
    const bookingReference = generateBookingReference();

    const [createdBooking] = await Booking.create(
      [
        {
          bookingReference,
          user: req.user._id,
          event: event._id,
          ticketCategoryId: category._id,
          ticketCategoryName: category.name,
          quantity: pricing.quantity,
          unitPrice: pricing.unitPrice,
          totalAmount: pricing.totalAmount,
          status: 'confirmed',
        },
      ],
      { session }
    );

    createdBookingId = createdBooking._id;
    await session.commitTransaction();
  } catch (err) {
    try {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
    } catch {
      // Ignore abort errors
    }

    if (err?.statusCode) {
      throw err;
    }
    throw createHttpError(
      'Unable to complete ticket reservation. Please try again.',
      500,
      'BookingError'
    );
  } finally {
    await session.endSession();
  }

  const booking = await Booking.findById(createdBookingId)
    .select('-__v')
    .populate({
      path: 'event',
      select: 'title slug sport league eventDate image status venue',
      populate: { path: 'venue', select: 'name city state address' },
    });

  res.status(201).json({
    booking: formatBookingResponse(booking),
  });
});

bookingsRouter.get('/my', async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));

  const filter = { user: req.user._id };

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .select('-__v')
      .populate({
        path: 'event',
        select: 'title slug sport league eventDate image status venue',
        populate: { path: 'venue', select: 'name city state address' },
      })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  res.status(200).json({
    bookings: bookings.map(formatBookingResponse),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

bookingsRouter.get('/:reference', async (req, res) => {
  const reference = String(req.params.reference || '').trim().toUpperCase();
  if (!reference) {
    throw createHttpError('Booking reference is required.', 400);
  }

  const booking = await Booking.findOne({
    bookingReference: reference,
    user: req.user._id,
  })
    .select('-__v')
    .populate({
      path: 'event',
      select: 'title slug sport league eventDate image status venue',
      populate: { path: 'venue', select: 'name city state address' },
    });

  if (!booking) {
    throw createHttpError('Booking not found.', 404, 'NotFoundError');
  }

  res.status(200).json({
    booking: formatBookingResponse(booking),
  });
});

bookingsRouter.patch('/:reference/cancel', async (req, res) => {
  const reference = String(req.params.reference || '').trim().toUpperCase();
  if (!reference) {
    throw createHttpError('Booking reference is required.', 400);
  }

  const session = await mongoose.startSession();
  let cancelledBookingId;

  try {
    session.startTransaction();

    const booking = await Booking.findOne({
      bookingReference: reference,
      user: req.user._id,
    }).session(session);

    if (!booking) {
      throw createHttpError('Booking not found.', 404, 'NotFoundError');
    }

    if (booking.status === 'cancelled') {
      throw createHttpError('This booking has already been cancelled.', 409, 'ConflictError');
    }

    const cancelledBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        user: req.user._id,
        status: 'confirmed',
      },
      { $set: { status: 'cancelled' } },
      { new: true, session }
    );

    if (!cancelledBooking) {
      throw createHttpError('This booking has already been cancelled.', 409, 'ConflictError');
    }

    const event = await Event.findById(booking.event).session(session);
    if (!event) {
      throw createHttpError(
        'Associated event no longer exists; cancellation could not be completed.',
        409,
        'ConflictError'
      );
    }

    const category = event.ticketCategories.id(booking.ticketCategoryId);
    if (!category) {
      throw createHttpError(
        'Original ticket category no longer exists; cancellation could not be completed.',
        409,
        'ConflictError'
      );
    }

    const restoredEvent = await Event.findOneAndUpdate(
      {
        _id: event._id,
        ticketCategories: {
          $elemMatch: {
            _id: category._id,
            availableQuantity: { $lte: category.totalQuantity - booking.quantity },
          },
        },
      },
      {
        $inc: { 'ticketCategories.$.availableQuantity': booking.quantity },
      },
      { new: true, session }
    );

    if (!restoredEvent) {
      throw createHttpError(
        'Cannot restore tickets beyond the category total capacity.',
        409,
        'ConflictError'
      );
    }

    cancelledBookingId = cancelledBooking._id;
    await session.commitTransaction();
  } catch (err) {
    try {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
    } catch {
      // Ignore abort errors
    }

    if (err?.statusCode) {
      throw err;
    }
    throw createHttpError(
      'Unable to cancel booking right now. Please try again.',
      500,
      'BookingError'
    );
  } finally {
    await session.endSession();
  }

  const updated = await Booking.findById(cancelledBookingId)
    .select('-__v')
    .populate({
      path: 'event',
      select: 'title slug sport league eventDate image status venue',
      populate: { path: 'venue', select: 'name city state address' },
    });

  res.status(200).json({
    booking: formatBookingResponse(updated),
    message: 'Booking cancelled and ticket availability restored.',
  });
});

export default bookingsRouter;
