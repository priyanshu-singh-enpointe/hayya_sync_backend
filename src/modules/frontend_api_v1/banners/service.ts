/**
 * Banners Service
 * 
 * Business logic for website banner operations.
 * Handles fetching featured movies, coming soon movies, etc. for website banners.
 */

import { transaction } from '../../../helpers/database.helper';

/**
 * Get featured movies for banner (movies that are scheduled at cinemas)
 * 
 * @param limit - Number of movies to return (default: 10)
 * @returns Promise with featured movies
 */
export const getFeaturedMovies = async (limit: number = 10) => {
  return await transaction(async (tx: any) => {
    const movies = await tx.m_movie.findMany({
      where: {
        movie_is_scheduled_at_cinema: true,
        movie_is_coming_soon: false,
      },
      include: {
        rating: true,
        language: true,
        genres: {
          include: {
            genre: true,
          },
        },
      },
      orderBy: {
        movie_release_date: 'desc',
      },
      take: limit,
    });

    return movies.map((movie: any) => ({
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
      } : null,
      movie_genres: movie.genres.map((mg: any) => ({
        genre_id: mg.genre.genre_id,
        genre_name: mg.genre.genre_name,
      })),
      movie_language: movie.language ? {
        language_id: movie.language.language_id,
        language_file_name: movie.language.language_file_name,
        language_ietf_tag: movie.language.language_ietf_tag,
      } : null,
    }));
  });
};

/**
 * Get coming soon movies for banner
 * 
 * @param limit - Number of movies to return (default: 10)
 * @returns Promise with coming soon movies
 */
export const getComingSoonMovies = async (limit: number = 10) => {
  return await transaction(async (tx: any) => {
    const movies = await tx.m_movie.findMany({
      where: {
        movie_is_coming_soon: true,
      },
      include: {
        rating: true,
        language: true,
        genres: {
          include: {
            genre: true,
          },
        },
      },
      orderBy: {
        movie_release_date: 'asc',
      },
      take: limit,
    });

    return movies.map((movie: any) => ({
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
      } : null,
      movie_genres: movie.genres.map((mg: any) => ({
        genre_id: mg.genre.genre_id,
        genre_name: mg.genre.genre_name,
      })),
      movie_language: movie.language ? {
        language_id: movie.language.language_id,
        language_file_name: movie.language.language_file_name,
        language_ietf_tag: movie.language.language_ietf_tag,
      } : null,
    }));
  });
};

/**
 * Get banner data (featured + coming soon)
 * 
 * @param featuredLimit - Number of featured movies (default: 5)
 * @param comingSoonLimit - Number of coming soon movies (default: 5)
 * @returns Promise with banner data
 */
export const getBannerData = async (featuredLimit: number = 5, comingSoonLimit: number = 5) => {
  const [featured, comingSoon] = await Promise.all([
    getFeaturedMovies(featuredLimit),
    getComingSoonMovies(comingSoonLimit),
  ]);

  return {
    featured,
    coming_soon: comingSoon,
  };
};

