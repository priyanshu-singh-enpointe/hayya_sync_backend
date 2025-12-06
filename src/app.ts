/**
 * Express Application Setup
 * 
 * This module configures and exports the Express application.
 * It sets up all middleware, routes, and error handlers.
 * 
 * Usage:
 *   import app from './app';
 *   const server = app.listen(port);
 */

import express, { Application } from 'express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import config from './config';
import routes from './routes';
import {
  securityMiddleware,
  corsMiddleware,
  rateLimitMiddleware,
  requestIdMiddleware,
} from './middleware/security.middleware';
import { loggingMiddleware } from './middleware/logging.middleware';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import logger from './utils/logger';

/**
 * Create Express application
 */
const app: Application = express();

/**
 * Trust proxy (for rate limiting and IP detection behind reverse proxy)
 */
app.set('trust proxy', 1);

/**
 * Security middleware
 * Must be applied before other middleware
 */
app.use(securityMiddleware);

/**
 * CORS middleware
 * Allows cross-origin requests from configured origins
 */
app.use(corsMiddleware);

/**
 * Request ID middleware
 * Adds unique ID to each request for tracking
 */
app.use(requestIdMiddleware);

/**
 * Compression middleware
 * Compresses response bodies for better performance
 */
app.use(compression());

/**
 * Body parsing middleware
 * Parses JSON and URL-encoded request bodies
 */
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

/**
 * Cookie parser middleware
 * Parses cookies from request headers
 */
app.use(cookieParser());

/**
 * Logging middleware
 * Logs all HTTP requests
 */
app.use(loggingMiddleware);

/**
 * Rate limiting middleware
 * Limits requests per IP address
 */
app.use(`${config.api.prefix}/`, rateLimitMiddleware);

/**
 * API routes
 * All API endpoints are mounted under /api
 */
app.use(config.api.prefix, routes);

/**
 * 404 Not Found handler
 * Must be before error handler
 */
app.use(notFoundHandler);

/**
 * Error handler middleware
 * Must be the last middleware
 */
app.use(errorHandler);

/**
 * Log application startup
 */
logger.info('Express application configured', {
  environment: config.server.env,
  apiPrefix: config.api.prefix,
  apiVersion: config.api.version,
});

export default app;

