/**
 * Genres Listing Controller
 * 
 * Handles HTTP requests for public genre listing endpoints.
 * All routes are prefixed with /api/genres-listing
 */

import { Response, NextFunction } from 'express';
import { CustomRequest } from '../../../types';
import { sendSuccess, sendPaginated } from '../../../helpers/api.helper';
import * as genresListingService from './service';
import { asyncHandler } from '../../../middleware/validation.middleware';
import { NotFoundError } from '../../../middleware/error.middleware';

/**
 * Get genres listing with filters
 * GET /api/genres-listing
 */
export const getGenresListing = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { page, limit, search } = req.query;

    const filters = {
      search: typeof search === 'string' ? search : undefined,
    };

    const pageParam = typeof page === 'string' || typeof page === 'number' ? page : undefined;
    const limitParam = typeof limit === 'string' || typeof limit === 'number' ? limit : undefined;

    const result = await genresListingService.getGenresListing(pageParam, limitParam, filters);
    
    sendPaginated(
      res,
      result.genres,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Genres listing fetched successfully'
    );
  }
);

/**
 * Get genre details by ID
 * GET /api/genres-listing/:id
 */
export const getGenreDetails = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;

    const genre = await genresListingService.getGenreDetails(id);

    if (!genre) {
      throw new NotFoundError('Genre not found');
    }

    sendSuccess(res, genre, 'Genre details fetched successfully', 200);
  }
);

/**
 * Get genre by external ID
 * GET /api/genres-listing/external/:externalId
 */
export const getGenreByExternalId = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { externalId } = req.params;

    const genre = await genresListingService.getGenreByExternalId(externalId);

    if (!genre) {
      throw new NotFoundError('Genre not found');
    }

    sendSuccess(res, genre, 'Genre fetched successfully', 200);
  }
);

