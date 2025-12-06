

import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationChain, query as queryValidator } from 'express-validator';
import { sendError } from './api.helper';

export const validateRequest = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map((error) => ({
      field: error.type === 'field' ? error.path : undefined,
      message: error.msg,
    }));
    
    return sendError(
      res,
      'Validation failed',
      400,
      JSON.stringify(errorMessages)
    );
  }
  
  next();
};

export const validate = (validations: ValidationChain[]) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Run all validations
    await Promise.all(validations.map((validation) => validation.run(req)));
    
    // Check for errors
    validateRequest(req, res, next);
  };
};

export const paginationValidation = {
  page: (optional: boolean = false): ValidationChain => {
    const rule = queryValidator('page')
      .optional({ nullable: true, checkFalsy: true })
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer');
    
    if (!optional) {
      return queryValidator('page')
        .notEmpty()
        .withMessage('Page is required')
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer');
    }
    
    return rule;
  },
  
  limit: (optional: boolean = false): ValidationChain => {
    const rule = queryValidator('limit')
      .optional({ nullable: true, checkFalsy: true })
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100');
    
    if (!optional) {
      return queryValidator('limit')
        .notEmpty()
        .withMessage('Limit is required')
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100');
    }
    
    return rule;
  },
};

export const sanitizeString = (value: string): string => {
  return value.trim().replace(/\s+/g, ' ');
};

export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isValidDate = (date: string): boolean => {
  const dateObj = new Date(date);
  return !isNaN(dateObj.getTime()) && dateObj.toISOString().startsWith(date);
};

export const isValidUrl = (url: string): boolean => {
  try {
    // Simple URL validation using regex
    const urlPattern = /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;
    return urlPattern.test(url);
  } catch {
    return false;
  }
};

