/**
 * Showtimes Listing Service
 * 
 * Business logic for public showtime listing operations.
 * Optimized for website showtime listings with filters.
 */

import { transaction } from '../../../helpers/database.helper';
import { getPaginationParams } from '../../../helpers/api.helper';

/**
 * Get showtimes listing with filters
 * 
 * @param page - Page number
 * @param limit - Items per page
 * @param filters - Optional filters (movieId, cinemaId, date, format, language)
 * @returns Promise with showtimes and pagination info
 */
export const getShowtimesListing = async (
  page?: string | number,
  limit?: string | number,
  filters?: {
    movieId?: string;
    cinemaId?: string;
    date?: string; // ISO date string (YYYY-MM-DD)
    format?: string;
    language?: string;
  }
) => {
  return await transaction(async (tx: any) => {
    const { page: pageNum, limit: limitNum, offset } = getPaginationParams(page, limit);

    const where: any = {};

    // Movie filter
    if (filters?.movieId) {
      where.fk_movie_id = filters.movieId;
    }

    // Cinema filter
    if (filters?.cinemaId) {
      where.fk_cinema_id = filters.cinemaId;
    }

    // Date filter
    if (filters?.date) {
      const date = new Date(filters.date);
      const startOfDay = new Date(date.setHours(0, 0, 0, 0));
      const endOfDay = new Date(date.setHours(23, 59, 59, 999));
      
      where.session_show_time = {
        gte: startOfDay,
        lte: endOfDay,
      };
    } else {
      // Default: show only future showtimes
      where.session_show_time = {
        gte: new Date(),
      };
    }

    // Format filter
    if (filters?.format) {
      where.session_format = filters.format;
    }

    // Language filter
    if (filters?.language) {
      where.session_language = filters.language;
    }

    // Only show showtimes with available seats and ticket sales allowed
    where.session_available_seats = {
      gt: 0,
    };
    where.session_allow_ticket_sales = true;

    // Count total
    const total = await tx.m_session.count({ where });

    // Fetch showtimes with relations
    const showtimes = await tx.m_session.findMany({
      where,
      include: {
        movie_relation: {
          include: {
            rating: true,
            genres: {
              include: {
                genre: true,
              },
            },
          },
        },
        cinema_relation: true,
      },
      orderBy: {
        session_show_time: 'asc',
      },
      skip: offset,
      take: limitNum,
    });

    // Format response
    const formattedShowtimes = showtimes.map((showtime: any) => ({
      session_id: showtime.session_id,
      movie: {
        movie_id: showtime.movie_relation.movie_id,
        movie_title: showtime.movie_relation.movie_title,
        movie_title_alt: showtime.movie_relation.movie_title_alt,
        movie_duration: showtime.movie_relation.movie_duration,
        movie_poster_url: showtime.movie_relation.movie_poster_url,
        movie_rating: showtime.movie_relation.rating ? {
          rating_code: showtime.movie_relation.rating.rating_code,
          rating_name: showtime.movie_relation.rating.rating_name,
        } : null,
        movie_genres: showtime.movie_relation?.genres?.map((mg: any) => ({
          genre_name: mg.genre.genre_name,
        })) || [],
      },
      cinema: {
        cinema_id: showtime.cinema_relation.cinema_id,
        cinema_name: showtime.cinema_relation.cinema_name,
        cinema_city: showtime.cinema_relation.cinema_city,
        cinema_address: showtime.cinema_relation.cinema_address,
      },
      session_show_time: showtime.session_show_time,
      session_available_seats: showtime.session_available_seats,
      session_price: showtime.session_price,
      session_format: showtime.session_format,
      session_language: showtime.session_language,
      session_screen_name: showtime.session_screen_name,
      session_screen_number: showtime.session_screen_number,
    }));

    return {
      showtimes: formattedShowtimes,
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
 * Get showtimes by movie ID
 * 
 * @param movieId - Movie ID
 * @param date - Optional date filter (ISO date string)
 * @returns Promise with showtimes for the movie
 */
export const getShowtimesByMovie = async (movieId: string, date?: string) => {
  return await transaction(async (tx: any) => {
    const where: any = {
      fk_movie_id: movieId,
      session_available_seats: { gt: 0 },
      session_allow_ticket_sales: true,
    };

    if (date) {
      const dateObj = new Date(date);
      const startOfDay = new Date(dateObj.setHours(0, 0, 0, 0));
      const endOfDay = new Date(dateObj.setHours(23, 59, 59, 999));
      
      where.session_show_time = {
        gte: startOfDay,
        lte: endOfDay,
      };
    } else {
      where.session_show_time = {
        gte: new Date(),
      };
    }

    const showtimes = await tx.m_session.findMany({
      where,
      include: {
        cinema_relation: true,
      },
      orderBy: {
        session_show_time: 'asc',
      },
    });

    return showtimes.map((showtime: any) => ({
      session_id: showtime.session_id,
      cinema: {
        cinema_id: showtime.cinema_relation.cinema_id,
        cinema_name: showtime.cinema_relation.cinema_name,
        cinema_city: showtime.cinema_relation.cinema_city,
        cinema_address: showtime.cinema_relation.cinema_address,
      },
      session_show_time: showtime.session_show_time,
      session_available_seats: showtime.session_available_seats,
      session_price: showtime.session_price,
      session_format: showtime.session_format,
      session_language: showtime.session_language,
      session_screen_name: showtime.session_screen_name,
      session_screen_number: showtime.session_screen_number,
    }));
  });
};

/**
 * Get showtimes by cinema ID
 * 
 * @param cinemaId - Cinema ID
 * @param date - Optional date filter (ISO date string)
 * @returns Promise with showtimes for the cinema
 */
export const getShowtimesByCinema = async (cinemaId: string, date?: string) => {
  return await transaction(async (tx: any) => {
    const where: any = {
      fk_cinema_id: cinemaId,
      session_available_seats: { gt: 0 },
      session_allow_ticket_sales: true,
    };

    if (date) {
      const dateObj = new Date(date);
      const startOfDay = new Date(dateObj.setHours(0, 0, 0, 0));
      const endOfDay = new Date(dateObj.setHours(23, 59, 59, 999));
      
      where.session_show_time = {
        gte: startOfDay,
        lte: endOfDay,
      };
    } else {
      where.session_show_time = {
        gte: new Date(),
      };
    }

    const showtimes = await tx.m_session.findMany({
      where,
      include: {
        movie_relation: {
          include: {
            rating: true,
            genres: {
              include: {
                genre: true,
              },
            },
          },
        },
      },
      orderBy: {
        session_show_time: 'asc',
      },
    });

    return showtimes.map((showtime: any) => ({
      session_id: showtime.session_id,
      movie: {
        movie_id: showtime.movie_relation.movie_id,
        movie_title: showtime.movie_relation.movie_title,
        movie_duration: showtime.movie_relation.movie_duration,
        movie_poster_url: showtime.movie_relation.movie_poster_url,
        movie_rating: showtime.movie_relation.rating ? {
          rating_code: showtime.movie_relation.rating.rating_code,
          rating_name: showtime.movie_relation.rating.rating_name,
        } : null,
      },
      session_show_time: showtime.session_show_time,
      session_available_seats: showtime.session_available_seats,
      session_price: showtime.session_price,
      session_format: showtime.session_format,
      session_language: showtime.session_language,
      session_screen_name: showtime.session_screen_name,
      session_screen_number: showtime.session_screen_number,
    }));
  });
};

