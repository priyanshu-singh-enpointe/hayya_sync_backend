/**
 * Countries Listing Service
 * 
 * Business logic for public country listing operations.
 * Optimized for website country listings.
 */

import { transaction } from '../../../helpers/database.helper';
import { getPaginationParams } from '../../../helpers/api.helper';

/**
 * Get countries listing with pagination
 * 
 * @param page - Page number
 * @param limit - Items per page
 * @param filters - Optional filters (search, preferenceTypeId)
 * @returns Promise with countries and pagination info
 */
export const getCountriesListing = async (
  page?: string | number,
  limit?: string | number,
  filters?: {
    search?: string;
    preferenceTypeId?: string;
  }
) => {
  return await transaction(async (tx: any) => {
    const { page: pageNum, limit: limitNum, offset } = getPaginationParams(page, limit);

    const where: any = {};

    // Search filter
    if (filters?.search) {
      where.OR = [
        { country_name: { contains: filters.search, mode: 'insensitive' } },
        { country_name_alt: { contains: filters.search, mode: 'insensitive' } },
        { country_iso_code: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    // Preference type filter (typically "4" for countries)
    if (filters?.preferenceTypeId) {
      where.country_preference_type_id = filters.preferenceTypeId;
    } else {
      // Default: only show countries (preference type "4")
      where.country_preference_type_id = '4';
    }

    // Count total
    const total = await tx.m_country.count({ where });

    // Fetch countries
    const countries = await tx.m_country.findMany({
      where,
      orderBy: {
        country_name: 'asc',
      },
      skip: offset,
      take: limitNum,
    });

    // Format response
    const formattedCountries = countries.map((country: any) => ({
      country_id: country.country_id,
      country_external_id: country.country_external_id,
      country_name: country.country_name,
      country_name_alt: country.country_name_alt,
      country_iso_code: country.country_iso_code,
      country_iso_code3: country.country_iso_code3,
      country_iso_numeric: country.country_iso_numeric,
      country_country_code: country.country_country_code,
      country_language_code: country.country_language_code,
    }));

    return {
      countries: formattedCountries,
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
 * Get country by ID
 * 
 * @param countryId - Country ID
 * @returns Promise with country details
 */
export const getCountryDetails = async (countryId: string) => {
  return await transaction(async (tx: any) => {
    const country = await tx.m_country.findUnique({
      where: { country_id: countryId },
    });

    if (!country) {
      return null;
    }

    return {
      country_id: country.country_id,
      country_external_id: country.country_external_id,
      country_name: country.country_name,
      country_name_alt: country.country_name_alt,
      country_preference_type_id: country.country_preference_type_id,
      country_iso_code: country.country_iso_code,
      country_iso_code3: country.country_iso_code3,
      country_iso_numeric: country.country_iso_numeric,
      country_country_code: country.country_country_code,
      country_language_code: country.country_language_code,
    };
  });
};

/**
 * Get country by ISO code
 * 
 * @param isoCode - ISO 3166-1 alpha-2 code (e.g., "US", "GB")
 * @returns Promise with country details
 */
export const getCountryByISOCode = async (isoCode: string) => {
  return await transaction(async (tx: any) => {
    const country = await tx.m_country.findFirst({
      where: {
        country_iso_code: isoCode.toUpperCase(),
        country_preference_type_id: '4', // Only countries
      },
    });

    if (!country) {
      return null;
    }

    return {
      country_id: country.country_id,
      country_external_id: country.country_external_id,
      country_name: country.country_name,
      country_name_alt: country.country_name_alt,
      country_iso_code: country.country_iso_code,
      country_iso_code3: country.country_iso_code3,
      country_iso_numeric: country.country_iso_numeric,
      country_country_code: country.country_country_code,
      country_language_code: country.country_language_code,
    };
  });
};

