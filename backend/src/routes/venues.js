import { Router } from 'express';
import mongoose from 'mongoose';
import { authenticate, authorizeAdmin } from '../middlewares/auth.js';
import Event from '../models/Event.js';
import Venue from '../models/Venue.js';

const venuesRouter = Router();

function createHttpError(message, statusCode, name = 'ValidationError') {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.name = name;
  return err;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

venuesRouter.get('/', async (req, res) => {
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  const filter = {};

  if (city && city.toLowerCase() !== 'all') {
    filter.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
  }

  const venues = await Venue.find(filter).select('-__v').sort({ city: 1, name: 1 });
  res.status(200).json({ venues });
});

venuesRouter.get('/:id', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError('Invalid venue ID.', 400);
  }

  const venue = await Venue.findById(id).select('-__v');
  if (!venue) {
    throw createHttpError('Venue not found.', 404, 'NotFoundError');
  }

  res.status(200).json({ venue });
});

venuesRouter.post('/', authenticate, authorizeAdmin, async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
  const state = typeof req.body?.state === 'string' ? req.body.state.trim() : '';
  const address = typeof req.body?.address === 'string' ? req.body.address.trim() : '';
  const capacity = Number(req.body?.capacity);

  if (!name || !city || !state || !address) {
    throw createHttpError('Name, city, state, and address are required.', 400);
  }

  if (!Number.isInteger(capacity) || capacity < 1) {
    throw createHttpError('Stadium capacity must be an integer greater than 0.', 400);
  }

  let venue;
  try {
    venue = await Venue.create({ name, city, state, address, capacity });
  } catch (err) {
    if (err?.code === 11000) {
      throw createHttpError('A venue with this name already exists in this city.', 409, 'ConflictError');
    }
    throw err;
  }

  res.status(201).json({ venue });
});

venuesRouter.put('/:id', authenticate, authorizeAdmin, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError('Invalid venue ID.', 400);
  }

  const updates = {};
  for (const field of ['name', 'city', 'state', 'address']) {
    if (req.body?.[field] !== undefined) {
      if (typeof req.body[field] !== 'string' || !req.body[field].trim()) {
        throw createHttpError(`Field "${field}" must be a non-empty string.`, 400);
      }
      updates[field] = req.body[field].trim();
    }
  }

  if (req.body?.capacity !== undefined) {
    const capacity = Number(req.body.capacity);
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw createHttpError('Stadium capacity must be an integer greater than 0.', 400);
    }
    updates.capacity = capacity;
  }

  if (Object.keys(updates).length === 0) {
    throw createHttpError('No valid venue fields provided for update.', 400);
  }

  let venue;
  try {
    venue = await Venue.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).select('-__v');
  } catch (err) {
    if (err?.code === 11000) {
      throw createHttpError('A venue with this name already exists in this city.', 409, 'ConflictError');
    }
    throw err;
  }

  if (!venue) {
    throw createHttpError('Venue not found.', 404, 'NotFoundError');
  }

  res.status(200).json({ venue });
});

venuesRouter.delete('/:id', authenticate, authorizeAdmin, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError('Invalid venue ID.', 400);
  }

  const hasEvents = await Event.exists({ venue: id });
  if (hasEvents) {
    throw createHttpError(
      'Cannot delete venue because one or more events are associated with it.',
      409,
      'ConflictError'
    );
  }

  const deleted = await Venue.findByIdAndDelete(id);
  if (!deleted) {
    throw createHttpError('Venue not found.', 404, 'NotFoundError');
  }

  res.status(200).json({ message: 'Venue deleted successfully.' });
});

export default venuesRouter;
