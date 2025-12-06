/**
 * Unified Sync Script
 * 
 * This script allows syncing data from different sources (Vista, Bridze, Show Bizz)
 * Usage:
 *   npm run vista    - Sync from Vista API
 *   npm run bridze   - Sync from Bridze API
 *   npm run showbizz - Sync from Show Bizz API
 *   npm run hayya    - Sync from all sources (Vista, Bridze, Show Bizz)
 */

import * as vistaSync from '../services/vista-sync.service';
import * as bridzeSync from '../services/bridze-sync.service';
import * as showBizzSync from '../services/showbizz-sync.service';
import logger from '../utils/logger';
import prisma from '../helpers/database.helper';

type DataSource = 'VISTA' | 'BRIDZE' | 'SHOW_BIZZ' | 'ALL';

/**
 * Sync movies from a specific data source
 */
const syncMovies = async (source: DataSource): Promise<void> => {
  try {
    logger.info(`Starting movies sync from ${source}...`);
    
    let result;
    switch (source) {
      case 'VISTA':
        result = await vistaSync.syncAllFilmsFromVista();
        break;
      case 'BRIDZE':
        result = await bridzeSync.syncAllFilmsFromBridze();
        break;
      case 'SHOW_BIZZ':
        result = await showBizzSync.syncAllFilmsFromShowBizz();
        break;
      case 'ALL':
        // Sync from all sources sequentially
        logger.info('Syncing movies from all sources...');
        const vistaResult = await vistaSync.syncAllFilmsFromVista();
        logger.info('Vista movies sync completed', vistaResult);
        
        const bridzeResult = await bridzeSync.syncAllFilmsFromBridze();
        logger.info('Bridze movies sync completed', bridzeResult);
        
        const showBizzResult = await showBizzSync.syncAllFilmsFromShowBizz();
        logger.info('Show Bizz movies sync completed', showBizzResult);
        
        result = {
          total: vistaResult.total + bridzeResult.total + showBizzResult.total,
          created: vistaResult.created + bridzeResult.created + showBizzResult.created,
          updated: vistaResult.updated + bridzeResult.updated + showBizzResult.updated,
          errors: [...vistaResult.errors, ...bridzeResult.errors, ...showBizzResult.errors],
        };
        break;
      default:
        throw new Error(`Unknown data source: ${source}`);
    }
    
    logger.info(`Movies sync from ${source} completed`, {
      total: result.total,
      created: result.created,
      updated: result.updated,
      errors: result.errors.length,
    });
    
    if (result.errors.length > 0) {
      logger.warn(`Movies sync from ${source} completed with ${result.errors.length} errors`, {
        errors: result.errors.slice(0, 10), // Log first 10 errors
      });
    }
  } catch (error) {
    logger.error(`Movies sync from ${source} failed`, error);
    throw error;
  }
};

/**
 * Sync cinemas from a specific data source
 */
const syncCinemas = async (source: DataSource): Promise<void> => {
  try {
    logger.info(`Starting cinemas sync from ${source}...`);
    
    let result;
    switch (source) {
      case 'VISTA':
        result = await vistaSync.syncAllCinemasFromVista();
        break;
      case 'BRIDZE':
        result = await bridzeSync.syncAllCinemasFromBridze();
        break;
      case 'SHOW_BIZZ':
        result = await showBizzSync.syncAllCinemasFromShowBizz();
        break;
      case 'ALL':
        // Sync from all sources sequentially
        logger.info('Syncing cinemas from all sources...');
        const vistaResult = await vistaSync.syncAllCinemasFromVista();
        logger.info('Vista cinemas sync completed', vistaResult);
        
        const bridzeResult = await bridzeSync.syncAllCinemasFromBridze();
        logger.info('Bridze cinemas sync completed', bridzeResult);
        
        const showBizzResult = await showBizzSync.syncAllCinemasFromShowBizz();
        logger.info('Show Bizz cinemas sync completed', showBizzResult);
        
        result = {
          total: vistaResult.total + bridzeResult.total + showBizzResult.total,
          created: vistaResult.created + bridzeResult.created + showBizzResult.created,
          updated: vistaResult.updated + bridzeResult.updated + showBizzResult.updated,
          errors: [...vistaResult.errors, ...bridzeResult.errors, ...showBizzResult.errors],
        };
        break;
      default:
        throw new Error(`Unknown data source: ${source}`);
    }
    
    logger.info(`Cinemas sync from ${source} completed`, {
      total: result.total,
      created: result.created,
      updated: result.updated,
      errors: result.errors.length,
    });
    
    if (result.errors.length > 0) {
      logger.warn(`Cinemas sync from ${source} completed with ${result.errors.length} errors`, {
        errors: result.errors.slice(0, 10), // Log first 10 errors
      });
    }
  } catch (error) {
    logger.error(`Cinemas sync from ${source} failed`, error);
    throw error;
  }
};

/**
 * Sync sessions from a specific data source
 */
const syncSessions = async (source: DataSource): Promise<void> => {
  try {
    logger.info(`Starting sessions sync from ${source}...`);
    
    let result;
    switch (source) {
      case 'VISTA':
        // Vista requires cinema IDs
        const vistaCinemas = await prisma.m_cinema.findMany({
          where: { cinema_data_source: 'VISTA' },
          select: { cinema_id: true, cinema_external_id: true },
        });
        
        if (vistaCinemas.length === 0) {
          logger.warn('No Vista cinemas found. Skipping Vista sessions sync.');
          result = { total: 0, created: 0, updated: 0, errors: [] };
        } else {
          let totalCreated = 0;
          let totalUpdated = 0;
          const errors: any[] = [];
          
          for (const cinema of vistaCinemas) {
            try {
              const vistaCinemaId = cinema.cinema_external_id || cinema.cinema_id;
              const cinemaResult = await vistaSync.syncAllSessionsFromVista(vistaCinemaId);
              totalCreated += cinemaResult.created;
              totalUpdated += cinemaResult.updated;
              errors.push(...cinemaResult.errors);
            } catch (error) {
              logger.error(`Failed to sync Vista sessions for cinema ${cinema.cinema_id}`, error);
              errors.push({ cinema_id: cinema.cinema_id, error });
            }
          }
          
          result = {
            total: vistaCinemas.length,
            created: totalCreated,
            updated: totalUpdated,
            errors,
          };
        }
        break;
      case 'BRIDZE':
        result = await bridzeSync.syncAllSessionsFromBridze();
        break;
      case 'SHOW_BIZZ':
        result = await showBizzSync.syncAllSessionsFromShowBizz();
        break;
      case 'ALL':
        // Sync from all sources sequentially
        logger.info('Syncing sessions from all sources...');
        
        // Vista sessions
        const vistaCinemasAll = await prisma.m_cinema.findMany({
          where: { cinema_data_source: 'VISTA' },
          select: { cinema_id: true, cinema_external_id: true },
        });
        
        let vistaSessionsResult = { total: 0, created: 0, updated: 0, errors: [] as any[] };
        if (vistaCinemasAll.length > 0) {
          for (const cinema of vistaCinemasAll) {
            try {
              const vistaCinemaId = cinema.cinema_external_id || cinema.cinema_id;
              const cinemaResult = await vistaSync.syncAllSessionsFromVista(vistaCinemaId);
              vistaSessionsResult.created += cinemaResult.created;
              vistaSessionsResult.updated += cinemaResult.updated;
              vistaSessionsResult.errors.push(...cinemaResult.errors);
            } catch (error) {
              logger.error(`Failed to sync Vista sessions for cinema ${cinema.cinema_id}`, error);
              vistaSessionsResult.errors.push({ cinema_id: cinema.cinema_id, error });
            }
          }
          vistaSessionsResult.total = vistaCinemasAll.length;
        }
        logger.info('Vista sessions sync completed', vistaSessionsResult);
        
        const bridzeSessionsResult = await bridzeSync.syncAllSessionsFromBridze();
        logger.info('Bridze sessions sync completed', bridzeSessionsResult);
        
        const showBizzSessionsResult = await showBizzSync.syncAllSessionsFromShowBizz();
        logger.info('Show Bizz sessions sync completed', showBizzSessionsResult);
        
        result = {
          total: vistaSessionsResult.total + bridzeSessionsResult.total + showBizzSessionsResult.total,
          created: vistaSessionsResult.created + bridzeSessionsResult.created + showBizzSessionsResult.created,
          updated: vistaSessionsResult.updated + bridzeSessionsResult.updated + showBizzSessionsResult.updated,
          errors: [...vistaSessionsResult.errors, ...bridzeSessionsResult.errors, ...showBizzSessionsResult.errors],
        };
        break;
      default:
        throw new Error(`Unknown data source: ${source}`);
    }
    
    logger.info(`Sessions sync from ${source} completed`, {
      total: result.total,
      created: result.created,
      updated: result.updated,
      errors: result.errors.length,
    });
    
    if (result.errors.length > 0) {
      logger.warn(`Sessions sync from ${source} completed with ${result.errors.length} errors`, {
        errors: result.errors.slice(0, 10), // Log first 10 errors
      });
    }
  } catch (error) {
    logger.error(`Sessions sync from ${source} failed`, error);
    throw error;
  }
};

/**
 * Main sync function - syncs all data types from a specific source
 */
const syncAll = async (source: DataSource): Promise<void> => {
  logger.info(`========================================`);
  logger.info(`Starting full sync from ${source}`);
  logger.info(`========================================`);
  
  const startTime = Date.now();
  
  try {
    // Sync in order: Movies -> Cinemas -> Sessions
    await syncMovies(source);
    await syncCinemas(source);
    await syncSessions(source);
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    logger.info(`========================================`);
    logger.info(`Full sync from ${source} completed in ${duration}s`);
    logger.info(`========================================`);
  } catch (error) {
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    logger.error(`========================================`);
    logger.error(`Full sync from ${source} failed after ${duration}s`, error);
    logger.error(`========================================`);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
};

// Main execution
const main = async () => {
  // Get data source from command line argument or environment variable
  const args = process.argv.slice(2);
  const dataSourceArg = args[0]?.toUpperCase() || process.env.DATA_SOURCE?.toUpperCase() || 'VISTA';
  
  // Validate data source
  const validSources: DataSource[] = ['VISTA', 'BRIDZE', 'SHOW_BIZZ', 'ALL'];
  if (!validSources.includes(dataSourceArg as DataSource)) {
    logger.error(`Invalid data source: ${dataSourceArg}`);
    logger.info(`Valid sources: ${validSources.join(', ')}`);
    process.exit(1);
  }
  
  const dataSource = dataSourceArg as DataSource;
  
  try {
    await syncAll(dataSource);
    process.exit(0);
  } catch (error) {
    logger.error('Sync script failed', error);
    process.exit(1);
  }
};

// Run if executed directly
if (require.main === module) {
  main();
}

export { syncAll, syncMovies, syncCinemas, syncSessions };

