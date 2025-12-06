/**
 * Movies Listing Routes
 * 
 * All routes are prefixed with /api/movies-listing
 * 
 * Routes:
 *   GET    /api/movies-listing          - Get movies listing (with filters and pagination)
 *   GET    /api/movies-listing/:id       - Get movie details by ID
 */

import { Router } from 'express';
import { query, param } from 'express-validator';
import { validateRequest } from '../../../middleware/validation.middleware';
import * as moviesListingController from './controller';

const router = Router();

/**
 * Validation rules for movies listing queries
 */
const moviesListingQueryValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('genre')
    .optional()
    .isString()
    .withMessage('Genre must be a string'),
  query('search')
    .optional()
    .isString()
    .withMessage('Search must be a string'),
  query('rating')
    .optional()
    .isString()
    .withMessage('Rating must be a string'),
  query('language')
    .optional()
    .isString()
    .withMessage('Language must be a string'),
  query('country')
    .optional()
    .isString()
    .withMessage('Country must be a string'),
  query('comingSoon')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('ComingSoon must be true or false'),
  validateRequest,
];

/**
 * Validation rules for movie ID parameter
 */
const movieIdValidation = [
  param('id')
    .notEmpty()
    .withMessage('Movie ID is required')
    .isUUID()
    .withMessage('Movie ID must be a valid UUID'),
  validateRequest,
];

/**
 * Get movies listing
 * GET /api/movies-listing
 */
router.get('/', moviesListingQueryValidation, moviesListingController.getMoviesListing);

/**
 * Get movie details by ID
 * GET /api/movies-listing/:id
 */
router.get('/:id', movieIdValidation, moviesListingController.getMovieDetails);

export default router;

