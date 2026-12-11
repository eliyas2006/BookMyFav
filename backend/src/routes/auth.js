import bcrypt from 'bcryptjs';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { authenticate } from '../middlewares/auth.js';
import User from '../models/User.js';

const authRouter = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_SALT_ROUNDS = 12;

function createError(message, statusCode, name = 'ValidationError') {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.name = name;
  return error;
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );
}

authRouter.post('/register', async (req, res) => {
  const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!rawName || rawName.length < 2 || rawName.length > 100) {
    throw createError('Full name must be between 2 and 100 characters.', 400);
  }

  if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
    throw createError('Please provide a valid email address.', 400);
  }

  if (!rawPassword || rawPassword.length < 8) {
    throw createError('Password must be at least 8 characters long.', 400);
  }

  const existingUser = await User.findOne({ email: rawEmail });
  if (existingUser) {
    throw createError('An account with this email already exists.', 409, 'ConflictError');
  }

  const passwordHash = await bcrypt.hash(rawPassword, BCRYPT_SALT_ROUNDS);

  let createdUser;
  try {
    createdUser = await User.create({
      name: rawName,
      email: rawEmail,
      passwordHash,
      role: 'user',
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw createError('An account with this email already exists.', 409, 'ConflictError');
    }
    throw err;
  }

  const token = signAuthToken(createdUser);

  res.status(201).json({
    user: sanitizeUser(createdUser),
    token,
  });
});

authRouter.post('/login', async (req, res) => {
  const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!rawEmail || !EMAIL_REGEX.test(rawEmail) || !rawPassword) {
    throw createError('Valid email and password are required.', 400);
  }

  const user = await User.findOne({ email: rawEmail }).select('+passwordHash');
  if (!user) {
    throw createError('Invalid email or password.', 401, 'AuthenticationError');
  }

  const isPasswordValid = await bcrypt.compare(rawPassword, user.passwordHash);
  if (!isPasswordValid) {
    throw createError('Invalid email or password.', 401, 'AuthenticationError');
  }

  const token = signAuthToken(user);

  res.status(200).json({
    user: sanitizeUser(user),
    token,
  });
});

authRouter.get('/me', authenticate, (req, res) => {
  res.status(200).json({
    user: sanitizeUser(req.user),
  });
});

export default authRouter;
