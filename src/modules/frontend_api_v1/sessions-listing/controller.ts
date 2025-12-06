/**
 * Sessions Listing Controller
 * 
 * Handles HTTP requests for public session listing endpoints.
 * All routes are prefixed with /api/sessions-listing
 */

import { Response, NextFunction } from 'express';
import { CustomRequest } from '../../../types';
import { sendSuccess, sendPaginated } from '../../../helpers/api.helper';
import * as sessionsListingService from './service';
import { asyncHandler } from '../../../middleware/validation.middleware';
import { NotFoundError } from '../../../middleware/error.middleware';

/**
 * Get sessions listing with filters
 * GET /api/sessions-listing
 */
export const getSessionsListing = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { page, limit, movieId, cinemaId, date, format, language } = req.query;

    const filters = {
      movieId: typeof movieId === 'string' ? movieId : undefined,
      cinemaId: typeof cinemaId === 'string' ? cinemaId : undefined,
      date: typeof date === 'string' ? date : undefined,
      format: typeof format === 'string' ? format : undefined,
      language: typeof language === 'string' ? language : undefined,
    };

    const pageParam = typeof page === 'string' || typeof page === 'number' ? page : undefined;
    const limitParam = typeof limit === 'string' || typeof limit === 'number' ? limit : undefined;

    const result = await sessionsListingService.getSessionsListing(pageParam, limitParam, filters);
    
    sendPaginated(
      res,
      result.sessions,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Sessions listing fetched successfully'
    );
  }
);

/**
 * Get session details by ID
 * GET /api/sessions-listing/:id
 */
export const getSessionDetails = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;

    const session = await sessionsListingService.getSessionDetails(id);

    if (!session) {
      throw new NotFoundError('Session not found');
    }

    sendSuccess(res, session, 'Session details fetched successfully', 200);
  }
);

