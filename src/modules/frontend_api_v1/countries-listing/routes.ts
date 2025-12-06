/**
 * Countries Listing Routes
 * 
 * All routes are prefixed with /api/countries-listing
 * 
 * Routes:
 *   GET    /api/countries-listing          - Get countries listing (with filters and pagination)
 *   GET    /api/countries-listing/:id       - Get country details by ID
 *   GET    /api/countries-listing/iso/:isoCode - Get country by ISO code
 */

import { Router } from 'express';
import { query, param } from 'express-validator';
import { validateRequest } from '../../../middleware/validation.middleware';
import * as countriesListingController from './controller';

const router = Router();

/**
 * Validation rules for countries listing queries
 */
const countriesListingQueryValidation = [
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
  query('preferenceTypeId')
    .optional()
    .isString()
    .withMessage('Preference type ID must be a string'),
  validateRequest,
];

/**
 * Validation rules for country ID parameter
 */
const countryIdValidation = [
  param('id')
    .notEmpty()
    .withMessage('Country ID is required')
    .isUUID()
    .withMessage('Country ID must be a valid UUID'),
  validateRequest,
];

/**
 * Validation rules for ISO code parameter
 */
const isoCodeValidation = [
  param('isoCode')
    .notEmpty()
    .withMessage('ISO code is required')
    .isLength({ min: 2, max: 2 })
    .withMessage('ISO code must be 2 characters (ISO 3166-1 alpha-2)')
    .matches(/^[A-Z]{2}$/i)
    .withMessage('ISO code must be 2 uppercase letters'),
  validateRequest,
];

/**
 * Get countries listing
 * GET /api/countries-listing
 */
router.get('/', countriesListingQueryValidation, countriesListingController.getCountriesListing);

/**
 * Get country details by ID
 * GET /api/countries-listing/:id
 */
router.get('/:id', countryIdValidation, countriesListingController.getCountryDetails);

/**
 * Get country by ISO code
 * GET /api/countries-listing/iso/:isoCode
 */
router.get('/iso/:isoCode', isoCodeValidation, countriesListingController.getCountryByISOCode);

export default router;

