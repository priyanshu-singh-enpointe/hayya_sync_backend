

import { Server } from 'http';
import logger from '../utils/logger';
import { closeDatabase } from '../helpers/database.helper';
import { stopCronJobs } from '../helpers/cron.helper';

const gracefulShutdown = async (server: Server, signal: string): Promise<void> => {
  logger.info(`${signal} received, starting graceful shutdown...`);

  // Stop accepting new connections
  server.close(() => {
    logger.info('HTTP server closed');
  });

  // Set timeout for forced shutdown
  const shutdownTimeout = setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000); // 10 seconds

  try {
    // Stop cron jobs
    stopCronJobs();

    // Close database connections
    await closeDatabase();

    clearTimeout(shutdownTimeout);
    logger.info('Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    clearTimeout(shutdownTimeout);
    logger.error('Error during shutdown', error);
    process.exit(1);
  }
};

export const setupShutdownHooks = (server: Server): void => {
  // Handle SIGTERM (used by process managers like PM2)
  process.on('SIGTERM', () => {
    gracefulShutdown(server, 'SIGTERM');
  });

  // Handle SIGINT (Ctrl+C)
  process.on('SIGINT', () => {
    gracefulShutdown(server, 'SIGINT');
  });

  // Handle uncaught exceptions
  process.on('uncaughtException', (error: Error) => {
    logger.error('Uncaught exception', error);
    gracefulShutdown(server, 'uncaughtException');
  });

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (reason: unknown) => {
    logger.error('Unhandled rejection', { reason });
    gracefulShutdown(server, 'unhandledRejection');
  });

  logger.info('Shutdown hooks registered');
};

