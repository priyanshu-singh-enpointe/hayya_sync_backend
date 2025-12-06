
import { Router } from 'express';

const router = Router();

// Import frontend API v1 routes
import bannerRoutes from './banners/routes';
import moviesListingRoutes from './movies-listing/routes';
import showtimesListingRoutes from './showtimes-listing/routes';
import countriesListingRoutes from './countries-listing/routes';
import genresListingRoutes from './genres-listing/routes';
import ratingsListingRoutes from './ratings-listing/routes';
import languagesListingRoutes from './languages-listing/routes';
import cinemasListingRoutes from './cinemas-listing/routes';
import sessionsListingRoutes from './sessions-listing/routes';

// Mount frontend API routes
router.use('/banners', bannerRoutes);
router.use('/movies-listing', moviesListingRoutes);
router.use('/showtimes-listing', showtimesListingRoutes);
router.use('/countries-listing', countriesListingRoutes);
router.use('/genres-listing', genresListingRoutes);
router.use('/ratings-listing', ratingsListingRoutes);
router.use('/languages-listing', languagesListingRoutes);
router.use('/cinemas-listing', cinemasListingRoutes);
router.use('/sessions-listing', sessionsListingRoutes);

export default router;

