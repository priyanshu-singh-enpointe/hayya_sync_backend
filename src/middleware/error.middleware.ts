

import { Request, Response, NextFunction } from 'express';
import { ErrorResponse } from '../types';
import logger from '../utils/logger';
import config from '../config';

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  code?: string;

  constructor(
    message: string,
    statusCode: number = 500,
    isOperational: boolean = true,
    code?: string
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.code = code;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends AppError {
  constructor(message: string = 'Bad Request', code?: string) {
    super(message, 400, true, code);
    this.name = 'BadRequestError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized', code?: string) {
    super(message, 401, true, code);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden', code?: string) {
    super(message, 403, true, code);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Not Found', code?: string) {
    super(message, 404, true, code);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'Conflict', code?: string) {
    super(message, 409, true, code);
    this.name = 'ConflictError';
  }
}

export class UnprocessableEntityError extends AppError {
  constructor(message: string = 'Unprocessable Entity', code?: string) {
    super(message, 422, true, code);
    this.name = 'UnprocessableEntityError';
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message: string = 'Too Many Requests', code?: string) {
    super(message, 429, true, code);
    this.name = 'TooManyRequestsError';
  }
}

export class InternalServerError extends AppError {
  constructor(message: string = 'Internal Server Error', code?: string) {
    super(message, 500, true, code);
    this.name = 'InternalServerError';
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message: string = 'Service Unavailable', code?: string) {
    super(message, 503, true, code);
    this.name = 'ServiceUnavailableError';
  }
}

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Log error details
  logger.error('Error occurred', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
    statusCode: err instanceof AppError ? err.statusCode : 500,
  });

  // Handle known application errors
  if (err instanceof AppError) {
    const errorResponse: ErrorResponse = {
      success: false,
      message: err.message,
      error: err.message,
      statusCode: err.statusCode,
      timestamp: new Date().toISOString(),
      path: req.path,
    };

    res.status(err.statusCode).json(errorResponse);
    return;
  }

  // Handle Prisma errors
  if (err.name === 'PrismaClientKnownRequestError') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const prismaError = err as any;
    
    let statusCode = 500;
    let message = 'Database error occurred';

    // Handle specific Prisma error codes
    switch (prismaError.code) {
      case 'P2002':
        statusCode = 409;
        message = 'Unique constraint violation';
        break;
      case 'P2025':
        statusCode = 404;
        message = 'Record not found';
        break;
      case 'P2003':
        statusCode = 400;
        message = 'Foreign key constraint violation';
        break;
      case 'P2014':
        statusCode = 400;
        message = 'Invalid ID provided';
        break;
      default:
        statusCode = 500;
        message = 'Database error occurred';
    }

    const errorResponse: ErrorResponse = {
      success: false,
      message,
      error: config.server.isDevelopment ? prismaError.message : message,
      statusCode,
      timestamp: new Date().toISOString(),
      path: req.path,
    };

    res.status(statusCode).json(errorResponse);
    return;
  }

  // Handle Prisma validation errors
  if (err.name === 'PrismaClientValidationError') {
    const errorResponse: ErrorResponse = {
      success: false,
      message: 'Validation error',
      error: config.server.isDevelopment ? err.message : 'Invalid data provided',
      statusCode: 422,
      timestamp: new Date().toISOString(),
      path: req.path,
    };

    res.status(422).json(errorResponse);
    return;
  }

  // Handle validation errors
  if (err.name === 'ValidationError') {
    const errorResponse: ErrorResponse = {
      success: false,
      message: 'Validation error',
      error: err.message,
      statusCode: 400,
      timestamp: new Date().toISOString(),
      path: req.path,
    };

    res.status(400).json(errorResponse);
    return;
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    const errorResponse: ErrorResponse = {
      success: false,
      message: 'Authentication error',
      error: err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token',
      statusCode: 401,
      timestamp: new Date().toISOString(),
      path: req.path,
    };

    res.status(401).json(errorResponse);
    return;
  }

  // Handle unknown errors
  const statusCode = 500;
  const message = config.server.isProduction 
    ? 'Internal server error' 
    : err.message;

  const errorResponse: ErrorResponse = {
    success: false,
    message,
    error: config.server.isProduction ? 'Internal server error' : err.message,
    statusCode,
    timestamp: new Date().toISOString(),
    path: req.path,
  };

  res.status(statusCode).json(errorResponse);
};

export const notFoundHandler = (
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const errorResponse: ErrorResponse = {
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
    error: 'Not Found',
    statusCode: 404,
    timestamp: new Date().toISOString(),
    path: req.path,
  };

  res.status(404).json(errorResponse);
};

