/**
 * Cinemas Listing Routes
 * 
 * All routes are prefixed with /api/cinemas-listing
 * 
 * Routes:
 *   GET    /api/cinemas-listing          - Get cinemas listing (with filters and pagination)
 *   GET    /api/cinemas-listing/:id       - Get cinema details by ID
 *   GET    /api/cinemas-listing/city/:city - Get cinemas by city
 */

import { Router } from 'express';
import { query, param } from 'express-validator';
import { validateRequest } from '../../../middleware/validation.middleware';
import * as cinemasListingController from './controller';

const router = Router();

/**
 * Validation rules for cinemas listing queries
 */
const cinemasListingQueryValidation = [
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
  query('city')
    .optional()
    .isString()
    .withMessage('City must be a string'),
  validateRequest,
];

/**
 * Validation rules for cinema ID parameter
 */
const cinemaIdValidation = [
  param('id')
    .notEmpty()
    .withMessage('Cinema ID is required')
    .isUUID()
    .withMessage('Cinema ID must be a valid UUID'),
  validateRequest,
];

/**
 * Validation rules for city parameter
 */
const cityValidation = [
  param('city')
    .notEmpty()
    .withMessage('City is required')
    .isString()
    .withMessage('City must be a string'),
  validateRequest,
];

/**
 * Get cinemas listing
 * GET /api/cinemas-listing
 */
router.get('/', cinemasListingQueryValidation, cinemasListingController.getCinemasListing);

/**
 * Get cinema details by ID
 * GET /api/cinemas-listing/:id
 */
router.get('/:id', cinemaIdValidation, cinemasListingController.getCinemaDetails);

/**
 * Get cinemas by city
 * GET /api/cinemas-listing/city/:city
 */
router.get('/city/:city', cityValidation, cinemasListingController.getCinemasByCity);

export default router;

