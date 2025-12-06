

import { Prisma } from '@prisma/client';
import prisma, { transaction } from '../../helpers/database.helper';
import { NotFoundError } from '../../middleware/error.middleware';
import { getPaginationParams } from '../../helpers/api.helper';

export const getAllCinemas = async (
  page?: string | number,
  limit?: string | number,
  filters?: {
    city?: string;
    search?: string;
  }
) => {
  const { page: pageNum, limit: limitNum, offset } = getPaginationParams(page, limit);

  const where: any = {};

  if (filters?.city) {
    where.cinema_city = { equals: filters.city };
  }

  if (filters?.search) {
    where.OR = [
      { cinema_name: { contains: filters.search } },
      { cinema_address: { contains: filters.search } },
    ];
  }

  const [cinemas, total] = await Promise.all([
    prisma.m_cinema.findMany({
      where,
      skip: offset,
      take: limitNum,
      orderBy: { cinema_name: 'asc' },
    }),
    prisma.m_cinema.count({ where }),
  ]);

  return {
    cinemas,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

export const getCinemaById = async (id: string) => {
  const cinema = await prisma.m_cinema.findUnique({
    where: { cinema_id: id },
    select: {
      cinema_id: true,
      cinema_name: true,
      cinema_name_alt: true,
      cinema_address: true,
      cinema_address2: true,
      cinema_city: true,
      cinema_capacity: true,
      cinema_external_id: true,
      facilities: {
        select: {
          facility: {
            select: {
              facility_id: true,
              facility_name: true,
              facility_description: true,
            },
          },
        },
      },
      cinema_national_id: true,
      cinema_phone_number: true,
      cinema_email_address: true,
      cinema_latitude: true,
      cinema_longitude: true,
      cinema_parking_info: true,
      cinema_public_transport: true,
      cinema_loyalty_code: true,
      cinema_description: true,
      cinema_description_alt: true,
      cinema_currency_code: true,
      cinema_time_zone_id: true,
      cinema_hopk: true,
      cinema_is_gift_store: true,
      cinema_has_concessions: true,
      cinema_allow_print_at_home_bookings: true,
      cinema_allow_online_voucher_validation: true,
      cinema_display_sofa_seats: true,
      cinema_tips_compulsory: true,
      cinema_tip_percentages: true,
      cinema_server_name: true,
      cinema_is_in_touch_enabled: true,
      cinema_is_get_help_enabled: true,
      cinema_primary_data_language: true,
      cinema_alternate_data_language1: true,
      cinema_alternate_data_language2: true,
      cinema_alternate_data_language3: true,
      cinema_synced_at: true,
      cinema_created_at: true,
      cinema_updated_at: true,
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
          movie_relation: {
            select: {
              movie_id: true,
              movie_title: true,
              movie_title_alt: true,
              movie_description: true,
              movie_short_synopsis: true,
              movie_synopsis_alt: true,
              movie_release_date: true,
              movie_duration: true,
              movie_poster_url: true,
              movie_trailer_url: true,
            },
          },
        },
        orderBy: { session_show_time: 'asc' },
      },
    },
  });

  if (!cinema) {
    throw new NotFoundError(`Cinema with ID ${id} not found`);
  }

  return cinema;
};

export const createCinema = async (data: {
  name: string;
  address: string;
  city: string;
  capacity: number;
  facilities: string[];
}) => {
  return await transaction(async (tx) => {
    const cinema = await tx.m_cinema.create({
      data: {
        cinema_name: data.name,
        cinema_address: data.address,
        cinema_city: data.city,
        cinema_capacity: data.capacity,
      },
    });

    // Link facilities via relation table
    if (data.facilities && data.facilities.length > 0) {
      for (const facilityName of data.facilities) {
        // Get or create facility
        let facility = await tx.m_facility.findUnique({
          where: { facility_name: facilityName },
        });
        if (!facility) {
          facility = await tx.m_facility.create({
            data: { facility_name: facilityName },
          });
        }
        // Create relation
        await tx.r_cinema_facility.create({
          data: {
            fk_cinema_id: cinema.cinema_id,
            fk_facility_id: facility.facility_id,
          },
        });
      }
    }

    return cinema;
  });
};

export const updateCinema = async (
  id: string,
  data: Partial<{
    name: string;
    address: string;
    city: string;
    capacity: number;
    facilities: string[];
  }>
) => {
  return await transaction(async (tx) => {
    const existing = await tx.m_cinema.findUnique({
      where: { cinema_id: id },
    });

    if (!existing) {
      throw new NotFoundError(`Cinema with ID ${id} not found`);
    }

    const updateData: any = {};
    
    if (data.name !== undefined) updateData.cinema_name = data.name;
    if (data.address !== undefined) updateData.cinema_address = data.address;
    if (data.city !== undefined) updateData.cinema_city = data.city;
    if (data.capacity !== undefined) updateData.cinema_capacity = data.capacity;

    const updated = await tx.m_cinema.update({
      where: { cinema_id: id },
      data: updateData,
    });

    // Update facilities if provided
    if (data.facilities !== undefined) {
      // Remove all existing facility relations
      await tx.r_cinema_facility.deleteMany({
        where: { fk_cinema_id: id },
      });

      // Add new facility relations
      if (data.facilities.length > 0) {
        for (const facilityName of data.facilities) {
          // Get or create facility
          let facility = await tx.m_facility.findUnique({
            where: { facility_name: facilityName },
          });
          if (!facility) {
            facility = await tx.m_facility.create({
              data: { facility_name: facilityName },
            });
          }
          // Create relation
          await tx.r_cinema_facility.create({
            data: {
              fk_cinema_id: id,
              fk_facility_id: facility.facility_id,
            },
          });
        }
      }
    }

    return updated;
  });
};

export const deleteCinema = async (id: string) => {
  return await transaction(async (tx) => {
    const existing = await tx.m_cinema.findUnique({
      where: { cinema_id: id },
      select: {
        cinema_id: true,
        schedules: {
          select: { session_id: true },
          take: 1,
        },
      },
    });

    if (!existing) {
      throw new NotFoundError(`Cinema with ID ${id} not found`);
    }

    await tx.m_cinema.delete({
      where: { cinema_id: id },
    });
  });
};

