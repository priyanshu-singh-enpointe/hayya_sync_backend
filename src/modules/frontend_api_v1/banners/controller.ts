/**
 * Banners Controller
 * 
 * Handles HTTP requests for website banner endpoints.
 * All routes are prefixed with /api/banners
 */

import { Response, NextFunction } from 'express';
import { CustomRequest } from '../../../types';
import { sendSuccess } from '../../../helpers/api.helper';
import * as bannerService from './service';
import { asyncHandler } from '../../../middleware/validation.middleware';

/**
 * Get featured movies for banner
 * GET /api/banners/featured
 */
export const getFeatured = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const limit = req.query.limit 
      ? parseInt(String(req.query.limit), 10) 
      : 10;

    const movies = await bannerService.getFeaturedMovies(limit);
    sendSuccess(res, movies, 'Featured movies fetched successfully', 200);
  }
);

/**
 * Get coming soon movies for banner
 * GET /api/banners/coming-soon
 */
export const getComingSoon = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const limit = req.query.limit 
      ? parseInt(String(req.query.limit), 10) 
      : 10;

    const movies = await bannerService.getComingSoonMovies(limit);
    sendSuccess(res, movies, 'Coming soon movies fetched successfully', 200);
  }
);

/**
 * Get complete banner data (featured + coming soon)
 * GET /api/banners
 */
export const getBanner = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const featuredLimit = req.query.featuredLimit 
      ? parseInt(String(req.query.featuredLimit), 10) 
      : 5;
    const comingSoonLimit = req.query.comingSoonLimit 
      ? parseInt(String(req.query.comingSoonLimit), 10) 
      : 5;

    const bannerData = await bannerService.getBannerData(featuredLimit, comingSoonLimit);
    sendSuccess(res, bannerData, 'Banner data fetched successfully', 200);
  }
);

