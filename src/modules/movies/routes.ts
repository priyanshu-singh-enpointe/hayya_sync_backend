/**
 * Movies Routes
 * 
 * All routes are prefixed with /api/movies
 * 
 * Routes:
 *   GET    /api/movies          - Get all movies (with pagination and filters)
 *   GET    /api/movies/:id       - Get movie by ID
 *   POST   /api/movies          - Create a new movie
 *   PUT    /api/movies/:id      - Update movie by ID
 *   DELETE /api/movies/:id      - Delete movie by ID
 *   POST   /api/movies/sync     - Sync movie from external API
 */

import { Router } from 'express';
import { body, query } from 'express-validator';
import { validateRequest } from '../../middleware/validation.middleware';
import { singleFileUpload } from '../../middleware/upload.middleware';
import * as movieController from './controller';

const router = Router();

/**
 * Validation rules for movie creation
 */
const createMovieValidation = [
  body('title')
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('description')
    .optional()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  body('releaseDate')
    .notEmpty()
    .withMessage('Release date is required')
    .isISO8601()
    .withMessage('Release date must be a valid ISO 8601 date'),
  body('duration')
    .notEmpty()
    .withMessage('Duration is required')
    .isInt({ min: 1 })
    .withMessage('Duration must be a positive integer (in minutes)'),
  body('genre')
    .notEmpty()
    .withMessage('Genre is required')
    .isArray()
    .withMessage('Genre must be an array')
    .custom((value) => {
      if (value.length === 0) {
        throw new Error('Genre array must not be empty');
      }
      return true;
    }),
  body('rating')
    .optional()
    .isFloat({ min: 0, max: 10 })
    .withMessage('Rating must be between 0 and 10'),
  body('posterUrl')
    .optional()
    .isURL()
    .withMessage('Poster URL must be a valid URL'),
  body('trailerUrl')
    .optional()
    .isURL()
    .withMessage('Trailer URL must be a valid URL'),
  body('externalId')
    .optional()
    .isString()
    .withMessage('External ID must be a string'),
  validateRequest,
];

/**
 * Validation rules for movie update
 */
const updateMovieValidation = [
  body('title')
    .optional()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('description')
    .optional()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  body('releaseDate')
    .optional()
    .isISO8601()
    .withMessage('Release date must be a valid ISO 8601 date'),
  body('duration')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Duration must be a positive integer (in minutes)'),
  body('genre')
    .optional()
    .isArray()
    .withMessage('Genre must be an array'),
  body('rating')
    .optional()
    .isFloat({ min: 0, max: 10 })
    .withMessage('Rating must be between 0 and 10'),
  body('posterUrl')
    .optional()
    .isURL()
    .withMessage('Poster URL must be a valid URL'),
  body('trailerUrl')
    .optional()
    .isURL()
    .withMessage('Trailer URL must be a valid URL'),
  validateRequest,
];

/**
 * Validation rules for pagination and filters
 */
const getMoviesValidation = [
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
  query('minRating')
    .optional()
    .isFloat({ min: 0, max: 10 })
    .withMessage('Min rating must be between 0 and 10'),
  validateRequest,
];

// Routes
router.get('/', getMoviesValidation, movieController.getMovies);
router.get('/:id', movieController.getMovie);
router.post('/', createMovieValidation, movieController.createMovie);
router.put('/:id', updateMovieValidation, movieController.updateMovie);
router.delete('/:id', movieController.deleteMovie);
router.post('/sync', createMovieValidation, movieController.syncMovie);

// Export/Import routes
router.get('/export/excel', movieController.exportMoviesToExcel);
router.get('/export/csv', movieController.exportMoviesToCSV);
router.post('/import', singleFileUpload, movieController.importMovies);

// Vista API sync route
router.post('/vista-sync', movieController.syncFilmsFromVista);

export default router;

