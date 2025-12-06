
import { Router } from 'express';
import { body, query } from 'express-validator';
import { validateRequest } from '../../middleware/validation.middleware';
import * as cinemaController from './controller';

const router = Router();

const createCinemaValidation = [
  body('name')
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 1, max: 200 })
    .withMessage('Name must be between 1 and 200 characters'),
  body('address')
    .notEmpty()
    .withMessage('Address is required')
    .isLength({ min: 1, max: 500 })
    .withMessage('Address must be between 1 and 500 characters'),
  body('city')
    .notEmpty()
    .withMessage('City is required')
    .isLength({ min: 1, max: 100 })
    .withMessage('City must be between 1 and 100 characters'),
  body('capacity')
    .notEmpty()
    .withMessage('Capacity is required')
    .isInt({ min: 1 })
    .withMessage('Capacity must be a positive integer'),
  body('facilities')
    .notEmpty()
    .withMessage('Facilities is required')
    .isArray()
    .withMessage('Facilities must be an array'),
  validateRequest,
];

const updateCinemaValidation = [
  body('name')
    .optional()
    .isLength({ min: 1, max: 200 })
    .withMessage('Name must be between 1 and 200 characters'),
  body('address')
    .optional()
    .isLength({ min: 1, max: 500 })
    .withMessage('Address must be between 1 and 500 characters'),
  body('city')
    .optional()
    .isLength({ min: 1, max: 100 })
    .withMessage('City must be between 1 and 100 characters'),
  body('capacity')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Capacity must be a positive integer'),
  body('facilities')
    .optional()
    .isArray()
    .withMessage('Facilities must be an array'),
  validateRequest,
];

const getCinemasValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('city')
    .optional()
    .isString()
    .withMessage('City must be a string'),
  query('search')
    .optional()
    .isString()
    .withMessage('Search must be a string'),
  validateRequest,
];

router.get('/', getCinemasValidation, cinemaController.getCinemas);
router.get('/:id', cinemaController.getCinema);
router.post('/', createCinemaValidation, cinemaController.createCinema);
router.put('/:id', updateCinemaValidation, cinemaController.updateCinema);
router.delete('/:id', cinemaController.deleteCinema);

export default router;

