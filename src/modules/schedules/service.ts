

import prisma, { transaction } from '../../helpers/database.helper';
import { NotFoundError, BadRequestError } from '../../middleware/error.middleware';
import { getPaginationParams } from '../../helpers/api.helper';

export const getAllSchedules = async (
  page?: string | number,
  limit?: string | number,
  filters?: {
    movieId?: string;
    cinemaId?: string;
    date?: string;
    fromDate?: string;
    toDate?: string;
  }
) => {
  const { page: pageNum, limit: limitNum, offset } = getPaginationParams(page, limit);

  const where: any = {};

  if (filters?.movieId) {
    where.fk_movie_id = filters.movieId;
  }

  if (filters?.cinemaId) {
    where.fk_cinema_id = filters.cinemaId;
  }

  if (filters?.date) {
    const date = new Date(filters.date);
    const startOfDay = new Date(date.setHours(0, 0, 0, 0));
    const endOfDay = new Date(date.setHours(23, 59, 59, 999));
    where.session_show_time = {
      gte: startOfDay,
      lte: endOfDay,
    };
  }

  if (filters?.fromDate || filters?.toDate) {
    where.session_show_time = {};
    if (filters.fromDate) {
      where.session_show_time.gte = new Date(filters.fromDate);
    }
    if (filters.toDate) {
      where.session_show_time.lte = new Date(filters.toDate);
    }
  }

  const [schedules, total] = await Promise.all([
    prisma.m_session.findMany({
      where,
      skip: offset,
      take: limitNum,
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
        movie_relation: {
          select: {
            movie_id: true,
            movie_title: true,
            movie_duration: true,
            movie_poster_url: true,
          },
        },
        cinema_relation: {
          select: {
            cinema_id: true,
            cinema_name: true,
            cinema_city: true,
            cinema_capacity: true,
          },
        },
      },
      orderBy: { session_show_time: 'asc' },
    }),
    prisma.m_session.count({ where }),
  ]);

  return {
    schedules,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

export const getScheduleById = async (id: string) => {
  const schedule = await prisma.m_session.findUnique({
    where: { session_id: id },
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
      movie_relation: {
        select: {
          movie_id: true,
          movie_title: true,
          movie_duration: true,
          movie_poster_url: true,
        },
      },
      cinema_relation: {
        select: {
          cinema_id: true,
          cinema_name: true,
          cinema_city: true,
          cinema_capacity: true,
        },
      },
    },
  });

  if (!schedule) {
    throw new NotFoundError(`Schedule with ID ${id} not found`);
  }

  return schedule;
};

export const createSchedule = async (data: {
  movieId: string;
  cinemaId: string;
  showTime: Date | string;
  availableSeats: number;
  price: number;
  language?: string;
  format?: string;
}) => {
  return await transaction(async (tx) => {
    // Validate that movie and cinema exist (within transaction)
    const [movie, cinema] = await Promise.all([
      tx.m_movie.findUnique({ where: { movie_id: data.movieId } }),
      tx.m_cinema.findUnique({ where: { cinema_id: data.cinemaId } }),
    ]);

    if (!movie) {
      throw new BadRequestError(`Movie with ID ${data.movieId} not found`);
    }

    if (!cinema) {
      throw new BadRequestError(`Cinema with ID ${data.cinemaId} not found`);
    }

    // Validate available seats don't exceed cinema capacity
    if (data.availableSeats > cinema.cinema_capacity) {
      throw new BadRequestError(
        `Available seats (${data.availableSeats}) cannot exceed cinema capacity (${cinema.cinema_capacity})`
      );
    }

    return await tx.m_session.create({
      data: {
        fk_movie_id: data.movieId,
        fk_cinema_id: data.cinemaId,
        session_show_time: typeof data.showTime === 'string' ? new Date(data.showTime) : data.showTime,
        session_available_seats: data.availableSeats,
        session_price: data.price,
        session_language: data.language || null,
        session_format: data.format || null,
      },
    });
  });
};

export const updateSchedule = async (
  id: string,
  data: Partial<{
    movieId: string;
    cinemaId: string;
    showTime: Date | string;
    availableSeats: number;
    price: number;
    language: string;
    format: string;
  }>
) => {
  return await transaction(async (tx) => {
    // Get existing schedule
    const schedule = await tx.m_session.findUnique({
      where: { session_id: id },
      select: {
        session_id: true,
        fk_cinema_id: true,
        session_available_seats: true,
        cinema_relation: {
          select: {
            cinema_id: true,
            cinema_capacity: true,
          },
        },
      },
    });

    if (!schedule) {
      throw new NotFoundError(`Schedule with ID ${id} not found`);
    }

    // If cinemaId or availableSeats are being updated, validate capacity
    if (data.cinemaId || data.availableSeats !== undefined) {
      const cinemaId = data.cinemaId || schedule.fk_cinema_id;
      const availableSeats = data.availableSeats ?? schedule.session_available_seats;

      const cinema = await tx.m_cinema.findUnique({
        where: { cinema_id: cinemaId },
      });

      if (!cinema) {
        throw new BadRequestError(`Cinema with ID ${cinemaId} not found`);
      }

      if (availableSeats > cinema.cinema_capacity) {
        throw new BadRequestError(
          `Available seats (${availableSeats}) cannot exceed cinema capacity (${cinema.cinema_capacity})`
        );
      }
    }

    // Validate movie exists if movieId is being updated
    if (data.movieId) {
      const movie = await tx.m_movie.findUnique({
        where: { movie_id: data.movieId },
      });
      if (!movie) {
        throw new BadRequestError(`Movie with ID ${data.movieId} not found`);
      }
    }

    const updateData: any = {};
    
    if (data.movieId !== undefined) updateData.fk_movie_id = data.movieId;
    if (data.cinemaId !== undefined) updateData.fk_cinema_id = data.cinemaId;
    if (data.showTime) {
      updateData.session_show_time = typeof data.showTime === 'string'
        ? new Date(data.showTime)
        : data.showTime;
    }
    if (data.availableSeats !== undefined) updateData.session_available_seats = data.availableSeats;
    if (data.price !== undefined) updateData.session_price = data.price;
    if (data.language !== undefined) updateData.session_language = data.language;
    if (data.format !== undefined) updateData.session_format = data.format;

    return await tx.m_session.update({
      where: { session_id: id },
      data: updateData,
    });
  });
};

export const deleteSchedule = async (id: string) => {
  return await transaction(async (tx) => {
    // Check if schedule exists
    const existing = await tx.m_session.findUnique({
      where: { session_id: id },
      select: {
        session_id: true,
      },
    });

    if (!existing) {
      throw new NotFoundError(`Schedule with ID ${id} not found`);
    }

    await tx.m_session.delete({
      where: { session_id: id },
    });
  });
};

