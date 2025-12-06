

import * as cron from 'node-cron';
import logger from '../utils/logger';
import * as vistaSync from '../services/vista-sync.service';
import * as jsonExport from './json-export.helper';
import config from '../config';
import { PrismaClient } from '@prisma/client';
import prisma from './database.helper';

let movieSyncJob: cron.ScheduledTask | null = null;
let scheduleSyncJob: cron.ScheduledTask | null = null;
let cinemaSyncJob: cron.ScheduledTask | null = null;
let clientSyncJob: cron.ScheduledTask | null = null;
let clubSyncJob: cron.ScheduledTask | null = null;
let filmGenreSyncJob: cron.ScheduledTask | null = null;
let languageSyncJob: cron.ScheduledTask | null = null;
let countrySyncJob: cron.ScheduledTask | null = null;
let scheduledFilmSyncJob: cron.ScheduledTask | null = null;
let cinemaExportJob: cron.ScheduledTask | null = null;
let movieExportJob: cron.ScheduledTask | null = null;
let sessionExportJob: cron.ScheduledTask | null = null;

const syncMovies = async (): Promise<void> => {
  try {
    logger.info('Starting scheduled movies sync from Vista API...');
    const result = await vistaSync.syncAllFilmsFromVista();
    logger.info('Scheduled movies sync completed', {
      total: result.total,
      created: result.created,
      updated: result.updated,
      errors: result.errors.length,
    });
  } catch (error) {
    logger.error('Scheduled movies sync failed', error);
  }
};

const syncCinemas = async (): Promise<void> => {
  try {
    logger.info('Starting scheduled cinemas sync from Vista API...');
    const result = await vistaSync.syncAllCinemasFromVista();
    logger.info('Scheduled cinemas sync completed', {
      total: result.total,
      created: result.created,
      updated: result.updated,
      errors: result.errors.length,
    });
  } catch (error) {
    logger.error('Scheduled cinemas sync failed', error);
  }
};

const syncClients = async (): Promise<void> => {
  try {
    logger.info('Starting scheduled clients sync from Vista API...');
    const result = await vistaSync.syncAllClientsFromVista();
    logger.info('Scheduled clients sync completed', {
      total: result.total,
      exported: result.exported,
      errors: result.errors.length,
    });
  } catch (error) {
    logger.error('Scheduled clients sync failed', error);
  }
};

const syncClubs = async (): Promise<void> => {
  try {
    logger.info('Starting scheduled clubs sync from Vista API...');
    const result = await vistaSync.syncAllClubsFromVista();
    logger.info('Scheduled clubs sync completed', {
      total: result.total,
      exported: result.exported,
      errors: result.errors.length,
    });
  } catch (error) {
    logger.error('Scheduled clubs sync failed', error);
  }
};

const syncFilmGenres = async (): Promise<void> => {
  try {
    logger.info('Starting scheduled film genres sync from Vista API...');
    const result = await vistaSync.syncAllFilmGenresFromVista();
    logger.info('Scheduled film genres sync completed', {
      total: result.total,
      created: result.created,
      updated: result.updated,
      errors: result.errors.length,
    });
  } catch (error) {
    logger.error('Scheduled film genres sync failed', error);
  }
};

const syncLanguages = async (): Promise<void> => {
  try {
    logger.info('Starting scheduled languages sync from Vista API...');
    const result = await vistaSync.syncAllLanguagesFromVista();
    logger.info('Scheduled languages sync completed', {
      total: result.total,
      created: result.created,
      updated: result.updated,
      errors: result.errors.length,
    });
  } catch (error) {
    logger.error('Scheduled languages sync failed', error);
  }
};

const syncCountries = async (): Promise<void> => {
  try {
    logger.info('Starting scheduled countries sync from Vista API...');
    const result = await vistaSync.syncAllCountriesFromVista();
    logger.info('Scheduled countries sync completed', {
      total: result.total,
      created: result.created,
      updated: result.updated,
      errors: result.errors.length,
    });
  } catch (error) {
    logger.error('Scheduled countries sync failed', error);
  }
};

const syncScheduledFilms = async (): Promise<void> => {
  try {
    logger.info('Starting scheduled films sync from Vista API...');
    const result = await vistaSync.syncAllScheduledFilmsFromVista();
    logger.info('Scheduled films sync completed', {
      total: result.total,
      exported: result.exported,
      errors: result.errors.length,
    });
  } catch (error) {
    logger.error('Scheduled films sync failed', error);
  }
};

const exportCinemas = async (): Promise<void> => {
  try {
    logger.info('Starting scheduled cinemas export to JSON...');
    const filePath = await jsonExport.exportCinemasToJson();
    logger.info('Scheduled cinemas export completed', { filePath });
  } catch (error) {
    logger.error('Scheduled cinemas export failed', error);
  }
};

const exportMovies = async (): Promise<void> => {
  try {
    logger.info('Starting scheduled movies export to JSON...');
    const filePath = await jsonExport.exportMoviesToJson();
    logger.info('Scheduled movies export completed', { filePath });
  } catch (error) {
    logger.error('Scheduled movies export failed', error);
  }
};

const exportSessions = async (): Promise<void> => {
  try {
    logger.info('Starting scheduled sessions export to JSON...');
    const filePath = await jsonExport.exportSessionsToJson();
    logger.info('Scheduled sessions export completed', { filePath });
  } catch (error) {
    logger.error('Scheduled sessions export failed', error);
  }
};

const syncSchedules = async (): Promise<void> => {
  try {
    logger.info('Starting scheduled schedules sync from Vista API...');
   
    const cinemas = await prisma.m_cinema.findMany({
      select: { cinema_id: true, cinema_external_id: true },
    });

    if (cinemas.length === 0) {
      logger.warn('No cinemas found. Skipping schedules sync.');
      return;
    }

    let totalCreated = 0;
    let totalUpdated = 0;
    let totalErrors = 0;

    for (const cinema of cinemas) {
      try {
        const vistaCinemaId = cinema.cinema_external_id || cinema.cinema_id.toString(); // Use external ID if available
        const result = await vistaSync.syncAllSessionsFromVista(vistaCinemaId);
        totalCreated += result.created;
        totalUpdated += result.updated;
        totalErrors += result.errors.length;
      } catch (error) {
        logger.error(`Failed to sync schedules for cinema ${cinema.cinema_id}`, error);
        totalErrors++;
      }
    }

    logger.info('Scheduled schedules sync completed', {
      cinemas: cinemas.length,
      totalCreated,
      totalUpdated,
      totalErrors,
    });
  } catch (error) {
    logger.error('Scheduled schedules sync failed', error);
  }
};

export const startCronJobs = (): void => {
  if (!config.cron.enabled) {
    logger.info('Cron jobs are disabled');
    return;
  }

  logger.info('Starting cron jobs...');

  // Movies sync: Every 1 minute (for testing)
  const movieCronExpression = config.cron.movieSyncInterval || '*/1 * * * *';
  const movieTimezone = config.cron.timezone || 'UTC';
  movieSyncJob = cron.schedule(movieCronExpression, syncMovies, {
    timezone: movieTimezone,
  });
  logger.info(`Movies sync cron job started: ${movieCronExpression} (every 1 minute)`, {
    timezone: movieTimezone,
  });

  // Cinemas sync: Every 1 minute (for testing)
  const cinemaCronExpression = config.cron.cinemaSyncInterval || '*/1 * * * *';
  const cinemaTimezone = config.cron.timezone || 'UTC';
  cinemaSyncJob = cron.schedule(cinemaCronExpression, syncCinemas, {
    timezone: cinemaTimezone,
  });
  logger.info(`Cinemas sync cron job started: ${cinemaCronExpression} (every 1 minute)`, {
    timezone: cinemaTimezone,
  });

  // Schedules sync: Every 1 minute (for testing)
  const scheduleCronExpression = config.cron.scheduleSyncInterval || '*/1 * * * *';
  const scheduleTimezone = config.cron.timezone || 'UTC';
  scheduleSyncJob = cron.schedule(scheduleCronExpression, syncSchedules, {
    timezone: scheduleTimezone,
  });
  logger.info(`Schedules sync cron job started: ${scheduleCronExpression} (every 1 minute)`, {
    timezone: scheduleTimezone,
  });

  // Clients sync: Every 1 minute (for testing)
  const clientCronExpression = config.cron.clientSyncInterval || '*/1 * * * *';
  const clientTimezone = config.cron.timezone || 'UTC';
  clientSyncJob = cron.schedule(clientCronExpression, syncClients, {
    timezone: clientTimezone,
  });
  logger.info(`Clients sync cron job started: ${clientCronExpression} (every 1 minute)`, {
    timezone: clientTimezone,
  });

  // Clubs sync: Every 1 minute (for testing)
  const clubCronExpression = config.cron.clubSyncInterval || '*/1 * * * *';
  const clubTimezone = config.cron.timezone || 'UTC';
  clubSyncJob = cron.schedule(clubCronExpression, syncClubs, {
    timezone: clubTimezone,
  });
  logger.info(`Clubs sync cron job started: ${clubCronExpression} (every 1 minute)`, {
    timezone: clubTimezone,
  });

  // Film Genres sync: Every 1 minute (for testing)
  const filmGenreCronExpression = config.cron.filmGenreSyncInterval || '*/1 * * * *';
  const filmGenreTimezone = config.cron.timezone || 'UTC';
  filmGenreSyncJob = cron.schedule(filmGenreCronExpression, syncFilmGenres, {
    timezone: filmGenreTimezone,
  });
  logger.info(`Film genres sync cron job started: ${filmGenreCronExpression} (every 1 minute)`, {
    timezone: filmGenreTimezone,
  });

  // Languages sync: Every 1 minute (for testing)
  const languageCronExpression = config.cron.languageSyncInterval || '*/1 * * * *';
  const languageTimezone = config.cron.timezone || 'UTC';
  languageSyncJob = cron.schedule(languageCronExpression, syncLanguages, {
    timezone: languageTimezone,
  });
  logger.info(`Languages sync cron job started: ${languageCronExpression} (every 1 minute)`, {
    timezone: languageTimezone,
  });

  // Countries sync: Every 1 minute (for testing)
  const countryCronExpression = config.cron.countrySyncInterval || '*/1 * * * *';
  const countryTimezone = config.cron.timezone || 'UTC';
  countrySyncJob = cron.schedule(countryCronExpression, syncCountries, {
    timezone: countryTimezone,
  });
  logger.info(`Countries sync cron job started: ${countryCronExpression} (every 1 minute)`, {
    timezone: countryTimezone,
  });

  // Scheduled Films sync: Every 1 minute (for testing)
  const scheduledFilmCronExpression = config.cron.scheduledFilmSyncInterval || '*/1 * * * *';
  const scheduledFilmTimezone = config.cron.timezone || 'UTC';
  scheduledFilmSyncJob = cron.schedule(scheduledFilmCronExpression, syncScheduledFilms, {
    timezone: scheduledFilmTimezone,
  });
  logger.info(`Scheduled films sync cron job started: ${scheduledFilmCronExpression} (every 1 minute)`, {
    timezone: scheduledFilmTimezone,
  });

  // Run initial sync if configured
  if (config.cron.runOnStartup) {
    logger.info('Running initial sync on startup...');
    setTimeout(() => {
      syncCinemas().catch((error) => {
        logger.error('Initial cinemas sync failed', error);
      });
      // Delay movies sync slightly
      setTimeout(() => {
        syncMovies().catch((error) => {
          logger.error('Initial movies sync failed', error);
        });
        // Delay schedules sync slightly to avoid overwhelming the API
        setTimeout(() => {
          syncSchedules().catch((error) => {
            logger.error('Initial schedules sync failed', error);
          });
          // Delay clients sync slightly
          setTimeout(() => {
            syncClients().catch((error) => {
              logger.error('Initial clients sync failed', error);
            });
            // Delay clubs sync slightly
            setTimeout(() => {
              syncClubs().catch((error) => {
                logger.error('Initial clubs sync failed', error);
              });
              // Delay film genres sync slightly
              setTimeout(() => {
                syncFilmGenres().catch((error) => {
                  logger.error('Initial film genres sync failed', error);
                });
                // Delay languages sync slightly
                setTimeout(() => {
                  syncLanguages().catch((error) => {
                    logger.error('Initial languages sync failed', error);
                  });
                    // Delay countries sync slightly
                    setTimeout(() => {
                      syncCountries().catch((error) => {
                        logger.error('Initial countries sync failed', error);
                      });
                    // Delay scheduled films sync slightly
                    setTimeout(() => {
                      syncScheduledFilms().catch((error) => {
                        logger.error('Initial scheduled films sync failed', error);
                      });
                    }, 5000);
                  }, 5000);
                }, 5000);
              }, 5000);
            }, 5000);
          }, 5000);
        }, 5000);
      }, 5000);
    }, 10000); // Wait 10 seconds after startup
  }
};

/**
 * Stop all cron jobs
 */
export const stopCronJobs = (): void => {
  logger.info('Stopping cron jobs...');

  if (movieSyncJob) {
    movieSyncJob.stop();
    movieSyncJob = null;
    logger.info('Movies sync cron job stopped');
  }

  if (cinemaSyncJob) {
    cinemaSyncJob.stop();
    cinemaSyncJob = null;
    logger.info('Cinemas sync cron job stopped');
  }

  if (scheduleSyncJob) {
    scheduleSyncJob.stop();
    scheduleSyncJob = null;
    logger.info('Schedules sync cron job stopped');
  }

  if (clientSyncJob) {
    clientSyncJob.stop();
    clientSyncJob = null;
    logger.info('Clients sync cron job stopped');
  }

  if (clubSyncJob) {
    clubSyncJob.stop();
    clubSyncJob = null;
    logger.info('Clubs sync cron job stopped');
  }

  if (filmGenreSyncJob) {
    filmGenreSyncJob.stop();
    filmGenreSyncJob = null;
    logger.info('Film genres sync cron job stopped');
  }

  if (languageSyncJob) {
    languageSyncJob.stop();
    languageSyncJob = null;
    logger.info('Languages sync cron job stopped');
  }

  if (countrySyncJob) {
    countrySyncJob.stop();
    countrySyncJob = null;
    logger.info('Countries sync cron job stopped');
  }

  if (scheduledFilmSyncJob) {
    scheduledFilmSyncJob.stop();
    scheduledFilmSyncJob = null;
    logger.info('Scheduled films sync cron job stopped');
  }
};

/**
 * Get cron job status
 */
export const getCronJobStatus = (): {
  enabled: boolean;
  timezone: string;
  movies: { running: boolean; expression: string };
  cinemas: { running: boolean; expression: string };
  schedules: { running: boolean; expression: string };
  clients: { running: boolean; expression: string };
  clubs: { running: boolean; expression: string };
  filmGenres: { running: boolean; expression: string };
  languages: { running: boolean; expression: string };
    countries: { running: boolean; expression: string };
  scheduledFilms: { running: boolean; expression: string };
} => {
  return {
    enabled: config.cron.enabled,
    timezone: config.cron.timezone || 'UTC',
    movies: {
      running: movieSyncJob !== null,
      expression: config.cron.movieSyncInterval || '*/1 * * * *',
    },
    cinemas: {
      running: cinemaSyncJob !== null,
      expression: config.cron.cinemaSyncInterval || '*/1 * * * *',
    },
    schedules: {
      running: scheduleSyncJob !== null,
      expression: config.cron.scheduleSyncInterval || '*/1 * * * *',
    },
    clients: {
      running: clientSyncJob !== null,
      expression: config.cron.clientSyncInterval || '*/1 * * * *',
    },
    clubs: {
      running: clubSyncJob !== null,
      expression: config.cron.clubSyncInterval || '*/1 * * * *',
    },
    filmGenres: {
      running: filmGenreSyncJob !== null,
      expression: config.cron.filmGenreSyncInterval || '*/1 * * * *',
    },
    languages: {
      running: languageSyncJob !== null,
      expression: config.cron.languageSyncInterval || '*/1 * * * *',
    },
    countries: {
      running: countrySyncJob !== null,
      expression: config.cron.countrySyncInterval || '*/1 * * * *',
    },
    scheduledFilms: {
      running: scheduledFilmSyncJob !== null,
      expression: config.cron.scheduledFilmSyncInterval || '*/1 * * * *',
    },
  };
};

