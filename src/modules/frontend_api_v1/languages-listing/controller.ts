/**
 * Languages Listing Controller
 * 
 * Handles HTTP requests for public language listing endpoints.
 * All routes are prefixed with /api/languages-listing
 */

import { Response, NextFunction } from 'express';
import { CustomRequest } from '../../../types';
import { sendSuccess, sendPaginated } from '../../../helpers/api.helper';
import * as languagesListingService from './service';
import { asyncHandler } from '../../../middleware/validation.middleware';
import { NotFoundError } from '../../../middleware/error.middleware';

/**
 * Get languages listing with filters
 * GET /api/languages-listing
 */
export const getLanguagesListing = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { page, limit, search } = req.query;

    const filters = {
      search: typeof search === 'string' ? search : undefined,
    };

    const pageParam = typeof page === 'string' || typeof page === 'number' ? page : undefined;
    const limitParam = typeof limit === 'string' || typeof limit === 'number' ? limit : undefined;

    const result = await languagesListingService.getLanguagesListing(pageParam, limitParam, filters);
    
    sendPaginated(
      res,
      result.languages,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Languages listing fetched successfully'
    );
  }
);

/**
 * Get language details by ID
 * GET /api/languages-listing/:id
 */
export const getLanguageDetails = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;

    const language = await languagesListingService.getLanguageDetails(id);

    if (!language) {
      throw new NotFoundError('Language not found');
    }

    sendSuccess(res, language, 'Language details fetched successfully', 200);
  }
);

/**
 * Get language by external ID
 * GET /api/languages-listing/external/:externalId
 */
export const getLanguageByExternalId = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { externalId } = req.params;

    const language = await languagesListingService.getLanguageByExternalId(externalId);

    if (!language) {
      throw new NotFoundError('Language not found');
    }

    sendSuccess(res, language, 'Language fetched successfully', 200);
  }
);

