import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import User from '../models/User.js';

function createHttpError(message, statusCode, name = 'AuthenticationError') {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.name = name;
  return err;
}

export async function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(createHttpError('Authentication token is required.', 401));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(createHttpError('Authentication token is required.', 401));
    return;
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    next(createHttpError('Invalid or expired authentication token.', 401));
    return;
  }

  if (!payload?.sub || !mongoose.Types.ObjectId.isValid(payload.sub)) {
    next(createHttpError('Invalid authentication token payload.', 401));
    return;
  }

  const user = await User.findById(payload.sub).select('-passwordHash');
  if (!user) {
    next(createHttpError('User account no longer exists.', 401));
    return;
  }

  req.user = user;
  next();
}

export function authorizeAdmin(req, _res, next) {
  if (!req.user) {
    next(createHttpError('Authentication required.', 401));
    return;
  }

  if (req.user.role !== 'admin') {
    next(createHttpError('Admin access is required for this resource.', 403, 'AuthorizationError'));
    return;
  }

  next();
}
