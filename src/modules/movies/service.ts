

import prisma, { transaction } from '../../helpers/database.helper';
import { NotFoundError, ConflictError } from '../../middleware/error.middleware';
import { getPaginationParams } from '../../helpers/api.helper';

export const getAllMovies = async (
  page?: string | number,
  limit?: string | number,
  filters?: {
    genre?: string;
    search?: string;
    minRating?: number;
  }
) => {
  const { page: pageNum, limit: limitNum, offset } = getPaginationParams(page, limit);

  const where: any = {};

  if (filters?.search) {
    where.OR = [
      { movie_title: { contains: filters.search } },
      { movie_description: { contains: filters.search } },
    ];
  }

  if (filters?.minRating) {
    where.movie_rating_numeric = { gte: filters.minRating };
  }

  // Fetch movies with standard Prisma query
  // Note: Genre filtering is handled via junction table (r_movie_genre)
  let [movies, total] = await Promise.all([
    prisma.m_movie.findMany({
      where,
      skip: offset,
      take: filters?.genre ? limitNum * 3 : limitNum, // Fetch more if genre filter is active
      orderBy: { movie_release_date: 'desc' },
      select: {
        movie_id: true,
        movie_title: true,
        movie_title_alt: true,
        movie_description: true,
        movie_short_synopsis: true,
        movie_synopsis_alt: true,
        movie_release_date: true,
        movie_duration: true,
        fk_rating_id: true,
        movie_rating_description: true,
        movie_rating_numeric: true,
        fk_language_id: true,
        movie_poster_url: true,
        movie_trailer_url: true,
        movie_website_url: true,
        movie_film_name_url: true,
        movie_external_id: true,
        movie_short_code: true,
        movie_ho_film_code: true,
        movie_corporate_film_id: true,
        movie_edi_code: true,
        movie_twitter_tag: true,
        movie_distributor_name: true,
        movie_government_code: true,
        movie_film_web_id: true,
        movie_movie_xchange_code: true,
        movie_is_coming_soon: true,
        movie_is_scheduled_at_cinema: true,
        movie_customer_rating_count: true,
        movie_customer_rating_average_score: true,
        movie_customer_trailer_rating_count: true,
        movie_customer_trailer_rating_liked_count: true,
        movie_synced_at: true,
        movie_created_at: true,
        movie_updated_at: true,
        genres: {
          select: {
            genre: {
              select: {
                genre_id: true,
                genre_external_id: true,
                genre_name: true,
                genre_description: true,
              },
            },
          },
        },
      },
    }),
    prisma.m_movie.count({ where }),
  ]);

  // Filter by genre if specified (using junction table)
  if (filters?.genre) {
    const genreFilter = filters.genre;
    const filtered = movies.filter((movie) => {
      return movie.genres?.some((mg: any) => 
        mg.genre?.genre_external_id === genreFilter || 
        mg.genre?.genre_name?.toLowerCase().includes(genreFilter.toLowerCase())
      );
    });
    
    total = filtered.length;
    movies = filtered.slice(offset, offset + limitNum);
  }

  return {
    movies,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

export const getMovieById = async (id: string) => {
  const movie = await prisma.m_movie.findUnique({
    where: { movie_id: id },
    select: {
      movie_id: true,
      movie_title: true,
      movie_title_alt: true,
      movie_description: true,
      movie_short_synopsis: true,
      movie_synopsis_alt: true,
      movie_release_date: true,
      movie_duration: true,
      fk_rating_id: true,
      movie_rating_description: true,
      movie_rating_numeric: true,
      fk_language_id: true,
      movie_poster_url: true,
      movie_trailer_url: true,
      movie_website_url: true,
      movie_film_name_url: true,
      movie_external_id: true,
      movie_short_code: true,
      movie_ho_film_code: true,
      movie_corporate_film_id: true,
      movie_edi_code: true,
      movie_twitter_tag: true,
      movie_distributor_name: true,
      movie_government_code: true,
      movie_film_web_id: true,
      movie_movie_xchange_code: true,
      movie_is_coming_soon: true,
      movie_is_scheduled_at_cinema: true,
      movie_customer_rating_count: true,
      movie_customer_rating_average_score: true,
      movie_customer_trailer_rating_count: true,
      movie_customer_trailer_rating_liked_count: true,
      movie_synced_at: true,
      movie_created_at: true,
      movie_updated_at: true,
      schedules: {
        select: {
          session_id: true,
          fk_movie_id: true,
          fk_cinema_id: true,
          session_external_id: true,
          session_vista_session_id: true,
          session_show_time: true,
          session_available_seats: true,
          session_price: true,
          session_language: true,
          session_format: true,
          session_format_hopk: true,
          session_screen_name: true,
          session_screen_name_alt: true,
          session_screen_number: true,
          session_area_category_codes: true,
          session_price_group_code: true,
          session_is_allocated_seating: true,
          session_allow_child_admits: true,
          session_allow_complimentary_tickets: true,
          session_allow_ticket_sales: true,
          session_event_id: true,
          session_global_event_id: true,
          session_cinema_operator_code: true,
          session_sales_channels: true,
          session_attributes_names: true,
          session_concept_attributes_names: true,
          session_has_dynamically_priced_tickets_available: true,
          session_play_through_id: true,
          session_business_date: true,
          session_display_priority: true,
          session_group_sessions_by_attribute: true,
          session_soldout_status: true,
          session_type_code: true,
          session_in_seat_delivery_fee: true,
          session_synced_at: true,
          session_created_at: true,
          session_updated_at: true,
          cinema_relation: {
            select: {
              cinema_id: true,
              cinema_name: true,
              cinema_name_alt: true,
              cinema_address: true,
              cinema_city: true,
              cinema_capacity: true,
            },
          },
        },
        orderBy: { session_show_time: 'asc' },
      },
    },
  });

  if (!movie) {
    throw new NotFoundError(`Movie with ID ${id} not found`);
  }

  return movie;
};

export const getMovieByExternalId = async (externalId: string, dataSource?: 'VISTA' | 'BRIDZE' | 'SHOW_BIZZ') => {
  return await prisma.m_movie.findFirst({
    where: {
      movie_external_id: externalId,
      ...(dataSource ? { movie_data_source: dataSource } : {}),
    },
  });
};

export const createMovie = async (data: {
  title: string;
  description?: string;
  releaseDate: Date | string;
  duration: number;
  genre: string[];
  rating?: number;
  posterUrl?: string;
  trailerUrl?: string;
  externalId?: string;
}) => {
  return await transaction(async (tx) => {
    // Check for duplicate externalId if provided (with data_source if provided)
    if (data.externalId) {
      const existing = await tx.m_movie.findFirst({
        where: {
          movie_external_id: data.externalId,
          // Note: If data_source is not provided, this will check across all sources
          // You may want to add data_source to the createMovie function parameters
        },
      });
      if (existing) {
        throw new ConflictError(`Movie with external ID ${data.externalId} already exists`);
      }
    }

    return await tx.m_movie.create({
      data: {
        movie_title: data.title,
        movie_description: data.description || null,
        movie_release_date: typeof data.releaseDate === 'string' 
          ? new Date(data.releaseDate) 
          : data.releaseDate,
        movie_duration: data.duration,
        movie_poster_url: data.posterUrl || null,
        movie_trailer_url: data.trailerUrl || null,
        movie_external_id: data.externalId || null,
        // Note: Genre is now handled via r_movie_genre junction table, not as JSON
      },
    });
  });
};

export const updateMovie = async (
  id: string,
  data: Partial<{
    title: string;
    description: string;
    releaseDate: Date | string;
    duration: number;
    genre: string[];
    rating: number;
    posterUrl: string;
    trailerUrl: string;
    externalId: string;
  }>
) => {
  return await transaction(async (tx) => {
    // Check if movie exists
    const existing = await tx.m_movie.findUnique({
      where: { movie_id: id },
    });

    if (!existing) {
      throw new NotFoundError(`Movie with ID ${id} not found`);
    }

    // Check for duplicate externalId if being updated (with data_source)
    if (data.externalId && data.externalId !== existing.movie_external_id) {
      const duplicate = await tx.m_movie.findFirst({
        where: {
          movie_external_id: data.externalId,
          movie_data_source: existing.movie_data_source, // Keep same data source
        },
      });
      if (duplicate) {
        throw new ConflictError(`Movie with external ID ${data.externalId} already exists`);
      }
    }

    const updateData: any = {};
    
    if (data.title !== undefined) updateData.movie_title = data.title;
    if (data.description !== undefined) updateData.movie_description = data.description;
    if (data.releaseDate) {
      updateData.movie_release_date = typeof data.releaseDate === 'string'
        ? new Date(data.releaseDate)
        : data.releaseDate;
    }
    if (data.duration !== undefined) updateData.movie_duration = data.duration;
    if (data.posterUrl !== undefined) updateData.movie_poster_url = data.posterUrl;
    if (data.trailerUrl !== undefined) updateData.movie_trailer_url = data.trailerUrl;
    if (data.externalId !== undefined) updateData.movie_external_id = data.externalId;
    // Note: Genre is now handled via r_movie_genre junction table, not as JSON

    return await tx.m_movie.update({
      where: { movie_id: id },
      data: updateData,
    });
  });
};

export const deleteMovie = async (id: string) => {
  return await transaction(async (tx) => {
    // Check if movie exists
    const existing = await tx.m_movie.findUnique({
      where: { movie_id: id },
      select: {
        movie_id: true,
        schedules: {
          select: { session_id: true },
          take: 1,
        },
      },
    });

    if (!existing) {
      throw new NotFoundError(`Movie with ID ${id} not found`);
    }

    // Delete movie (schedules will be cascade deleted)
    await tx.m_movie.delete({
      where: { movie_id: id },
    });
  });
};

export const syncMovie = async (externalData: {
  externalId: string;
  title: string;
  description?: string;
  releaseDate: Date | string;
  duration: number;
  genre: string[];
  rating?: number;
  posterUrl?: string;
  trailerUrl?: string;
}) => {
  return await transaction(async (tx) => {
    // Check if movie already exists (by external_id, may need data_source if provided)
    const existing = await tx.m_movie.findFirst({
      where: { movie_external_id: externalData.externalId },
    });

    const movieData = {
      movie_title: externalData.title,
      movie_description: externalData.description || null,
      movie_release_date: typeof externalData.releaseDate === 'string' 
        ? new Date(externalData.releaseDate) 
        : externalData.releaseDate,
      movie_duration: externalData.duration,
      movie_poster_url: externalData.posterUrl || null,
      movie_trailer_url: externalData.trailerUrl || null,
      movie_external_id: externalData.externalId,
      movie_synced_at: new Date(),
      // Note: Genre is now handled via r_movie_genre junction table, not as JSON
    };

    if (existing) {
      // Update existing movie
      return await tx.m_movie.update({
        where: { movie_id: existing.movie_id },
        data: movieData,
      });
    }

    // Create new movie
    return await tx.m_movie.create({
      data: movieData,
    });
  });
};

export const bulkImportMovies = async (moviesData: any[]) => {
  return await transaction(async (tx) => {
    const created: any[] = [];
    const updated: any[] = [];
    const errors: Array<{ row: number; error: string }> = [];

    for (let i = 0; i < moviesData.length; i++) {
      const movieData = moviesData[i];
      try {
        // Validate required fields
        if (!movieData.title || !movieData.releaseDate || !movieData.duration) {
          errors.push({
            row: i + 1,
            error: 'Missing required fields: title, releaseDate, or duration',
          });
          continue;
        }

        // Prepare movie data
        const data = {
          movie_title: movieData.title,
          movie_description: movieData.description || null,
          movie_release_date: movieData.releaseDate instanceof Date
            ? movieData.releaseDate
            : new Date(movieData.releaseDate),
          movie_duration: Number(movieData.duration),
          movie_poster_url: movieData.posterUrl || null,
          movie_trailer_url: movieData.trailerUrl || null,
          movie_external_id: movieData.externalId || null,
          movie_synced_at: new Date(),
          // Note: Genre is now handled via r_movie_genre junction table, not as JSON
          // Note: Rating is now handled via fk_rating_id relation, not as a number field
        };

        // Check if movie exists (by externalId or title + releaseDate)
        let existing = null;
        if (data.movie_external_id) {
          existing = await tx.m_movie.findFirst({
            where: { movie_external_id: data.movie_external_id },
          });
        }

        if (!existing) {
          existing = await tx.m_movie.findFirst({
            where: {
              movie_title: data.movie_title,
              movie_release_date: data.movie_release_date,
            },
          });
        }

        if (existing) {
          // Update existing movie
          const updatedMovie = await tx.m_movie.update({
            where: { movie_id: existing.movie_id },
            data,
          });
          updated.push(updatedMovie);
        } else {
          // Create new movie
          const newMovie = await tx.m_movie.create({ data });
          created.push(newMovie);
        }
      } catch (error) {
        errors.push({
          row: i + 1,
          error: (error as Error).message,
        });
      }
    }

    return { created, updated, errors };
  });
};

