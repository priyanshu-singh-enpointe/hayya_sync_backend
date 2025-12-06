/**
 * Movies Listing Controller
 * 
 * Handles HTTP requests for public movie listing endpoints.
 * All routes are prefixed with /api/movies-listing
 */

import { Response, NextFunction } from 'express';
import { CustomRequest } from '../../../types';
import { sendSuccess, sendPaginated } from '../../../helpers/api.helper';
import * as moviesListingService from './service';
import { asyncHandler } from '../../../middleware/validation.middleware';
import { NotFoundError } from '../../../middleware/error.middleware';

/**
 * Get movies listing with filters
 * GET /api/movies-listing
 */
export const getMoviesListing = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { page, limit, genre, search, rating, language, country, comingSoon } = req.query;

    const filters = {
      genre: typeof genre === 'string' ? genre : undefined,
      search: typeof search === 'string' ? search : undefined,
      rating: typeof rating === 'string' ? rating : undefined,
      language: typeof language === 'string' ? language : undefined,
      country: typeof country === 'string' ? country : undefined,
      comingSoon: comingSoon === 'true' ? true : comingSoon === 'false' ? false : undefined,
    };

    const pageParam = typeof page === 'string' || typeof page === 'number' ? page : undefined;
    const limitParam = typeof limit === 'string' || typeof limit === 'number' ? limit : undefined;

    const result = await moviesListingService.getMoviesListing(pageParam, limitParam, filters);
    
    sendPaginated(
      res,
      result.movies,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Movies listing fetched successfully'
    );
  }
);

/**
 * Get movie details by ID
 * GET /api/movies-listing/:id
 */
export const getMovieDetails = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;

    const movie = await moviesListingService.getMovieDetails(id);

    if (!movie) {
      throw new NotFoundError('Movie not found');
    }

    sendSuccess(res, movie, 'Movie details fetched successfully', 200);
  }
);

