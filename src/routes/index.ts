
import { Router, Request, Response } from 'express';
import config from '../config';
import healthCheckRouter from '../hooks/health.hook';
// Import route modules
import movieRoutes from '../modules/movies/routes';
import cinemaRoutes from '../modules/cinemas/routes';
import scheduleRoutes from '../modules/schedules/routes';

// Import website routes (Frontend API v1)
import websiteRoutes from '../modules/frontend_api_v1/website';

const router = Router();

router.use('/health', healthCheckRouter);


router.use('/movies', movieRoutes);
router.use('/cinemas', cinemaRoutes);
router.use('/schedules', scheduleRoutes);

// Public website APIs (Frontend API v1)
router.use('/website', websiteRoutes);

router.get('/', (_req: Request, res: Response): void => {
  res.json({
    success: true,
    message: 'Hayya Backend API',
    version: config.api.version,
    timestamp: new Date().toISOString(),
  });
});

export default router;

