

import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

const server = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  host: process.env.HOST || 'localhost',
  isDevelopment: process.env.NODE_ENV === 'development',
  isProduction: process.env.NODE_ENV === 'production',
};

const api = {
  version: process.env.API_VERSION || 'v1',
  prefix: process.env.API_PREFIX || '/api',
};

const cors = {
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: process.env.CORS_CREDENTIALS === 'true',
};

const rateLimit = {
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
  maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
};

const logging = {
  level: process.env.LOG_LEVEL || 'info',
  filePath: process.env.LOG_FILE_PATH || './logs/app.log',
};

const database = {
  url: process.env.DATABASE_URL,
  poolMin: parseInt(process.env.DATABASE_POOL_MIN || '2', 10),
  poolMax: parseInt(process.env.DATABASE_POOL_MAX || '10', 10),
};

const externalApis = {
  tmdbApiKey: process.env.TMDB_API_KEY,
  cinemaApiKey: process.env.CINEMA_API_KEY,
};

const vistaApi = {
  baseUrl: process.env.VISTA_API_BASE_URL || 'https://uatvista.novocinemas.com/WSVistaWebClient/OData.svc',
  token: process.env.VISTA_API_TOKEN || '420077A0-BABD-43F8-9156-7E8C5E429061',
};

const jwt = {
  secret: process.env.JWT_SECRET || 'default-secret-change-in-production',
  expiresIn: process.env.JWT_EXPIRES_IN || '24h',
};

const cron = {
  enabled: process.env.CRON_ENABLED !== 'false', // Default: enabled
  movieSyncInterval: process.env.CRON_MOVIE_SYNC_INTERVAL || '*/1 * * * *', // Every 1 minute (for testing)
  cinemaSyncInterval: process.env.CRON_CINEMA_SYNC_INTERVAL || '*/1 * * * *', // Every 1 minute (for testing)
  scheduleSyncInterval: process.env.CRON_SCHEDULE_SYNC_INTERVAL || '*/1 * * * *', // Every 1 minute (for testing)
  clientSyncInterval: process.env.CRON_CLIENT_SYNC_INTERVAL || '*/1 * * * *', // Every 1 minute (for testing)
  clubSyncInterval: process.env.CRON_CLUB_SYNC_INTERVAL || '*/1 * * * *', // Every 1 minute (for testing)
  filmGenreSyncInterval: process.env.CRON_FILM_GENRE_SYNC_INTERVAL || '*/1 * * * *', // Every 1 minute (for testing)
  languageSyncInterval: process.env.CRON_LANGUAGE_SYNC_INTERVAL || '*/1 * * * *', // Every 1 minute (for testing)
  countrySyncInterval: process.env.CRON_COUNTRY_SYNC_INTERVAL || '*/1 * * * *', // Every 1 minute (for testing)
  scheduledFilmSyncInterval: process.env.CRON_SCHEDULED_FILM_SYNC_INTERVAL || '*/1 * * * *', // Every 1 minute (for testing)
  timezone: process.env.CRON_TIMEZONE || process.env.TZ || 'UTC', // Use TZ env var if available
  runOnStartup: process.env.CRON_RUN_ON_STARTUP === 'true', // Default: false
};

const validateConfig = (): void => {
  const required: string[] = [];
  
  if (required.length > 0) {
    throw new Error(`Missing required environment variables: ${required.join(', ')}`);
  }
};

validateConfig();

const config = {
  server,
  api,
  cors,
  rateLimit,
  logging,
  database,
  externalApis,
  vistaApi,
  cron,
  jwt,
};

export default config;

