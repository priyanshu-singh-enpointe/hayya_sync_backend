/**
 * Sessions Listing Routes
 * 
 * All routes are prefixed with /api/sessions-listing
 * 
 * Routes:
 *   GET    /api/sessions-listing          - Get sessions listing (with filters and pagination)
 *   GET    /api/sessions-listing/:id       - Get session details by ID
 */

import { Router } from 'express';
import { query, param } from 'express-validator';
import { validateRequest } from '../../../middleware/validation.middleware';
import * as sessionsListingController from './controller';

const router = Router();

/**
 * Validation rules for sessions listing queries
 */
const sessionsListingQueryValidation = [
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
 * Validation rules for session ID parameter
 */
const sessionIdValidation = [
  param('id')
    .notEmpty()
    .withMessage('Session ID is required')
    .isUUID()
    .withMessage('Session ID must be a valid UUID'),
  validateRequest,
];

/**
 * Get sessions listing
 * GET /api/sessions-listing
 */
router.get('/', sessionsListingQueryValidation, sessionsListingController.getSessionsListing);

/**
 * Get session details by ID
 * GET /api/sessions-listing/:id
 */
router.get('/:id', sessionIdValidation, sessionsListingController.getSessionDetails);

export default router;

