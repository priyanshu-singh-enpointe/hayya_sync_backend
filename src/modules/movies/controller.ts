import { Response, NextFunction } from 'express';
import { CustomRequest, Movie } from '../../types';
import { sendSuccess, sendPaginated } from '../../helpers/api.helper';
import * as movieService from './service';
import { asyncHandler } from '../../middleware/validation.middleware';
import {
  exportToExcel,
  exportToCSV,
  autoImport,
  ColumnDefinition,
  detectFileFormat,
} from '../../helpers/excel.helper';
import * as vistaSyncService from '../../services/vista-sync.service';

export const getMovies = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { page, limit, genre, search, minRating } = req.query;

    const filters = {
      genre: typeof genre === 'string' ? genre : undefined,
      search: typeof search === 'string' ? search : undefined,
      minRating: typeof minRating === 'string' ? parseFloat(minRating) : undefined,
    };

    const pageParam = typeof page === 'string' || typeof page === 'number' ? page : undefined;
    const limitParam = typeof limit === 'string' || typeof limit === 'number' ? limit : undefined;

    const result = await movieService.getAllMovies(pageParam, limitParam, filters);
    sendPaginated(
      res,
      result.movies,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Movies fetched successfully'
    );
  }
);

export const getMovie = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;
    const movie = await movieService.getMovieById(id);
    sendSuccess(res, movie, 'Movie fetched successfully');
  }
);

export const createMovie = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const movie = await movieService.createMovie(req.body);
    sendSuccess(res, movie, 'Movie created successfully', 201);
  }
);

export const updateMovie = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;
    const movie = await movieService.updateMovie(id, req.body);
    sendSuccess(res, movie, 'Movie updated successfully');
  }
);

export const deleteMovie = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { id } = req.params;
    await movieService.deleteMovie(id);
    sendSuccess(res, null, 'Movie deleted successfully');
  }
);

export const syncMovie = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const movie = await movieService.syncMovie(req.body);
    sendSuccess(res, movie, 'Movie synced successfully', 201);
  }
);

const movieColumns: ColumnDefinition<Movie>[] = [
  { header: 'ID', key: 'id', width: 36 },
  { header: 'Title', key: 'title', width: 30 },
  { header: 'Description', key: 'description', width: 50 },
  {
    header: 'Release Date',
    key: 'releaseDate',
    width: 15,
    formatter: (value) => (value instanceof Date ? value.toISOString().split('T')[0] : ''),
    parser: (value) => new Date(value),
  },
  { header: 'Duration (minutes)', key: 'duration', width: 15 },
  {
    header: 'Genre',
    key: 'genre',
    width: 30,
    formatter: (value) => (Array.isArray(value) ? value.join(', ') : JSON.stringify(value)),
    parser: (value) => {
      try {
        return JSON.parse(value);
      } catch {
        return value.split(',').map((g: string) => g.trim());
      }
    },
  },
  { header: 'Rating', key: 'rating', width: 10, parser: (value) => parseFloat(value) || null },
  { header: 'Poster URL', key: 'posterUrl', width: 40 },
  { header: 'Trailer URL', key: 'trailerUrl', width: 40 },
  { header: 'External ID', key: 'externalId', width: 30 },
  {
    header: 'Synced At',
    key: 'syncedAt',
    width: 20,
    formatter: (value) => (value instanceof Date ? value.toISOString() : ''),
    parser: (value) => new Date(value),
  },
  {
    header: 'Created At',
    key: 'createdAt',
    width: 20,
    formatter: (value) => (value instanceof Date ? value.toISOString() : ''),
    parser: (value) => new Date(value),
  },
  {
    header: 'Updated At',
    key: 'updatedAt',
    width: 20,
    formatter: (value) => (value instanceof Date ? value.toISOString() : ''),
    parser: (value) => new Date(value),
  },
];

export const exportMoviesToExcel = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { page, limit } = req.query;
    const pageParam = typeof page === 'string' || typeof page === 'number' ? page : undefined;
    const limitParam = typeof limit === 'string' || typeof limit === 'number' ? limit : undefined;

    // Get all movies (for export, we might want all data)
    const result = await movieService.getAllMovies(pageParam, limitParam);
    const buffer = exportToExcel(result.movies as unknown as Movie[], movieColumns, { sheetName: 'Movies' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=movies_${new Date().toISOString().split('T')[0]}.xlsx`);
    res.send(buffer);
  }
);

export const exportMoviesToCSV = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { page, limit } = req.query;
    const pageParam = typeof page === 'string' || typeof page === 'number' ? page : undefined;
    const limitParam = typeof limit === 'string' || typeof limit === 'number' ? limit : undefined;

    const result = await movieService.getAllMovies(pageParam, limitParam);
    const csv = await exportToCSV(result.movies as unknown as Movie[], movieColumns);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=movies_${new Date().toISOString().split('T')[0]}.csv`);
    res.send(csv);
  }
);
export const importMovies = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
      return;
    }

    const fileBuffer = req.file.buffer;
    const filename = req.file.originalname;

    // Validate file format
    const format = detectFileFormat(fileBuffer, filename);
    if (format === 'unknown') {
      res.status(400).json({
        success: false,
        message: 'Unsupported file format. Please provide Excel (.xlsx) or CSV (.csv) file.',
      });
      return;
    }

    // Import data
    let importedData: any[];
    try {
      importedData = autoImport(fileBuffer, movieColumns, filename, {
        hasHeader: true,
        validateRow: (row, index) => {
          if (!row.title) {
            return `Row ${index + 1}: Title is required`;
          }
          if (!row.releaseDate) {
            return `Row ${index + 1}: Release date is required`;
          }
          if (!row.duration || isNaN(Number(row.duration))) {
            return `Row ${index + 1}: Duration must be a valid number`;
          }
          return true;
        },
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: `Failed to import file: ${(error as Error).message}`,
      });
      return;
    }

    // Bulk create/update movies
    const results = await movieService.bulkImportMovies(importedData);

    sendSuccess(
      res,
      {
        imported: results.created.length,
        updated: results.updated.length,
        errors: results.errors,
        total: importedData.length,
      },
      `Successfully imported ${results.created.length} movies, updated ${results.updated.length} movies`
    );
  }
);

/**
 * Sync films from Vista API
 * POST /api/movies/vista-sync
 */
export const syncFilmsFromVista = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const { cinemaId, filmId } = req.query;

    let result;
    if (filmId && typeof filmId === 'string') {
      // Sync single film
      result = await vistaSyncService.syncFilmByIdFromVista(filmId);
      sendSuccess(
        res,
        { movie: result.movie, action: result.action },
        `Film ${result.action} successfully from Vista API`
      );
    } else {
      // Sync all films
      const cinemaIdParam = typeof cinemaId === 'string' ? cinemaId : undefined;
      result = await vistaSyncService.syncAllFilmsFromVista(cinemaIdParam);
      sendSuccess(
        res,
        result,
        `Synced ${result.total} films: ${result.created} created, ${result.updated} updated`
      );
    }
  }
);

