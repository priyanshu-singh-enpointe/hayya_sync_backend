

import { Response, NextFunction } from 'express';
import { CustomRequest } from '../../types';
import { sendSuccess, sendPaginated } from '../../helpers/api.helper';
import * as cinemaService from './service';
import { asyncHandler } from '../../middleware/validation.middleware';

export const getCinemas = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { page, limit, city, search } = req.query;

    const filters = {
      city: typeof city === 'string' ? city : undefined,
      search: typeof search === 'string' ? search : undefined,
    };

    const pageParam = typeof page === 'string' || typeof page === 'number' ? page : undefined;
    const limitParam = typeof limit === 'string' || typeof limit === 'number' ? limit : undefined;

    const result = await cinemaService.getAllCinemas(pageParam, limitParam, filters);
    sendPaginated(
      res,
      result.cinemas,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Cinemas fetched successfully'
    );
  }
);

export const getCinema = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;
    const cinema = await cinemaService.getCinemaById(id);
    sendSuccess(res, cinema, 'Cinema fetched successfully');
  }
);

export const createCinema = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const cinema = await cinemaService.createCinema(req.body);
    sendSuccess(res, cinema, 'Cinema created successfully', 201);
  }
);

export const updateCinema = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;
    const cinema = await cinemaService.updateCinema(id, req.body);
    sendSuccess(res, cinema, 'Cinema updated successfully');
  }
);

export const deleteCinema = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;
    await cinemaService.deleteCinema(id);
    sendSuccess(res, null, 'Cinema deleted successfully');
  }
);

