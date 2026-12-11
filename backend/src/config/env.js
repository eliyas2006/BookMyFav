import 'dotenv/config';

const VALID_NODE_ENVS = new Set(['development', 'production', 'test']);

function parsePort(rawPort) {
  const value = rawPort ?? '3000';
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT "${value}". Expected an integer between 1 and 65535.`);
  }
  return port;
}

function parseNodeEnv(rawEnv) {
  const nodeEnv = (rawEnv ?? 'development').trim();
  if (!VALID_NODE_ENVS.has(nodeEnv)) {
    throw new Error(
      `Invalid NODE_ENV "${nodeEnv}". Expected one of: ${[...VALID_NODE_ENVS].join(', ')}.`
    );
  }
  return nodeEnv;
}

function parseHost(rawHost) {
  const host = (rawHost ?? '0.0.0.0').trim();
  if (!host) {
    throw new Error('Invalid HOST. Expected a non-empty hostname or IP address.');
  }
  return host;
}

function parseCorsOrigins(rawOrigin) {
  const value = (rawOrigin ?? 'http://localhost:5173').trim();
  if (!value || value === '*') {
    throw new Error(
      'Invalid CORS_ORIGIN. Provide an explicit origin (e.g. http://localhost:5173) instead of wildcard or empty value.'
    );
  }

  const origins = value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (origins.length === 0 || origins.includes('*')) {
    throw new Error('Invalid CORS_ORIGIN list. Explicit origins are required.');
  }

  return Object.freeze(origins);
}

function parseMongoUri(rawUri) {
  const uri = (rawUri ?? '').trim();
  if (!uri) {
    throw new Error('Missing MONGO_URI environment variable.');
  }
  if (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
    throw new Error('Invalid MONGO_URI format. Must start with mongodb:// or mongodb+srv://.');
  }
  if (uri.includes('<username>') || uri.includes('<password>') || uri.includes('<cluster-url>')) {
    throw new Error('MONGO_URI still contains placeholder values. Set real Atlas credentials in .env.');
  }
  return uri;
}

function parseJwtSecret(rawSecret) {
  const secret = (rawSecret ?? '').trim();
  if (!secret) {
    throw new Error('Missing JWT_SECRET environment variable.');
  }
  if (
    secret.length < 32 ||
    secret.includes('replace-with-') ||
    secret === 'your-long-random-secret'
  ) {
    throw new Error(
      'Weak or placeholder JWT_SECRET. Provide a random secret of at least 32 characters.'
    );
  }
  return secret;
}

function parseJwtExpiresIn(rawExpiresIn) {
  const value = (rawExpiresIn ?? '7d').trim();
  if (!value) {
    throw new Error('Invalid JWT_EXPIRES_IN environment variable.');
  }
  return value;
}

const nodeEnv = parseNodeEnv(process.env.NODE_ENV);

export const env = Object.freeze({
  port: parsePort(process.env.PORT),
  host: parseHost(process.env.HOST),
  nodeEnv,
  isProduction: nodeEnv === 'production',
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN),
  mongoUri: parseMongoUri(process.env.MONGO_URI),
  jwtSecret: parseJwtSecret(process.env.JWT_SECRET),
  jwtExpiresIn: parseJwtExpiresIn(process.env.JWT_EXPIRES_IN),
});
