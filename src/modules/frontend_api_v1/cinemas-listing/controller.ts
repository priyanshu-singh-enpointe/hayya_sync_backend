/**
 * Cinemas Listing Controller
 * 
 * Handles HTTP requests for public cinema listing endpoints.
 * All routes are prefixed with /api/cinemas-listing
 */

import { Response, NextFunction } from 'express';
import { CustomRequest } from '../../../types';
import { sendSuccess, sendPaginated } from '../../../helpers/api.helper';
import * as cinemasListingService from './service';
import { asyncHandler } from '../../../middleware/validation.middleware';
import { NotFoundError } from '../../../middleware/error.middleware';

/**
 * Get cinemas listing with filters
 * GET /api/cinemas-listing
 */
export const getCinemasListing = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { page, limit, search, city } = req.query;

    const filters = {
      search: typeof search === 'string' ? search : undefined,
      city: typeof city === 'string' ? city : undefined,
    };

    const pageParam = typeof page === 'string' || typeof page === 'number' ? page : undefined;
    const limitParam = typeof limit === 'string' || typeof limit === 'number' ? limit : undefined;

    const result = await cinemasListingService.getCinemasListing(pageParam, limitParam, filters);
    
    sendPaginated(
      res,
      result.cinemas,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Cinemas listing fetched successfully'
    );
  }
);

/**
 * Get cinema details by ID
 * GET /api/cinemas-listing/:id
 */
export const getCinemaDetails = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;

    const cinema = await cinemasListingService.getCinemaDetails(id);

    if (!cinema) {
      throw new NotFoundError('Cinema not found');
    }

    sendSuccess(res, cinema, 'Cinema details fetched successfully', 200);
  }
);

/**
 * Get cinemas by city
 * GET /api/cinemas-listing/city/:city
 */
export const getCinemasByCity = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { city } = req.params;

    const cinemas = await cinemasListingService.getCinemasByCity(city);
    
    sendSuccess(res, cinemas, 'Cinemas fetched successfully', 200);
  }
);

