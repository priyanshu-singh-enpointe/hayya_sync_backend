/**
 * Languages Listing Routes
 * 
 * All routes are prefixed with /api/languages-listing
 * 
 * Routes:
 *   GET    /api/languages-listing              - Get languages listing (with filters and pagination)
 *   GET    /api/languages-listing/:id           - Get language details by ID
 *   GET    /api/languages-listing/external/:externalId - Get language by external ID
 */

import { Router } from 'express';
import { query, param } from 'express-validator';
import { validateRequest } from '../../../middleware/validation.middleware';
import * as languagesListingController from './controller';

const router = Router();

/**
 * Validation rules for languages listing queries
 */
const languagesListingQueryValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('search')
    .optional()
    .isString()
    .withMessage('Search must be a string'),
  validateRequest,
];

/**
 * Validation rules for language ID parameter
 */
const languageIdValidation = [
  param('id')
    .notEmpty()
    .withMessage('Language ID is required')
    .isUUID()
    .withMessage('Language ID must be a valid UUID'),
  validateRequest,
];

/**
 * Validation rules for external ID parameter
 */
const externalIdValidation = [
  param('externalId')
    .notEmpty()
    .withMessage('External ID is required')
    .isString()
    .withMessage('External ID must be a string'),
  validateRequest,
];

/**
 * Get languages listing
 * GET /api/languages-listing
 */
router.get('/', languagesListingQueryValidation, languagesListingController.getLanguagesListing);

/**
 * Get language details by ID
 * GET /api/languages-listing/:id
 */
router.get('/:id', languageIdValidation, languagesListingController.getLanguageDetails);

/**
 * Get language by external ID
 * GET /api/languages-listing/external/:externalId
 */
router.get('/external/:externalId', externalIdValidation, languagesListingController.getLanguageByExternalId);

export default router;

