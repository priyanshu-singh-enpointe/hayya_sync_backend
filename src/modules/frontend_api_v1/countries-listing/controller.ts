/**
 * Countries Listing Controller
 * 
 * Handles HTTP requests for public country listing endpoints.
 * All routes are prefixed with /api/countries-listing
 */

import { Response, NextFunction } from 'express';
import { CustomRequest } from '../../../types';
import { sendSuccess, sendPaginated } from '../../../helpers/api.helper';
import * as countriesListingService from './service';
import { asyncHandler } from '../../../middleware/validation.middleware';
import { NotFoundError } from '../../../middleware/error.middleware';

/**
 * Get countries listing with filters
 * GET /api/countries-listing
 */
export const getCountriesListing = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { page, limit, search, preferenceTypeId } = req.query;

    const filters = {
      search: typeof search === 'string' ? search : undefined,
      preferenceTypeId: typeof preferenceTypeId === 'string' ? preferenceTypeId : undefined,
    };

    const pageParam = typeof page === 'string' || typeof page === 'number' ? page : undefined;
    const limitParam = typeof limit === 'string' || typeof limit === 'number' ? limit : undefined;

    const result = await countriesListingService.getCountriesListing(pageParam, limitParam, filters);
    
    sendPaginated(
      res,
      result.countries,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Countries listing fetched successfully'
    );
  }
);

/**
 * Get country details by ID
 * GET /api/countries-listing/:id
 */
export const getCountryDetails = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;

    const country = await countriesListingService.getCountryDetails(id);

    if (!country) {
      throw new NotFoundError('Country not found');
    }

    sendSuccess(res, country, 'Country details fetched successfully', 200);
  }
);

/**
 * Get country by ISO code
 * GET /api/countries-listing/iso/:isoCode
 */
export const getCountryByISOCode = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { isoCode } = req.params;

    const country = await countriesListingService.getCountryByISOCode(isoCode);

    if (!country) {
      throw new NotFoundError('Country not found');
    }

    sendSuccess(res, country, 'Country fetched successfully', 200);
  }
);

