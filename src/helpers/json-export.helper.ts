

import fs from 'fs';
import path from 'path';
import logger from '../utils/logger';

const getExportsDir = (): string => {
  const exportsDir = path.join(process.cwd(), 'exports');
  if (!fs.existsSync(exportsDir)) {
    fs.mkdirSync(exportsDir, { recursive: true });
    logger.debug('Created exports directory', { path: exportsDir });
  }
  return exportsDir;
};

export const exportToJson = async (
  filename: string,
  data: any,
  options?: {
    pretty?: boolean;
    timestamp?: boolean;
  }
): Promise<string> => {
  try {
    const exportsDir = getExportsDir();
    
    // Add timestamp to filename if requested
    let finalFilename = filename;
    if (options?.timestamp !== false) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0]; // YYYY-MM-DD
      finalFilename = `${filename}-${timestamp}`;
    }
    
    const filePath = path.join(exportsDir, `${finalFilename}.json`);
    
    // Convert data to JSON string
    const jsonString = options?.pretty !== false
      ? JSON.stringify(data, null, 2)
      : JSON.stringify(data);
    
    // Write to file
    fs.writeFileSync(filePath, jsonString, 'utf8');
    
    const fileSize = fs.statSync(filePath).size;
    logger.info(`Exported data to JSON file`, {
      filename: finalFilename,
      path: filePath,
      size: `${(fileSize / 1024).toFixed(2)} KB`,
      records: Array.isArray(data) ? data.length : 1,
    });
    
    return filePath;
  } catch (error) {
    logger.error('Failed to export data to JSON', { filename, error });
    throw error;
  }
};

export const exportCinemasToJson = async (): Promise<string> => {
  const { default: prisma } = await import('./database.helper');
  const cinemas = await prisma.m_cinema.findMany({
    orderBy: { cinema_name: 'asc' },
  });
  
  const exportData = {
    exportedAt: new Date().toISOString(),
    total: cinemas.length,
    cinemas,
  };
  
  return await exportToJson('cinemas', exportData);
};

export const exportMoviesToJson = async (): Promise<string> => {
  const { default: prisma } = await import('./database.helper');
  const movies = await prisma.m_movie.findMany({
    orderBy: { movie_title: 'asc' },
  });
  
  const exportData = {
    exportedAt: new Date().toISOString(),
    total: movies.length,
    movies,
  };
  
  return await exportToJson('movies', exportData);
};

export const exportSessionsToJson = async (): Promise<string> => {
  const { default: prisma } = await import('./database.helper');
  const schedules = await prisma.m_session.findMany({
    include: {
      movie_relation: {
        select: {
          movie_id: true,
          movie_title: true,
          movie_duration: true,
        },
      },
      cinema_relation: {
        select: {
          cinema_id: true,
          cinema_name: true,
          cinema_city: true,
        },
      },
    },
    orderBy: { session_show_time: 'asc' },
  });
  
  const exportData = {
    exportedAt: new Date().toISOString(),
    total: schedules.length,
    sessions: schedules,
  };
  
  return await exportToJson('sessions', exportData);
};

export const exportVistaApiResponse = async (
  type: 'films' | 'sessions' | 'cinemas' | 'clients' | 'clubs' | 'film-genres' | 'languages' | 'countries' | 'scheduled-films',
  data: any,
  metadata?: {
    cinemaId?: string;
    filmId?: string;
    date?: string;
    preferenceTypeId?: string;
    [key: string]: any;
  }
): Promise<string> => {
  try {
    const exportsDir = getExportsDir();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0]; // YYYY-MM-DD
    const time = new Date().toISOString().split('T')[1].split('.')[0].replace(/:/g, '-'); // HH-MM-SS
    
    // Build filename with metadata
    let filename = `vista-api-${type}-${timestamp}-${time}`;
    if (metadata?.cinemaId) {
      filename += `-cinema-${metadata.cinemaId}`;
    }
    if (metadata?.filmId) {
      filename += `-film-${metadata.filmId}`;
    }
    if (metadata?.date) {
      filename += `-date-${metadata.date}`;
    }
    
    const filePath = path.join(exportsDir, `${filename}.json`);
    
    // Create export data structure
    const exportData = {
      source: 'Vista API',
      type,
      exportedAt: new Date().toISOString(),
      metadata: metadata || {},
      total: Array.isArray(data) ? data.length : 1,
      data,
    };
    
    // Convert to JSON string (pretty printed)
    const jsonString = JSON.stringify(exportData, null, 2);
    
    // Write to file
    fs.writeFileSync(filePath, jsonString, 'utf8');
    
    const fileSize = fs.statSync(filePath).size;
    logger.info(`Exported Vista API ${type} response to JSON`, {
      filename,
      path: filePath,
      size: `${(fileSize / 1024).toFixed(2)} KB`,
      records: Array.isArray(data) ? data.length : 1,
      metadata,
    });
    
    return filePath;
  } catch (error) {
    logger.error('Failed to export Vista API response to JSON', { type, metadata, error });
    throw error;
  }
};

export const exportAllToJson = async (): Promise<{
  cinemas: string;
  movies: string;
  sessions: string;
}> => {
  logger.info('Starting full data export to JSON...');
  
  const [cinemasPath, moviesPath, sessionsPath] = await Promise.all([
    exportCinemasToJson(),
    exportMoviesToJson(),
    exportSessionsToJson(),
  ]);
  
  logger.info('Full data export completed', {
    cinemas: cinemasPath,
    movies: moviesPath,
    sessions: sessionsPath,
  });
  
  return {
    cinemas: cinemasPath,
    movies: moviesPath,
    sessions: sessionsPath,
  };
};

