import { Router } from 'express';
import mongoose from 'mongoose';
import { authenticate, authorizeAdmin } from '../middlewares/auth.js';
import Booking from '../models/Booking.js';
import Event from '../models/Event.js';
import Venue from '../models/Venue.js';

const eventsRouter = Router();

const ALLOWED_STATUSES = new Set(['upcoming', 'live', 'completed', 'cancelled']);

function createHttpError(message, statusCode, name = 'ValidationError') {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.name = name;
  return err;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function validateParticipants(participants) {
  if (!Array.isArray(participants) || participants.length === 0) {
    throw createHttpError('At least one participating team or participant is required.', 400);
  }

  return participants.map((item, idx) => {
    const name = typeof item?.name === 'string' ? item.name.trim() : '';
    const shortCode = typeof item?.shortCode === 'string' ? item.shortCode.trim().toUpperCase() : '';
    if (!name) {
      throw createHttpError(`Participant at index ${idx} must have a name.`, 400);
    }
    return { name, shortCode };
  });
}

function validateTicketCategories(categories, existingCategories = []) {
  if (!Array.isArray(categories) || categories.length === 0) {
    throw createHttpError('At least one ticket category is required.', 400);
  }

  const existingById = new Map(existingCategories.map((cat) => [String(cat._id), cat]));

  return categories.map((cat, idx) => {
    const name = typeof cat?.name === 'string' ? cat.name.trim() : '';
    const standLabel = typeof cat?.standLabel === 'string' ? cat.standLabel.trim() : '';
    const perks = typeof cat?.perks === 'string' ? cat.perks.trim() : '';
    const price = Number(cat?.price);
    const totalQuantity = Number(cat?.totalQuantity);

    if (!name) {
      throw createHttpError(`Ticket category at index ${idx} must have a name.`, 400);
    }
    if (Number.isNaN(price) || price < 0) {
      throw createHttpError(`Ticket category "${name}" price cannot be negative.`, 400);
    }
    if (!Number.isInteger(totalQuantity) || totalQuantity < 0) {
      throw createHttpError(`Ticket category "${name}" totalQuantity must be a non-negative integer.`, 400);
    }

    const existingMatch = cat?._id ? existingById.get(String(cat._id)) : null;
    const rawAvailable =
      cat?.availableQuantity !== undefined
        ? Number(cat.availableQuantity)
        : existingMatch
          ? existingMatch.availableQuantity
          : totalQuantity;

    if (!Number.isInteger(rawAvailable) || rawAvailable < 0) {
      throw createHttpError(`Ticket category "${name}" availableQuantity must be a non-negative integer.`, 400);
    }
    if (rawAvailable > totalQuantity) {
      throw createHttpError(
        `Ticket category "${name}" availableQuantity (${rawAvailable}) cannot exceed totalQuantity (${totalQuantity}).`,
        400
      );
    }

    const mapped = {
      name,
      standLabel,
      perks,
      price,
      totalQuantity,
      availableQuantity: rawAvailable,
    };

    if (existingMatch) {
      mapped._id = existingMatch._id;
    } else if (cat?._id && mongoose.Types.ObjectId.isValid(cat._id)) {
      mapped._id = cat._id;
    }

    return mapped;
  });
}

eventsRouter.get('/', async (req, res) => {
  const sport = typeof req.query.sport === 'string' ? req.query.sport.trim().toLowerCase() : '';
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const statusParam = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : '';
  const sortParam = typeof req.query.sort === 'string' ? req.query.sort.trim().toLowerCase() : 'date-asc';

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));

  const filter = {};

  if (statusParam === 'all') {
    // Allow explicit listing across all statuses when requested
  } else if (statusParam && ALLOWED_STATUSES.has(statusParam)) {
    filter.status = statusParam;
  } else {
    filter.status = { $in: ['upcoming', 'live'] };
  }

  if (sport && sport !== 'all') {
    filter.sport = sport;
  }

  if (city && city.toLowerCase() !== 'all') {
    const cityVenues = await Venue.find({
      city: new RegExp(`^${escapeRegex(city)}$`, 'i'),
    }).select('_id');
    filter.venue = { $in: cityVenues.map((v) => v._id) };
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: regex }, { 'participants.name': regex }, { league: regex }];
  }

  const sortOrder = sortParam === 'date-desc' ? { eventDate: -1 } : { eventDate: 1 };

  const [events, total] = await Promise.all([
    Event.find(filter)
      .select('-__v')
      .populate('venue', 'name city state address')
      .sort(sortOrder)
      .skip((page - 1) * limit)
      .limit(limit),
    Event.countDocuments(filter),
  ]);

  res.status(200).json({
    events,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

eventsRouter.get('/:slug', async (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  if (!slug) {
    throw createHttpError('Event slug is required.', 400);
  }

  const event = await Event.findOne({ slug })
    .select('-__v')
    .populate('venue', 'name city state address capacity');

  if (!event) {
    throw createHttpError('Event not found.', 404, 'NotFoundError');
  }

  res.status(200).json({ event });
});

eventsRouter.post('/', authenticate, authorizeAdmin, async (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const rawSlug = typeof req.body?.slug === 'string' ? req.body.slug : title;
  const slug = slugify(rawSlug);
  const sport = typeof req.body?.sport === 'string' ? req.body.sport.trim().toLowerCase() : '';
  const league = typeof req.body?.league === 'string' ? req.body.league.trim() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  const image = typeof req.body?.image === 'string' ? req.body.image.trim() : '';
  const venueId = req.body?.venue;
  const eventDate = new Date(req.body?.eventDate);
  const status = typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : 'upcoming';

  if (!title) {
    throw createHttpError('Event title is required.', 400);
  }
  if (!slug) {
    throw createHttpError('A valid URL-friendly slug is required.', 400);
  }
  if (!sport) {
    throw createHttpError('Sport is required.', 400);
  }
  if (!description) {
    throw createHttpError('Event description is required.', 400);
  }
  if (!venueId || !mongoose.Types.ObjectId.isValid(venueId)) {
    throw createHttpError('A valid venue ID is required.', 400);
  }
  if (Number.isNaN(eventDate.getTime())) {
    throw createHttpError('A valid eventDate is required.', 400);
  }
  if (!ALLOWED_STATUSES.has(status)) {
    throw createHttpError('Status must be upcoming, live, completed, or cancelled.', 400);
  }

  const venueExists = await Venue.exists({ _id: venueId });
  if (!venueExists) {
    throw createHttpError('Referenced venue does not exist.', 404, 'NotFoundError');
  }

  const participants = validateParticipants(req.body?.participants);
  const ticketCategories = validateTicketCategories(req.body?.ticketCategories);

  let created;
  try {
    created = await Event.create({
      title,
      slug,
      sport,
      league,
      participants,
      venue: venueId,
      eventDate,
      description,
      image,
      status,
      ticketCategories,
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw createHttpError('An event with this slug already exists.', 409, 'ConflictError');
    }
    throw err;
  }

  const populated = await Event.findById(created._id)
    .select('-__v')
    .populate('venue', 'name city state address');

  res.status(201).json({ event: populated });
});

eventsRouter.put('/:id', authenticate, authorizeAdmin, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError('Invalid event ID.', 400);
  }

  const existing = await Event.findById(id);
  if (!existing) {
    throw createHttpError('Event not found.', 404, 'NotFoundError');
  }

  if (req.body?.title !== undefined) {
    if (typeof req.body.title !== 'string' || !req.body.title.trim()) {
      throw createHttpError('Event title must be a non-empty string.', 400);
    }
    existing.title = req.body.title.trim();
  }

  if (req.body?.slug !== undefined) {
    const nextSlug = slugify(req.body.slug);
    if (!nextSlug) {
      throw createHttpError('Event slug must be valid.', 400);
    }
    existing.slug = nextSlug;
  }

  if (req.body?.sport !== undefined) {
    if (typeof req.body.sport !== 'string' || !req.body.sport.trim()) {
      throw createHttpError('Sport must be a non-empty string.', 400);
    }
    existing.sport = req.body.sport.trim().toLowerCase();
  }

  if (req.body?.league !== undefined) {
    existing.league = typeof req.body.league === 'string' ? req.body.league.trim() : '';
  }

  if (req.body?.description !== undefined) {
    if (typeof req.body.description !== 'string' || !req.body.description.trim()) {
      throw createHttpError('Event description must be a non-empty string.', 400);
    }
    existing.description = req.body.description.trim();
  }

  if (req.body?.image !== undefined) {
    existing.image = typeof req.body.image === 'string' ? req.body.image.trim() : '';
  }

  if (req.body?.venue !== undefined) {
    if (!mongoose.Types.ObjectId.isValid(req.body.venue)) {
      throw createHttpError('Invalid venue ID.', 400);
    }
    const venueExists = await Venue.exists({ _id: req.body.venue });
    if (!venueExists) {
      throw createHttpError('Referenced venue does not exist.', 404, 'NotFoundError');
    }
    existing.venue = req.body.venue;
  }

  if (req.body?.eventDate !== undefined) {
    const parsedDate = new Date(req.body.eventDate);
    if (Number.isNaN(parsedDate.getTime())) {
      throw createHttpError('Invalid eventDate.', 400);
    }
    existing.eventDate = parsedDate;
  }

  if (req.body?.participants !== undefined) {
    existing.participants = validateParticipants(req.body.participants);
  }

  if (req.body?.ticketCategories !== undefined) {
    existing.ticketCategories = validateTicketCategories(
      req.body.ticketCategories,
      existing.ticketCategories
    );
  }

  try {
    await existing.save();
  } catch (err) {
    if (err?.code === 11000) {
      throw createHttpError('An event with this slug already exists.', 409, 'ConflictError');
    }
    throw err;
  }

  const updated = await Event.findById(existing._id)
    .select('-__v')
    .populate('venue', 'name city state address');

  res.status(200).json({ event: updated });
});

eventsRouter.patch('/:id/status', authenticate, authorizeAdmin, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError('Invalid event ID.', 400);
  }

  const status = typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : '';
  if (!ALLOWED_STATUSES.has(status)) {
    throw createHttpError(
      'Invalid status. Allowed values: upcoming, live, completed, cancelled.',
      400
    );
  }

  const event = await Event.findByIdAndUpdate(
    id,
    { status },
    { new: true, runValidators: true }
  )
    .select('-__v')
    .populate('venue', 'name city state address');

  if (!event) {
    throw createHttpError('Event not found.', 404, 'NotFoundError');
  }

  res.status(200).json({ event });
});

eventsRouter.delete('/:id', authenticate, authorizeAdmin, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError('Invalid event ID.', 400);
  }

  const hasBookings = await Booking.exists({ event: id });
  if (hasBookings) {
    throw createHttpError(
      'Cannot delete event because bookings already exist for this event.',
      409,
      'ConflictError'
    );
  }

  const deleted = await Event.findByIdAndDelete(id);
  if (!deleted) {
    throw createHttpError('Event not found.', 404, 'NotFoundError');
  }

  res.status(200).json({ message: 'Event deleted successfully.' });
});

export default eventsRouter;
