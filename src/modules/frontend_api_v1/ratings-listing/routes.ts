/**
 * Ratings Listing Routes
 * 
 * All routes are prefixed with /api/ratings-listing
 * 
 * Routes:
 *   GET    /api/ratings-listing          - Get ratings listing (with filters and pagination)
 *   GET    /api/ratings-listing/:id       - Get rating details by ID
 *   GET    /api/ratings-listing/code/:code - Get rating by code
 */

import { Router } from 'express';
import { query, param } from 'express-validator';
import { validateRequest } from '../../../middleware/validation.middleware';
import * as ratingsListingController from './controller';

const router = Router();

/**
 * Validation rules for ratings listing queries
 */
const ratingsListingQueryValidation = [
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
 * Validation rules for rating ID parameter
 */
const ratingIdValidation = [
  param('id')
    .notEmpty()
    .withMessage('Rating ID is required')
    .isUUID()
    .withMessage('Rating ID must be a valid UUID'),
  validateRequest,
];

/**
 * Validation rules for rating code parameter
 */
const ratingCodeValidation = [
  param('code')
    .notEmpty()
    .withMessage('Rating code is required')
    .isString()
    .withMessage('Rating code must be a string'),
  validateRequest,
];

/**
 * Get ratings listing
 * GET /api/ratings-listing
 */
router.get('/', ratingsListingQueryValidation, ratingsListingController.getRatingsListing);

/**
 * Get rating details by ID
 * GET /api/ratings-listing/:id
 */
router.get('/:id', ratingIdValidation, ratingsListingController.getRatingDetails);

/**
 * Get rating by code
 * GET /api/ratings-listing/code/:code
 */
router.get('/code/:code', ratingCodeValidation, ratingsListingController.getRatingByCode);

export default router;

