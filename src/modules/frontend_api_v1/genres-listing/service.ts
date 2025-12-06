/**
 * Genres Listing Service
 * 
 * Business logic for public genre listing operations.
 * Optimized for website genre listings.
 */

import { transaction } from '../../../helpers/database.helper';
import { getPaginationParams } from '../../../helpers/api.helper';

/**
 * Get genres listing with pagination
 * 
 * @param page - Page number
 * @param limit - Items per page
 * @param filters - Optional filters (search)
 * @returns Promise with genres and pagination info
 */
export const getGenresListing = async (
  page?: string | number,
  limit?: string | number,
  filters?: {
    search?: string;
  }
) => {
  return await transaction(async (tx: any) => {
    const { page: pageNum, limit: limitNum, offset } = getPaginationParams(page, limit);

    const where: any = {};

    // Search filter
    if (filters?.search) {
      where.OR = [
        { genre_name: { contains: filters.search, mode: 'insensitive' } },
        { genre_description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    // Count total
    const total = await tx.m_genre.count({ where });

    // Fetch genres
    const genres = await tx.m_genre.findMany({
      where,
      orderBy: {
        genre_name: 'asc',
      },
      skip: offset,
      take: limitNum,
    });

    // Format response
    const formattedGenres = genres.map((genre: any) => ({
      genre_id: genre.genre_id,
      genre_external_id: genre.genre_external_id,
      genre_name: genre.genre_name,
      genre_description: genre.genre_description,
    }));

    return {
      genres: formattedGenres,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  });
};

/**
 * Get genre by ID
 * 
 * @param genreId - Genre ID
 * @returns Promise with genre details
 */
export const getGenreDetails = async (genreId: string) => {
  return await transaction(async (tx: any) => {
    const genre = await tx.m_genre.findUnique({
      where: { genre_id: genreId },
      include: {
        movies: {
          include: {
            movie_relation: {
              select: {
                movie_id: true,
                movie_title: true,
                movie_poster_url: true,
              },
            },
          },
          take: 10, // Limit to recent movies
        },
      },
    });

    if (!genre) {
      return null;
    }

    return {
      genre_id: genre.genre_id,
      genre_external_id: genre.genre_external_id,
      genre_name: genre.genre_name,
      genre_description: genre.genre_description,
      movies: genre.movies.map((mg: any) => ({
        movie_id: mg.movie_relation.movie_id,
        movie_title: mg.movie_relation.movie_title,
        movie_poster_url: mg.movie_relation.movie_poster_url,
      })),
    };
  });
};

/**
 * Get genre by external ID
 * 
 * @param externalId - External ID from Vista API
 * @returns Promise with genre details
 */
export const getGenreByExternalId = async (externalId: string) => {
  return await transaction(async (tx: any) => {
    const genre = await tx.m_genre.findUnique({
      where: { genre_external_id: externalId },
    });

    if (!genre) {
      return null;
    }

    return {
      genre_id: genre.genre_id,
      genre_external_id: genre.genre_external_id,
      genre_name: genre.genre_name,
      genre_description: genre.genre_description,
    };
  });
};

