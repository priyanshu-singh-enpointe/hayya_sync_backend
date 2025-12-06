

import { Response } from 'express';
import { ApiResponse, PaginatedResponse } from '../types';
import logger from '../utils/logger';

export const sendSuccess = <T>(
  res: Response,
  data?: T,
  message: string = 'Success',
  statusCode: number = 200
): void => {
  const response: ApiResponse<T> = {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  };

  res.status(statusCode).json(response);
};

export const sendPaginated = <T>(
  res: Response,
  data: T[],
  page: number,
  limit: number,
  total: number,
  message: string = 'Data fetched successfully'
): void => {
  const totalPages = Math.ceil(total / limit);
  
  const response: PaginatedResponse<T> = {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };

  res.status(200).json(response);
};

export const sendError = (
  res: Response,
  message: string,
  statusCode: number = 500,
  error?: string
): void => {
  const response: ApiResponse = {
    success: false,
    message,
    error: error || message,
    timestamp: new Date().toISOString(),
  };

  logger.error(`API Error: ${message}`, { statusCode, error });
  res.status(statusCode).json(response);
};

export const getPaginationParams = (
  page?: string | number,
  limit?: string | number
): { page: number; limit: number; offset: number } => {
  const pageNum = Math.max(1, parseInt(String(page || 1), 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(String(limit || 10), 10)));
  const offset = (pageNum - 1) * limitNum;

  return { page: pageNum, limit: limitNum, offset };
};

export const sanitizeQueryParams = <T extends Record<string, unknown>>(
  params: T
): Partial<T> => {
  const sanitized: Partial<T> = {};
  
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      sanitized[key as keyof T] = value as T[keyof T];
    }
  }
  
  return sanitized;
};

