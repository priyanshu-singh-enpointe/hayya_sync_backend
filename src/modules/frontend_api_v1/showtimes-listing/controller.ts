/**
 * Showtimes Listing Controller
 * 
 * Handles HTTP requests for public showtime listing endpoints.
 * All routes are prefixed with /api/showtimes-listing
 */

import { Response, NextFunction } from 'express';
import { CustomRequest } from '../../../types';
import { sendSuccess, sendPaginated } from '../../../helpers/api.helper';
import * as showtimesListingService from './service';
import { asyncHandler } from '../../../middleware/validation.middleware';

/**
 * Get showtimes listing with filters
 * GET /api/showtimes-listing
 */
export const getShowtimesListing = asyncHandler(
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

    const result = await showtimesListingService.getShowtimesListing(pageParam, limitParam, filters);
    
    sendPaginated(
      res,
      result.showtimes,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Showtimes listing fetched successfully'
    );
  }
);

/**
 * Get showtimes by movie ID
 * GET /api/showtimes-listing/movie/:movieId
 */
export const getShowtimesByMovie = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { movieId } = req.params;
    const { date } = req.query;

    const showtimes = await showtimesListingService.getShowtimesByMovie(
      movieId,
      typeof date === 'string' ? date : undefined
    );
    
    sendSuccess(res, showtimes, 'Showtimes fetched successfully', 200);
  }
);

/**
 * Get showtimes by cinema ID
 * GET /api/showtimes-listing/cinema/:cinemaId
 */
export const getShowtimesByCinema = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { cinemaId } = req.params;
    const { date } = req.query;

    const showtimes = await showtimesListingService.getShowtimesByCinema(
      cinemaId,
      typeof date === 'string' ? date : undefined
    );
    
    sendSuccess(res, showtimes, 'Showtimes fetched successfully', 200);
  }
);

