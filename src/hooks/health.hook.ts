

import { Router, Request, Response } from 'express';
import logger from '../utils/logger';
import { checkDatabaseHealth } from '../helpers/database.helper';
import { getCronJobStatus } from '../helpers/cron.helper';
import config from '../config';

const router = Router();

interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
  environment: string;
  version: string;
  services: {
    database?: {
      status: 'healthy' | 'unhealthy';
      message?: string;
    };
    cron?: {
      enabled: boolean;
      timezone: string;
      movies: { running: boolean; expression: string };
      cinemas: { running: boolean; expression: string };
      schedules: { running: boolean; expression: string };
    };
  };
}

router.get('/', async (_req: Request, res: Response): Promise<void> => {
  const cronStatus = getCronJobStatus();
  const healthCheck: HealthCheckResponse = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.server.env,
    version: '1.0.0',
    services: {
      cron: cronStatus,
    },
  };

  // Check database health if configured
  if (config.database.url) {
    try {
      const isHealthy = await checkDatabaseHealth();
      healthCheck.services.database = {
        status: isHealthy ? 'healthy' : 'unhealthy',
        message: isHealthy ? 'Connected' : 'Connection failed',
      };
      
      if (!isHealthy) {
        healthCheck.status = 'unhealthy';
      }
    } catch (error) {
      logger.error('Health check failed for database', error);
      healthCheck.services.database = {
        status: 'unhealthy',
        message: 'Health check failed',
      };
      healthCheck.status = 'unhealthy';
    }
  }

  const statusCode = healthCheck.status === 'healthy' ? 200 : 503;
  res.status(statusCode).json(healthCheck);
});

router.get('/ready', async (_req: Request, res: Response): Promise<void> => {
  let isReady = true;
  const checks: Record<string, boolean> = {};

  // Check database readiness
  if (config.database.url) {
    try {
      checks.database = await checkDatabaseHealth();
      if (!checks.database) {
        isReady = false;
      }
    } catch (error) {
      logger.error('Readiness check failed for database', error);
      checks.database = false;
      isReady = false;
    }
  }

  if (isReady) {
    res.status(200).json({
      status: 'ready',
      checks,
      timestamp: new Date().toISOString(),
    });
  } else {
    res.status(503).json({
      status: 'not ready',
      checks,
      timestamp: new Date().toISOString(),
    });
  }
});

router.get('/live', (_req: Request, res: Response): void => {
  res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

export default router;

