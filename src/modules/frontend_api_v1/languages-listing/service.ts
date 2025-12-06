/**
 * Languages Listing Service
 * 
 * Business logic for public language listing operations.
 * Optimized for website language listings.
 */

import { transaction } from '../../../helpers/database.helper';
import { getPaginationParams } from '../../../helpers/api.helper';

/**
 * Get languages listing with pagination
 * 
 * @param page - Page number
 * @param limit - Items per page
 * @param filters - Optional filters (search)
 * @returns Promise with languages and pagination info
 */
export const getLanguagesListing = async (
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
        { language_file_name: { contains: filters.search, mode: 'insensitive' } },
        { language_ietf_tag: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    // Count total
    const total = await tx.m_language.count({ where });

    // Fetch languages
    const languages = await tx.m_language.findMany({
      where,
      orderBy: {
        language_file_name: 'asc',
      },
      skip: offset,
      take: limitNum,
    });

    // Format response
    const formattedLanguages = languages.map((language: any) => ({
      language_id: language.language_id,
      language_external_id: language.language_external_id,
      language_file_name: language.language_file_name,
      language_ietf_tag: language.language_ietf_tag,
    }));

    return {
      languages: formattedLanguages,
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
 * Get language by ID
 * 
 * @param languageId - Language ID
 * @returns Promise with language details
 */
export const getLanguageDetails = async (languageId: string) => {
  return await transaction(async (tx: any) => {
    const language = await tx.m_language.findUnique({
      where: { language_id: languageId },
      include: {
        movies_as_primary: {
          select: {
            movie_id: true,
            movie_title: true,
            movie_poster_url: true,
          },
          take: 10, // Limit to recent movies
        },
      },
    });

    if (!language) {
      return null;
    }

    return {
      language_id: language.language_id,
      language_external_id: language.language_external_id,
      language_file_name: language.language_file_name,
      language_ietf_tag: language.language_ietf_tag,
      movies: language.movies_as_primary,
    };
  });
};

/**
 * Get language by external ID
 * 
 * @param externalId - External ID from Vista API
 * @returns Promise with language details
 */
export const getLanguageByExternalId = async (externalId: string) => {
  return await transaction(async (tx: any) => {
    const language = await tx.m_language.findUnique({
      where: { language_external_id: externalId },
    });

    if (!language) {
      return null;
    }

    return {
      language_id: language.language_id,
      language_external_id: language.language_external_id,
      language_file_name: language.language_file_name,
      language_ietf_tag: language.language_ietf_tag,
    };
  });
};

