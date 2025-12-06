

import logger from '../utils/logger';
import { initializeDatabase, checkDatabaseHealth } from '../helpers/database.helper';
import { startCronJobs } from '../helpers/cron.helper';
import config from '../config';

export const runStartupHooks = async (): Promise<void> => {
  logger.info('Starting application startup hooks...');

  try {
    // In development, make database connection non-blocking for faster startup
    const isDevelopment = config.server.isDevelopment;
    const skipHealthCheck = process.env.SKIP_DB_HEALTH_CHECK === 'true' || isDevelopment;

    // Initialize database connection
    if (config.database.url) {
      if (skipHealthCheck) {
        // Fast mode: Connect without health check
        logger.info('Initializing database connection (fast mode)...');
        initializeDatabase().catch((error) => {
          logger.warn('Database connection will be established on first use', error);
        });
        logger.info('Database connection initiated (non-blocking)');
      } else {
        // Production mode: Full connection with health check
        logger.info('Initializing database connection...');
        await initializeDatabase();
        
        const isHealthy = await checkDatabaseHealth();
        if (!isHealthy) {
          throw new Error('Database health check failed');
        }
        logger.info('Database connection established and healthy');
      }
    } else {
      logger.warn('Database URL not configured, skipping database initialization');
    }

    // Start cron jobs for automatic syncing (non-blocking)
    if (config.cron.enabled) {
      logger.info('Starting cron jobs...');
      startCronJobs();
    } else {
      logger.info('Cron jobs are disabled');
    }

    logger.info('All startup hooks completed successfully');
  } catch (error) {
    logger.error('Startup hooks failed', error);
    // In development, don't block startup on errors
    if (config.server.isDevelopment) {
      logger.warn('Continuing startup despite errors (development mode)');
    } else {
      throw error;
    }
  }
};

export const validateEnvironment = async (): Promise<void> => {
  // Skip validation in development for faster startup
  if (config.server.isDevelopment && process.env.SKIP_ENV_VALIDATION === 'true') {
    logger.info('Skipping environment validation (development mode)');
    return;
  }

  logger.info('Validating environment configuration...');

  const required: string[] = [];
  
  // Add required environment variables here
  // if (!process.env.SOME_REQUIRED_VAR) {
  //   required.push('SOME_REQUIRED_VAR');
  // }

  if (required.length > 0) {
    const error = `Missing required environment variables: ${required.join(', ')}`;
    logger.error(error);
    throw new Error(error);
  }

  logger.info('Environment configuration validated');
};

