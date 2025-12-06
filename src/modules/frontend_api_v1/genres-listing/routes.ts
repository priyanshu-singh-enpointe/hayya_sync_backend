/**
 * Genres Listing Routes
 * 
 * All routes are prefixed with /api/genres-listing
 * 
 * Routes:
 *   GET    /api/genres-listing              - Get genres listing (with filters and pagination)
 *   GET    /api/genres-listing/:id           - Get genre details by ID
 *   GET    /api/genres-listing/external/:externalId - Get genre by external ID
 */

import { Router } from 'express';
import { query, param } from 'express-validator';
import { validateRequest } from '../../../middleware/validation.middleware';
import * as genresListingController from './controller';

const router = Router();

/**
 * Validation rules for genres listing queries
 */
const genresListingQueryValidation = [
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
 * Validation rules for genre ID parameter
 */
const genreIdValidation = [
  param('id')
    .notEmpty()
    .withMessage('Genre ID is required')
    .isUUID()
    .withMessage('Genre ID must be a valid UUID'),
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
 * Get genres listing
 * GET /api/genres-listing
 */
router.get('/', genresListingQueryValidation, genresListingController.getGenresListing);

/**
 * Get genre details by ID
 * GET /api/genres-listing/:id
 */
router.get('/:id', genreIdValidation, genresListingController.getGenreDetails);

/**
 * Get genre by external ID
 * GET /api/genres-listing/external/:externalId
 */
router.get('/external/:externalId', externalIdValidation, genresListingController.getGenreByExternalId);

export default router;

