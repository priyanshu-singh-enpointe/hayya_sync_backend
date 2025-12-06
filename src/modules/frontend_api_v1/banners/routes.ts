/**
 * Banners Routes
 * 
 * All routes are prefixed with /api/banners
 * 
 * Routes:
 *   GET    /api/banners          - Get complete banner data (featured + coming soon)
 *   GET    /api/banners/featured - Get featured movies
 *   GET    /api/banners/coming-soon - Get coming soon movies
 */

import { Router } from 'express';
import { query } from 'express-validator';
import { validateRequest } from '../../../middleware/validation.middleware';
import * as bannerController from './controller';

const router = Router();

/**
 * Validation rules for banner queries
 */
const bannerQueryValidation = [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  query('featuredLimit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Featured limit must be between 1 and 50'),
  query('comingSoonLimit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Coming soon limit must be between 1 and 50'),
  validateRequest,
];

/**
 * Get complete banner data
 * GET /api/banners
 */
router.get('/', bannerQueryValidation, bannerController.getBanner);

/**
 * Get featured movies
 * GET /api/banners/featured
 */
router.get('/featured', bannerQueryValidation, bannerController.getFeatured);

/**
 * Get coming soon movies
 * GET /api/banners/coming-soon
 */
router.get('/coming-soon', bannerQueryValidation, bannerController.getComingSoon);

export default router;

