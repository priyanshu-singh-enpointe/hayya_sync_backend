

import { Router } from 'express';
import { body, query } from 'express-validator';
import { validateRequest } from '../../middleware/validation.middleware';
import * as scheduleController from './controller';

const router = Router();

/**
 * Validation rules for schedule creation
 */
const createScheduleValidation = [
  body('movieId')
    .notEmpty()
    .withMessage('Movie ID is required')
    .isUUID()
    .withMessage('Movie ID must be a valid UUID'),
  body('cinemaId')
    .notEmpty()
    .withMessage('Cinema ID is required')
    .isUUID()
    .withMessage('Cinema ID must be a valid UUID'),
  body('showTime')
    .notEmpty()
    .withMessage('Show time is required')
    .isISO8601()
    .withMessage('Show time must be a valid ISO 8601 date'),
  body('availableSeats')
    .notEmpty()
    .withMessage('Available seats is required')
    .isInt({ min: 0 })
    .withMessage('Available seats must be a non-negative integer'),
  body('price')
    .notEmpty()
    .withMessage('Price is required')
    .isFloat({ min: 0 })
    .withMessage('Price must be a non-negative number'),
  body('language')
    .optional()
    .isString()
    .withMessage('Language must be a string'),
  body('format')
    .optional()
    .isString()
    .withMessage('Format must be a string'),
  validateRequest,
];

/**
 * Validation rules for schedule update
 */
const updateScheduleValidation = [
  body('movieId')
    .optional()
    .isUUID()
    .withMessage('Movie ID must be a valid UUID'),
  body('cinemaId')
    .optional()
    .isUUID()
    .withMessage('Cinema ID must be a valid UUID'),
  body('showTime')
    .optional()
    .isISO8601()
    .withMessage('Show time must be a valid ISO 8601 date'),
  body('availableSeats')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Available seats must be a non-negative integer'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a non-negative number'),
  body('language')
    .optional()
    .isString()
    .withMessage('Language must be a string'),
  body('format')
    .optional()
    .isString()
    .withMessage('Format must be a string'),
  validateRequest,
];

/**
 * Validation rules for pagination and filters
 */
const getSchedulesValidation = [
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
  query('fromDate')
    .optional()
    .isISO8601()
    .withMessage('From date must be a valid ISO 8601 date'),
  query('toDate')
    .optional()
    .isISO8601()
    .withMessage('To date must be a valid ISO 8601 date'),
  validateRequest,
];

// Routes
router.get('/', getSchedulesValidation, scheduleController.getSchedules);
router.get('/:id', scheduleController.getSchedule);
router.post('/', createScheduleValidation, scheduleController.createSchedule);
router.put('/:id', updateScheduleValidation, scheduleController.updateSchedule);
router.delete('/:id', scheduleController.deleteSchedule);

// Vista API sync route
router.post('/vista-sync', scheduleController.syncSessionsFromVista);

export default router;

