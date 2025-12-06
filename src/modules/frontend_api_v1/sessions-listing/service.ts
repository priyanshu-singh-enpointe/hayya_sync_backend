/**
 * Sessions Listing Service
 * 
 * Business logic for public session listing operations.
 * Optimized for website session listings.
 */

import { transaction } from '../../../helpers/database.helper';
import { getPaginationParams } from '../../../helpers/api.helper';

/**
 * Get sessions listing with pagination
 * 
 * @param page - Page number
 * @param limit - Items per page
 * @param filters - Optional filters (movieId, cinemaId, date, format, language)
 * @returns Promise with sessions and pagination info
 */
export const getSessionsListing = async (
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
      // Default: show only future sessions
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

    // Only show sessions with available seats and ticket sales allowed
    where.session_available_seats = {
      gt: 0,
    };
    where.session_allow_ticket_sales = true;

    // Count total
    const total = await tx.m_session.count({ where });

    // Fetch sessions with relations
    const sessions = await tx.m_session.findMany({
      where,
      include: {
        movie_relation: {
          select: {
            movie_id: true,
            movie_title: true,
            movie_title_alt: true,
            movie_duration: true,
            movie_poster_url: true,
          },
        },
        cinema_relation: {
          select: {
            cinema_id: true,
            cinema_name: true,
            cinema_city: true,
            cinema_address: true,
          },
        },
      },
      orderBy: {
        session_show_time: 'asc',
      },
      skip: offset,
      take: limitNum,
    });

    // Format response
    const formattedSessions = sessions.map((session: any) => ({
      session_id: session.session_id,
      movie: {
        movie_id: session.movie_relation.movie_id,
        movie_title: session.movie_relation.movie_title,
        movie_title_alt: session.movie_relation.movie_title_alt,
        movie_duration: session.movie_relation.movie_duration,
        movie_poster_url: session.movie_relation.movie_poster_url,
      },
      cinema: {
        cinema_id: session.cinema_relation.cinema_id,
        cinema_name: session.cinema_relation.cinema_name,
        cinema_city: session.cinema_relation.cinema_city,
        cinema_address: session.cinema_relation.cinema_address,
      },
      session_show_time: session.session_show_time,
      session_available_seats: session.session_available_seats,
      session_price: session.session_price,
      session_format: session.session_format,
      session_language: session.session_language,
      session_screen_name: session.session_screen_name,
      session_screen_number: session.session_screen_number,
    }));

    return {
      sessions: formattedSessions,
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
 * Get session by ID
 * 
 * @param sessionId - Session ID
 * @returns Promise with session details
 */
export const getSessionDetails = async (sessionId: string) => {
  return await transaction(async (tx: any) => {
    const session = await tx.m_session.findUnique({
      where: { session_id: sessionId },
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
    });

    if (!session) {
      return null;
    }

    return {
      session_id: session.session_id,
      movie: {
        movie_id: session.movie_relation.movie_id,
        movie_title: session.movie_relation.movie_title,
        movie_title_alt: session.movie_relation.movie_title_alt,
        movie_duration: session.movie_relation.movie_duration,
        movie_poster_url: session.movie_relation.movie_poster_url,
        movie_rating: session.movie_relation.rating ? {
          rating_code: session.movie_relation.rating.rating_code,
          rating_name: session.movie_relation.rating.rating_name,
        } : null,
        movie_genres: session.movie_relation.genres.map((mg: any) => ({
          genre_name: mg.genre.genre_name,
        })),
      },
      cinema: {
        cinema_id: session.cinema_relation.cinema_id,
        cinema_name: session.cinema_relation.cinema_name,
        cinema_city: session.cinema_relation.cinema_city,
        cinema_address: session.cinema_relation.cinema_address,
        cinema_phone_number: session.cinema_relation.cinema_phone_number,
        cinema_email_address: session.cinema_relation.cinema_email_address,
      },
      session_show_time: session.session_show_time,
      session_available_seats: session.session_available_seats,
      session_price: session.session_price,
      session_format: session.session_format,
      session_language: session.session_language,
      session_screen_name: session.session_screen_name,
      session_screen_number: session.session_screen_number,
      session_allow_ticket_sales: session.session_allow_ticket_sales,
    };
  });
};

