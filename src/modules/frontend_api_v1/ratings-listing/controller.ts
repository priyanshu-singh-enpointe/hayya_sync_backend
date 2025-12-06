/**
 * Ratings Listing Controller
 * 
 * Handles HTTP requests for public rating listing endpoints.
 * All routes are prefixed with /api/ratings-listing
 */

import { Response, NextFunction } from 'express';
import { CustomRequest } from '../../../types';
import { sendSuccess, sendPaginated } from '../../../helpers/api.helper';
import * as ratingsListingService from './service';
import { asyncHandler } from '../../../middleware/validation.middleware';
import { NotFoundError } from '../../../middleware/error.middleware';

/**
 * Get ratings listing with filters
 * GET /api/ratings-listing
 */
export const getRatingsListing = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { page, limit, search } = req.query;

    const filters = {
      search: typeof search === 'string' ? search : undefined,
    };

    const pageParam = typeof page === 'string' || typeof page === 'number' ? page : undefined;
    const limitParam = typeof limit === 'string' || typeof limit === 'number' ? limit : undefined;

    const result = await ratingsListingService.getRatingsListing(pageParam, limitParam, filters);
    
    sendPaginated(
      res,
      result.ratings,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Ratings listing fetched successfully'
    );
  }
);

/**
 * Get rating details by ID
 * GET /api/ratings-listing/:id
 */
export const getRatingDetails = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;

    const rating = await ratingsListingService.getRatingDetails(id);

    if (!rating) {
      throw new NotFoundError('Rating not found');
    }

    sendSuccess(res, rating, 'Rating details fetched successfully', 200);
  }
);

/**
 * Get rating by code
 * GET /api/ratings-listing/code/:code
 */
export const getRatingByCode = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { code } = req.params;

    const rating = await ratingsListingService.getRatingByCode(code);

    if (!rating) {
      throw new NotFoundError('Rating not found');
    }

    sendSuccess(res, rating, 'Rating fetched successfully', 200);
  }
);

