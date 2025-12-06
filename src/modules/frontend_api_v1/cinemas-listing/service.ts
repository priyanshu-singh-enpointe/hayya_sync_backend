/**
 * Cinemas Listing Service
 * 
 * Business logic for public cinema listing operations.
 * Optimized for website cinema listings.
 */

import { transaction } from '../../../helpers/database.helper';
import { getPaginationParams } from '../../../helpers/api.helper';

/**
 * Get cinemas listing with pagination
 * 
 * @param page - Page number
 * @param limit - Items per page
 * @param filters - Optional filters (search, city)
 * @returns Promise with cinemas and pagination info
 */
export const getCinemasListing = async (
  page?: string | number,
  limit?: string | number,
  filters?: {
    search?: string;
    city?: string;
  }
) => {
  return await transaction(async (tx: any) => {
    const { page: pageNum, limit: limitNum, offset } = getPaginationParams(page, limit);

    const where: any = {};

    // Search filter
    if (filters?.search) {
      where.OR = [
        { cinema_name: { contains: filters.search, mode: 'insensitive' } },
        { cinema_name_alt: { contains: filters.search, mode: 'insensitive' } },
        { cinema_address: { contains: filters.search, mode: 'insensitive' } },
        { cinema_city: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    // City filter
    if (filters?.city) {
      where.cinema_city = { contains: filters.city, mode: 'insensitive' };
    }

    // Count total
    const total = await tx.m_cinema.count({ where });

    // Fetch cinemas
    const cinemas = await tx.m_cinema.findMany({
      where,
      orderBy: {
        cinema_name: 'asc',
      },
      skip: offset,
      take: limitNum,
    });

    // Format response
    const formattedCinemas = cinemas.map((cinema: any) => ({
      cinema_id: cinema.cinema_id,
      cinema_name: cinema.cinema_name,
      cinema_name_alt: cinema.cinema_name_alt,
      cinema_address: cinema.cinema_address,
      cinema_address2: cinema.cinema_address2,
      cinema_city: cinema.cinema_city,
      cinema_capacity: cinema.cinema_capacity,
      cinema_facilities: cinema.facilities?.map((cf: any) => cf.facility?.facility_name).filter(Boolean) || [],
      cinema_phone_number: cinema.cinema_phone_number,
      cinema_email_address: cinema.cinema_email_address,
      cinema_latitude: cinema.cinema_latitude,
      cinema_longitude: cinema.cinema_longitude,
      cinema_parking_info: cinema.cinema_parking_info,
      cinema_public_transport: cinema.cinema_public_transport,
    }));

    return {
      cinemas: formattedCinemas,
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
 * Get cinema by ID
 * 
 * @param cinemaId - Cinema ID
 * @returns Promise with cinema details
 */
export const getCinemaDetails = async (cinemaId: string) => {
  return await transaction(async (tx: any) => {
    const cinema = await tx.m_cinema.findUnique({
      where: { cinema_id: cinemaId },
      include: {
        schedules: {
          include: {
            movie_relation: {
              select: {
                movie_id: true,
                movie_title: true,
                movie_poster_url: true,
              },
            },
          },
          orderBy: {
            session_show_time: 'asc',
          },
          take: 10, // Limit to upcoming showtimes
          where: {
            session_show_time: {
              gte: new Date(),
            },
          },
        },
      },
    });

    if (!cinema) {
      return null;
    }

    return {
      cinema_id: cinema.cinema_id,
      cinema_name: cinema.cinema_name,
      cinema_name_alt: cinema.cinema_name_alt,
      cinema_address: cinema.cinema_address,
      cinema_address2: cinema.cinema_address2,
      cinema_city: cinema.cinema_city,
      cinema_capacity: cinema.cinema_capacity,
      cinema_facilities: cinema.facilities?.map((cf: any) => cf.facility?.facility_name).filter(Boolean) || [],
      cinema_phone_number: cinema.cinema_phone_number,
      cinema_email_address: cinema.cinema_email_address,
      cinema_latitude: cinema.cinema_latitude,
      cinema_longitude: cinema.cinema_longitude,
      cinema_parking_info: cinema.cinema_parking_info,
      cinema_public_transport: cinema.cinema_public_transport,
      cinema_description: cinema.cinema_description,
      cinema_description_alt: cinema.cinema_description_alt,
      upcoming_showtimes: cinema.schedules.map((schedule: any) => ({
        session_id: schedule.session_id,
        movie: {
          movie_id: schedule.movie_relation.movie_id,
          movie_title: schedule.movie_relation.movie_title,
          movie_poster_url: schedule.movie_relation.movie_poster_url,
        },
        session_show_time: schedule.session_show_time,
        session_available_seats: schedule.session_available_seats,
        session_price: schedule.session_price,
        session_format: schedule.session_format,
      })),
    };
  });
};

/**
 * Get cinemas by city
 * 
 * @param city - City name
 * @returns Promise with cinemas in the city
 */
export const getCinemasByCity = async (city: string) => {
  return await transaction(async (tx: any) => {
    const cinemas = await tx.m_cinema.findMany({
      where: {
        cinema_city: { contains: city, mode: 'insensitive' },
      },
      orderBy: {
        cinema_name: 'asc',
      },
    });

    return cinemas.map((cinema: any) => ({
      cinema_id: cinema.cinema_id,
      cinema_name: cinema.cinema_name,
      cinema_name_alt: cinema.cinema_name_alt,
      cinema_address: cinema.cinema_address,
      cinema_city: cinema.cinema_city,
      cinema_latitude: cinema.cinema_latitude,
      cinema_longitude: cinema.cinema_longitude,
    }));
  });
};

