

import morgan from 'morgan';
import { Request, Response } from 'express';
import logger from '../utils/logger';
import config from '../config';

const stream = {
  write: (message: string): void => {
    logger.info(message.trim());
  },
};

const skip = (req: Request, _res: Response): boolean => {
  if (config.server.isProduction && req.path === '/health') {
    return true;
  }
  return false;
};

export const loggingMiddleware = morgan(
  config.server.isDevelopment ? 'dev' : 'combined',
  {
    stream,
    skip,
  }
);

