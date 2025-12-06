/**
 * Showtimes Listing Routes
 * 
 * All routes are prefixed with /api/showtimes-listing
 * 
 * Routes:
 *   GET    /api/showtimes-listing              - Get showtimes listing (with filters and pagination)
 *   GET    /api/showtimes-listing/movie/:movieId - Get showtimes by movie ID
 *   GET    /api/showtimes-listing/cinema/:cinemaId - Get showtimes by cinema ID
 */

import { Router } from 'express';
import { query, param } from 'express-validator';
import { validateRequest } from '../../../middleware/validation.middleware';
import * as showtimesListingController from './controller';

const router = Router();

/**
 * Validation rules for showtimes listing queries
 */
const showtimesListingQueryValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('movieId')
    .optional()
    .isUUID()
    .withMessage('Movie ID must be a valid UUID'),
  query('cinemaId')
    .optional()
    .isUUID()
    .withMessage('Cinema ID must be a valid UUID'),
  query('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid ISO 8601 date'),
  query('format')
    .optional()
    .isString()
    .withMessage('Format must be a string'),
  query('language')
    .optional()
    .isString()
    .withMessage('Language must be a string'),
  validateRequest,
];

/**
 * Validation rules for movie ID parameter
 */
const movieIdValidation = [
  param('movieId')
    .notEmpty()
    .withMessage('Movie ID is required')
    .isUUID()
    .withMessage('Movie ID must be a valid UUID'),
  query('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid ISO 8601 date'),
  validateRequest,
];

/**
 * Validation rules for cinema ID parameter
 */
const cinemaIdValidation = [
  param('cinemaId')
    .notEmpty()
    .withMessage('Cinema ID is required')
    .isUUID()
    .withMessage('Cinema ID must be a valid UUID'),
  query('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid ISO 8601 date'),
  validateRequest,
];

/**
 * Get showtimes listing
 * GET /api/showtimes-listing
 */
router.get('/', showtimesListingQueryValidation, showtimesListingController.getShowtimesListing);

/**
 * Get showtimes by movie ID
 * GET /api/showtimes-listing/movie/:movieId
 */
router.get('/movie/:movieId', movieIdValidation, showtimesListingController.getShowtimesByMovie);

/**
 * Get showtimes by cinema ID
 * GET /api/showtimes-listing/cinema/:cinemaId
 */
router.get('/cinema/:cinemaId', cinemaIdValidation, showtimesListingController.getShowtimesByCinema);

export default router;

