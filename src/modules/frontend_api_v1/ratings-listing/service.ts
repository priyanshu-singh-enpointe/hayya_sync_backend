/**
 * Ratings Listing Service
 * 
 * Business logic for public rating listing operations.
 * Optimized for website rating listings.
 */

import { transaction } from '../../../helpers/database.helper';
import { getPaginationParams } from '../../../helpers/api.helper';

/**
 * Get ratings listing with pagination
 * 
 * @param page - Page number
 * @param limit - Items per page
 * @param filters - Optional filters (search)
 * @returns Promise with ratings and pagination info
 */
export const getRatingsListing = async (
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
        { rating_code: { contains: filters.search, mode: 'insensitive' } },
        { rating_name: { contains: filters.search, mode: 'insensitive' } },
        { rating_description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    // Count total
    const total = await tx.m_rating.count({ where });

    // Fetch ratings
    const ratings = await tx.m_rating.findMany({
      where,
      orderBy: {
        rating_code: 'asc',
      },
      skip: offset,
      take: limitNum,
    });

    // Format response
    const formattedRatings = ratings.map((rating: any) => ({
      rating_id: rating.rating_id,
      rating_external_id: rating.rating_external_id,
      rating_code: rating.rating_code,
      rating_name: rating.rating_name,
      rating_description: rating.rating_description,
      rating_min_age: rating.rating_min_age,
    }));

    return {
      ratings: formattedRatings,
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
 * Get rating by ID
 * 
 * @param ratingId - Rating ID
 * @returns Promise with rating details
 */
export const getRatingDetails = async (ratingId: string) => {
  return await transaction(async (tx: any) => {
    const rating = await tx.m_rating.findUnique({
      where: { rating_id: ratingId },
      include: {
        movies: {
          select: {
            movie_id: true,
            movie_title: true,
            movie_poster_url: true,
          },
          take: 10, // Limit to recent movies
        },
      },
    });

    if (!rating) {
      return null;
    }

    return {
      rating_id: rating.rating_id,
      rating_external_id: rating.rating_external_id,
      rating_code: rating.rating_code,
      rating_name: rating.rating_name,
      rating_description: rating.rating_description,
      rating_min_age: rating.rating_min_age,
      movies: rating.movies,
    };
  });
};

/**
 * Get rating by code
 * 
 * @param code - Rating code (e.g., "PG", "PG13", "18+")
 * @returns Promise with rating details
 */
export const getRatingByCode = async (code: string) => {
  return await transaction(async (tx: any) => {
    const rating = await tx.m_rating.findUnique({
      where: { rating_code: code },
    });

    if (!rating) {
      return null;
    }

    return {
      rating_id: rating.rating_id,
      rating_external_id: rating.rating_external_id,
      rating_code: rating.rating_code,
      rating_name: rating.rating_name,
      rating_description: rating.rating_description,
      rating_min_age: rating.rating_min_age,
    };
  });
};

