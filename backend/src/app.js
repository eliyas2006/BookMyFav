import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import authRouter from './routes/auth.js';
import bookingsRouter from './routes/bookings.js';
import eventsRouter from './routes/events.js';
import healthRouter from './routes/health.js';
import usersRouter from './routes/users.js';
import venuesRouter from './routes/venues.js';

const app = express();

// Basic request logging
app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs}ms`
    );
  });
  next();
});

// Restricted CORS for configured frontend origin(s)
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      const corsError = new Error(`Origin ${origin} is not allowed by CORS`);
      corsError.name = 'CorsError';
      corsError.statusCode = 403;
      callback(corsError);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  })
);

app.use(express.json());

// Routes
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/events', eventsRouter);
app.use('/api/venues', venuesRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/users', usersRouter);

// Centralized 404 and error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
