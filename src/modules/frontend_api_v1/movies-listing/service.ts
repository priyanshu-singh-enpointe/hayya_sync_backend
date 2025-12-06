/**
 * Movies Listing Service
 * 
 * Business logic for public movie listing operations.
 * Optimized for website movie listings with filters and pagination.
 */

import { transaction } from '../../../helpers/database.helper';
import { getPaginationParams } from '../../../helpers/api.helper';

/**
 * Get movies listing with filters and pagination
 * 
 * @param page - Page number
 * @param limit - Items per page
 * @param filters - Optional filters (genre, search, rating, language, country, comingSoon)
 * @returns Promise with movies and pagination info
 */
export const getMoviesListing = async (
  page?: string | number,
  limit?: string | number,
  filters?: {
    genre?: string;
    search?: string;
    rating?: string;
    language?: string;
    country?: string;
    comingSoon?: boolean;
  }
) => {
  return await transaction(async (tx: any) => {
    const { page: pageNum, limit: limitNum, offset } = getPaginationParams(page, limit);

    const where: any = {};

    // Search filter
    if (filters?.search) {
      where.OR = [
        { movie_title: { contains: filters.search, mode: 'insensitive' } },
        { movie_title_alt: { contains: filters.search, mode: 'insensitive' } },
        { movie_description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    // Genre filter
    if (filters?.genre) {
      where.genres = {
        some: {
          genre: {
            genre_external_id: filters.genre,
          },
        },
      };
    }

    // Rating filter
    if (filters?.rating) {
      where.rating = {
        rating_code: filters.rating,
      };
    }

    // Language filter
    if (filters?.language) {
      where.OR = [
        { language: { language_external_id: filters.language } },
        { languages: { some: { language: { language_external_id: filters.language } } } },
      ];
    }

    // Coming soon filter
    if (filters?.comingSoon !== undefined) {
      where.movie_is_coming_soon = filters.comingSoon;
    }

    // Count total
    const total = await tx.m_movie.count({ where });

    // Fetch movies with relations
    const movies = await tx.m_movie.findMany({
      where,
      include: {
        rating: true,
        language: true,
        genres: {
          include: {
            genre: true,
          },
        },
        languages: {
          include: {
            language: true,
          },
        },
        countries: {
          include: {
            country: true,
          },
        },
      },
      orderBy: {
        movie_release_date: 'desc',
      },
      skip: offset,
      take: limitNum,
    });

    // Format response
    const formattedMovies = movies.map((movie: any) => ({
      movie_id: movie.movie_id,
      movie_title: movie.movie_title,
      movie_title_alt: movie.movie_title_alt,
      movie_description: movie.movie_description,
      movie_short_synopsis: movie.movie_short_synopsis,
      movie_release_date: movie.movie_release_date,
      movie_duration: movie.movie_duration,
      movie_poster_url: movie.movie_poster_url,
      movie_trailer_url: movie.movie_trailer_url,
      movie_rating: movie.rating ? {
        rating_code: movie.rating.rating_code,
        rating_name: movie.rating.rating_name,
        rating_description: movie.rating.rating_description,
      } : null,
      movie_genres: movie.genres.map((mg: any) => ({
        genre_id: mg.genre.genre_id,
        genre_external_id: mg.genre.genre_external_id,
        genre_name: mg.genre.genre_name,
      })),
      movie_language: movie.language ? {
        language_id: movie.language.language_id,
        language_file_name: movie.language.language_file_name,
        language_ietf_tag: movie.language.language_ietf_tag,
      } : null,
      movie_languages: movie.languages.map((ml: any) => ({
        language_id: ml.language.language_id,
        language_file_name: ml.language.language_file_name,
        language_ietf_tag: ml.language.language_ietf_tag,
      })),
      movie_countries: movie.countries.map((mc: any) => ({
        country_id: mc.country.country_id,
        country_name: mc.country.country_name,
        country_iso_code: mc.country.country_iso_code,
      })),
      movie_is_coming_soon: movie.movie_is_coming_soon,
      movie_is_scheduled_at_cinema: movie.movie_is_scheduled_at_cinema,
    }));

    return {
      movies: formattedMovies,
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
 * Get movie by ID with full details
 * 
 * @param movieId - Movie ID
 * @returns Promise with movie details
 */
export const getMovieDetails = async (movieId: string) => {
  return await transaction(async (tx: any) => {
    const movie = await tx.m_movie.findUnique({
      where: { movie_id: movieId },
      include: {
        rating: true,
        language: true,
        genres: {
          include: {
            genre: true,
          },
        },
        languages: {
          include: {
            language: true,
          },
        },
        countries: {
          include: {
            country: true,
          },
        },
        schedules: {
          include: {
            cinema_relation: true,
          },
          orderBy: {
            session_show_time: 'asc',
          },
          take: 10, // Limit to recent showtimes
        },
      },
    });

    if (!movie) {
      return null;
    }

    return {
      movie_id: movie.movie_id,
      movie_title: movie.movie_title,
      movie_title_alt: movie.movie_title_alt,
      movie_description: movie.movie_description,
      movie_short_synopsis: movie.movie_short_synopsis,
      movie_synopsis_alt: movie.movie_synopsis_alt,
      movie_release_date: movie.movie_release_date,
      movie_duration: movie.movie_duration,
      movie_poster_url: movie.movie_poster_url,
      movie_trailer_url: movie.movie_trailer_url,
      movie_website_url: movie.movie_website_url,
      movie_rating: movie.rating ? {
        rating_code: movie.rating.rating_code,
        rating_name: movie.rating.rating_name,
        rating_description: movie.rating.rating_description,
      } : null,
      movie_genres: movie.genres.map((mg: any) => ({
        genre_id: mg.genre.genre_id,
        genre_external_id: mg.genre.genre_external_id,
        genre_name: mg.genre.genre_name,
        genre_description: mg.genre.genre_description,
      })),
      movie_language: movie.language ? {
        language_id: movie.language.language_id,
        language_file_name: movie.language.language_file_name,
        language_ietf_tag: movie.language.language_ietf_tag,
      } : null,
      movie_languages: movie.languages.map((ml: any) => ({
        language_id: ml.language.language_id,
        language_file_name: ml.language.language_file_name,
        language_ietf_tag: ml.language.language_ietf_tag,
      })),
      movie_countries: movie.countries.map((mc: any) => ({
        country_id: mc.country.country_id,
        country_name: mc.country.country_name,
        country_iso_code: mc.country.country_iso_code,
      })),
      movie_is_coming_soon: movie.movie_is_coming_soon,
      movie_is_scheduled_at_cinema: movie.movie_is_scheduled_at_cinema,
      showtimes: movie.schedules.map((schedule: any) => ({
        session_id: schedule.session_id,
        cinema: {
          cinema_id: schedule.cinema_relation.cinema_id,
          cinema_name: schedule.cinema_relation.cinema_name,
          cinema_city: schedule.cinema_relation.cinema_city,
        },
        session_show_time: schedule.session_show_time,
        session_available_seats: schedule.session_available_seats,
        session_price: schedule.session_price,
        session_format: schedule.session_format,
      })),
    };
  });
};

