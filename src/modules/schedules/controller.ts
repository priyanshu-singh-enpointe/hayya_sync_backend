

import { Response, NextFunction } from 'express';
import { CustomRequest } from '../../types';
import { sendSuccess, sendPaginated } from '../../helpers/api.helper';
import * as scheduleService from './service';
import { asyncHandler } from '../../middleware/validation.middleware';
import * as vistaSyncService from '../../services/vista-sync.service';

export const getSchedules = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { page, limit, movieId, cinemaId, date, fromDate, toDate } = req.query;

    const filters = {
      movieId: typeof movieId === 'string' ? movieId : undefined,
      cinemaId: typeof cinemaId === 'string' ? cinemaId : undefined,
      date: typeof date === 'string' ? date : undefined,
      fromDate: typeof fromDate === 'string' ? fromDate : undefined,
      toDate: typeof toDate === 'string' ? toDate : undefined,
    };

    const pageParam = typeof page === 'string' || typeof page === 'number' ? page : undefined;
    const limitParam = typeof limit === 'string' || typeof limit === 'number' ? limit : undefined;

    const result = await scheduleService.getAllSchedules(pageParam, limitParam, filters);
    sendPaginated(
      res,
      result.schedules,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Schedules fetched successfully'
    );
  }
);

export const getSchedule = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;
    const schedule = await scheduleService.getScheduleById(id);
    sendSuccess(res, schedule, 'Schedule fetched successfully');
  }
);

export const createSchedule = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const schedule = await scheduleService.createSchedule(req.body);
    sendSuccess(res, schedule, 'Schedule created successfully', 201);
  }
);

export const updateSchedule = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;
    const schedule = await scheduleService.updateSchedule(id, req.body);
    sendSuccess(res, schedule, 'Schedule updated successfully');
  }
);

export const deleteSchedule = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;
    await scheduleService.deleteSchedule(id);
    sendSuccess(res, null, 'Schedule deleted successfully');
  }
);

export const syncSessionsFromVista = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { cinemaId, filmId, date } = req.body;

    if (!cinemaId) {
      res.status(400).json({
        success: false,
        message: 'Cinema ID is required',
      });
      return;
    }

    const result = await vistaSyncService.syncAllSessionsFromVista(
      cinemaId,
      filmId,
      date
    );

    sendSuccess(
      res,
      result,
      `Synced ${result.total} sessions: ${result.created} created, ${result.updated} updated`
    );
  }
);

