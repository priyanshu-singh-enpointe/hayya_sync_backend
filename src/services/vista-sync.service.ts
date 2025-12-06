

import { Prisma } from '@prisma/client';
import { AxiosError } from 'axios';
import { transaction } from '../helpers/database.helper';
import { vistaApiClient } from '../helpers/vista-api.helper';
import {
  VistaFilm,
  VistaCinema,
  VistaSession,
  VistaFilmGenre,
  VistaLanguage,
  VistaPreference,
  VistaClient,
  VistaClub,
  VistaScheduledFilm,
} from '../types';
import { exportVistaApiResponse } from '../helpers/json-export.helper';
import {
  logVistaFilm,
  logVistaCinema,
  logVistaSession,
  logVistaFilmGenre,
  logVistaLanguage,
  logVistaCountry,
  logVistaClient,
  logVistaClub,
} from '../helpers/vista-log.helper';
import logger from '../utils/logger';

// ============================================================================
// COMMON HELPERS
// ============================================================================

/**
 * Safely extract error information from Axios errors (avoids circular reference issues)
 */
const getSafeErrorInfo = (error: unknown): { message: string; details?: any } => {
  if (error instanceof Error) {
    if ('isAxiosError' in error && (error as AxiosError).isAxiosError) {
      const axiosError = error as AxiosError;
      return {
        message: axiosError.message || 'Axios request failed',
        details: {
          status: axiosError.response?.status,
          statusText: axiosError.response?.statusText,
          url: axiosError.config?.url,
          method: axiosError.config?.method,
          data: axiosError.response?.data,
        },
      };
    }
    return { message: error.message };
  }
  return { message: String(error) };
};


// ============================================================================
// MOVIES
// ============================================================================


/**
 * Helper to get or create rating
 */
const getOrCreateRating = async (tx: any, ratingCode: string, ratingDescription?: string | null) => {
  if (!ratingCode) return null;

  // Normalize rating code (remove spaces, convert to uppercase)
  const normalizedCode = ratingCode.trim().toUpperCase().replace(/\s+/g, '');

  // Try to find existing rating
  let rating = await tx.m_rating.findUnique({
    where: { rating_code: normalizedCode },
  });

  if (!rating) {
    // Create new rating
    rating = await tx.m_rating.create({
      data: {
        rating_code: normalizedCode,
        rating_name: ratingDescription || normalizedCode, // Use description or code as name
        rating_description: ratingDescription || null,
        rating_synced_at: new Date(),
      },
    });
    logger.debug(`Created rating: ${normalizedCode}`);
  }

  return rating.rating_id;
};

/**
 * Helper to get or create genre by external ID
 */
const getOrCreateGenre = async (tx: any, genreExternalId: string) => {
  if (!genreExternalId) return null;

  // Try to find existing genre
  let genre = await tx.m_genre.findUnique({
    where: { genre_external_id: genreExternalId },
  });

  if (!genre) {
    // Try to find genre by name from film-genres sync (if available)
    // For now, create a placeholder genre - it will be updated when film-genres sync runs
    genre = await tx.m_genre.create({
      data: {
        genre_external_id: genreExternalId,
        genre_name: `Genre ${genreExternalId}`, // Placeholder, will be updated by film-genres sync
        genre_synced_at: new Date(),
      },
    });
    logger.debug(`Created placeholder genre: ${genreExternalId}`);
  }

  return genre.genre_id;
};

/**
 * Helper to get or create format code by external ID
 */
const getOrCreateFormatCode = async (tx: any, formatCodeExternalId: string) => {
  if (!formatCodeExternalId) return null;

  // Try to find existing format code
  let formatCode = await tx.m_format_code.findUnique({
    where: { format_code_external_id: formatCodeExternalId },
  });

  if (!formatCode) {
    // Create new format code
    formatCode = await tx.m_format_code.create({
      data: {
        format_code_external_id: formatCodeExternalId,
        format_code_name: formatCodeExternalId, // Use the code as name initially
        format_code_created_at: new Date(),
      },
    });
    logger.debug(`Created format code: ${formatCodeExternalId}`);
  }

  return formatCode.format_code_id;
};

/**
 * Helper to get or create facility by name
 */
const getOrCreateFacility = async (tx: any, facilityName: string) => {
  if (!facilityName) return null;

  // Try to find existing facility
  let facility = await tx.m_facility.findUnique({
    where: { facility_name: facilityName },
  });

  if (!facility) {
    // Create new facility
    facility = await tx.m_facility.create({
      data: {
        facility_name: facilityName,
        facility_created_at: new Date(),
      },
    });
    logger.debug(`Created facility: ${facilityName}`);
  }

  return facility.facility_id;
};


/**
 * Map Vista Film to our Movie model (returns basic movie data and relation IDs)
 */
const mapVistaFilmToMovie = async (vistaFilm: VistaFilm, tx: any) => {
  // Extract film ID from OData format (ID field) or legacy format
  const externalId = vistaFilm.ID || vistaFilm.filmId || vistaFilm.filmCode || vistaFilm.HOFilmCode || '';
  
  // Extract title (OData uses Title, legacy uses title)
  const title = vistaFilm.Title || vistaFilm.title || 'Unknown Title';
  
  // Extract description (OData uses Synopsis, legacy uses description)
  const description = vistaFilm.Synopsis || vistaFilm.ShortSynopsis || vistaFilm.description || null;
  
  // Parse release date (OData uses OpeningDate, legacy uses releaseDate)
  let releaseDate = new Date();
  const openingDate = vistaFilm.OpeningDate || vistaFilm.releaseDate;
  if (openingDate) {
    const parsedDate = new Date(openingDate);
    if (!isNaN(parsedDate.getTime())) {
      releaseDate = parsedDate;
    }
  }

  // Extract duration (OData uses RunTime in minutes, legacy uses duration)
  let duration = vistaFilm.RunTime || vistaFilm.duration || 120; // Default 120 minutes
  if (duration <= 0) {
    duration = 120; // Fallback to default if invalid
  }

  // Extract rating and get/create rating record
  const ratingString = vistaFilm.Rating || vistaFilm.rating || null;
  const ratingDescription = vistaFilm.RatingDescription || null;
  const ratingId = ratingString ? await getOrCreateRating(tx, ratingString, ratingDescription) : null;
  
  // Try to parse numeric rating if possible
  let ratingNumeric: number | null = null;
  if (ratingString) {
    if (typeof ratingString === 'number') {
      ratingNumeric = ratingString;
    } else if (typeof ratingString === 'string') {
      const numericMatch = ratingString.match(/(\d+\.?\d*)/);
      if (numericMatch) {
        ratingNumeric = parseFloat(numericMatch[1]);
      }
    }
  }

  // Extract poster URL (OData uses GraphicUrl, legacy uses posterUrl)
  const posterUrl = vistaFilm.GraphicUrl || vistaFilm.posterUrl || null;
  
  // Extract trailer URL (same in both formats)
  const trailerUrl = vistaFilm.TrailerUrl || vistaFilm.trailerUrl || null;

  // Extract customer rating statistics (individual columns, not JSON)
  const customerRatingCount = vistaFilm.CustomerRatingStatistics?.RatingCount || 0;
  const customerRatingAverageScore = vistaFilm.CustomerRatingStatistics?.AverageScore ?? null;
  
  const customerTrailerRatingCount = vistaFilm.CustomerRatingTrailerStatistics?.RatingCount || 0;
  const customerTrailerRatingLikedCount = vistaFilm.CustomerRatingTrailerStatistics?.RatingCountLiked || 0;

  // Extract genre IDs for relation
  const genreIds = [
    vistaFilm.GenreId,
    vistaFilm.GenreId2,
    vistaFilm.GenreId3,
  ].filter((id): id is string => Boolean(id));

  // Extract format codes for relation
  const formatCodeExternalIds: string[] = [];
  if (vistaFilm.FormatCodes) {
    if (Array.isArray(vistaFilm.FormatCodes)) {
      formatCodeExternalIds.push(...vistaFilm.FormatCodes.filter((code): code is string => Boolean(code)));
    } else if (typeof vistaFilm.FormatCodes === 'string') {
      formatCodeExternalIds.push(vistaFilm.FormatCodes);
    }
  }

  // Get or create format codes and collect their IDs
  const formatCodeIds: string[] = [];
  for (const formatCodeExternalId of formatCodeExternalIds) {
    try {
      const formatCodeId = await getOrCreateFormatCode(tx, formatCodeExternalId);
      if (formatCodeId) {
        formatCodeIds.push(formatCodeId);
      }
    } catch (error) {
      logger.warn(`Failed to get or create format code ${formatCodeExternalId}`, { error });
    }
  }

  return {
    movieData: {
      movie_external_id: externalId,
      movie_data_source: 'VISTA' as const,
      movie_title: title,
      movie_title_alt: vistaFilm.TitleAlt || null,
      movie_description: description,
      movie_short_synopsis: vistaFilm.ShortSynopsis || null,
      movie_synopsis_alt: vistaFilm.SynopsisAlt || null,
      movie_release_date: releaseDate,
      movie_duration: duration,
      fk_rating_id: ratingId,
      movie_rating_description: ratingDescription,
      movie_rating_numeric: ratingNumeric,
      fk_language_id: null, // Will be set if language info is available
      movie_poster_url: posterUrl,
      movie_trailer_url: trailerUrl,
      movie_website_url: vistaFilm.WebsiteUrl || null,
      movie_film_name_url: vistaFilm.FilmNameUrl || null,
      movie_short_code: vistaFilm.ShortCode || null,
      movie_ho_film_code: vistaFilm.HOFilmCode || null,
      movie_corporate_film_id: vistaFilm.CorporateFilmId || null,
      movie_edi_code: vistaFilm.EDICode || null,
      movie_twitter_tag: vistaFilm.TwitterTag || null,
      movie_distributor_name: vistaFilm.DistributorName || null,
      movie_government_code: vistaFilm.GovernmentCode || null,
      movie_film_web_id: vistaFilm.FilmWebId || null,
      movie_movie_xchange_code: vistaFilm.MovieXchangeCode || null,
      movie_is_coming_soon: vistaFilm.IsComingSoon || false,
      movie_is_scheduled_at_cinema: vistaFilm.IsScheduledAtCinema || false,
      movie_customer_rating_count: customerRatingCount,
      movie_customer_rating_average_score: customerRatingAverageScore,
      movie_customer_trailer_rating_count: customerTrailerRatingCount,
      movie_customer_trailer_rating_liked_count: customerTrailerRatingLikedCount,
      movie_synced_at: new Date(),
    },
    genreIds, // Genre external IDs to link via junction table
    formatCodeIds, // Format code IDs to link via junction table
  };
};

/**
 * Sync a single film from Vista API
 * 
 * @param vistaFilm - Film data from Vista API
 * @returns Promise with synced movie
 */
export const syncFilmFromVista = async (vistaFilm: VistaFilm) => {
  return await transaction(async (tx) => {
    // Extract ID from OData format (ID field) or legacy format
    const externalId = vistaFilm.ID || vistaFilm.filmId || vistaFilm.filmCode || vistaFilm.HOFilmCode;
    
    if (!externalId) {
      throw new Error('Film ID is required');
    }

    // Log raw Vista API response to database
    try {
      await logVistaFilm(vistaFilm);
    } catch (logError) {
      logger.warn(`Failed to log Vista film to database: ${externalId}`, { error: logError });
      // Don't fail the sync if logging fails
    }

    const { movieData, genreIds, formatCodeIds } = await mapVistaFilmToMovie(vistaFilm, tx);

    // Check if movie already exists (by external_id and data_source)
    const existing = await tx.m_movie.findFirst({
      where: {
        movie_external_id: externalId,
        movie_data_source: 'VISTA',
      },
    });

    let movie;
    let action: 'created' | 'updated' = 'updated';
    const differences: Record<string, { before: any; after: any }> = {};

    if (existing) {
      // Track differences for logging
      if (existing.movie_title !== movieData.movie_title) {
        differences.movie_title = { before: existing.movie_title, after: movieData.movie_title };
      }
      if (existing.movie_description !== movieData.movie_description) {
        differences.movie_description = { before: existing.movie_description, after: movieData.movie_description };
      }
      if (existing.movie_release_date?.getTime() !== movieData.movie_release_date?.getTime()) {
        differences.movie_release_date = { before: existing.movie_release_date, after: movieData.movie_release_date };
      }
      if (existing.movie_duration !== movieData.movie_duration) {
        differences.movie_duration = { before: existing.movie_duration, after: movieData.movie_duration };
      }
      if (existing.fk_rating_id !== movieData.fk_rating_id) {
        differences.fk_rating_id = { before: existing.fk_rating_id, after: movieData.fk_rating_id };
      }
      if (existing.movie_poster_url !== movieData.movie_poster_url) {
        differences.movie_poster_url = { before: existing.movie_poster_url, after: movieData.movie_poster_url };
      }
      if (existing.movie_trailer_url !== movieData.movie_trailer_url) {
        differences.movie_trailer_url = { before: existing.movie_trailer_url, after: movieData.movie_trailer_url };
      }
      if (existing.movie_is_coming_soon !== movieData.movie_is_coming_soon) {
        differences.movie_is_coming_soon = { before: existing.movie_is_coming_soon, after: movieData.movie_is_coming_soon };
      }
      if (existing.movie_distributor_name !== movieData.movie_distributor_name) {
        differences.movie_distributor_name = { before: existing.movie_distributor_name, after: movieData.movie_distributor_name };
      }

      // Update existing movie
      movie = await tx.m_movie.update({
        where: { movie_id: existing.movie_id },
        data: movieData,
      });

      // Log update with differences
      if (Object.keys(differences).length > 0) {
        logger.info(`Updated movie from Vista: ${externalId} - ${movieData.movie_title}`, {
          movie_id: existing.movie_id,
          external_id: externalId,
          action: 'update',
          differences,
        });
      } else {
        logger.debug(`Movie unchanged from Vista: ${externalId} - ${movieData.movie_title}`, {
          movie_id: existing.movie_id,
          external_id: externalId,
          action: 'no_change',
        });
      }
    } else {
      // Create new movie
      movie = await tx.m_movie.create({
        data: movieData,
      });
      action = 'created';
      
      // Log creation
      logger.info(`Created movie from Vista: ${externalId} - ${movieData.movie_title}`, {
        movie_id: movie.movie_id,
        external_id: externalId,
        action: 'create',
        data: {
          movie_title: movieData.movie_title,
          movie_release_date: movieData.movie_release_date,
          movie_duration: movieData.movie_duration,
        },
      });
    }

    // Sync genre relations (update existing, add new, remove old)
    const genreRelationLog: string[] = [];
    const genreIdsToKeep: string[] = [];
    
    // Get or create genres and build relations
    for (const genreExternalId of genreIds) {
      try {
        const genreId = await getOrCreateGenre(tx, genreExternalId);
        if (genreId) {
          genreIdsToKeep.push(genreId);
          
          // Check if relation already exists
          const existingRelation = await tx.r_movie_genre.findUnique({
            where: {
              fk_movie_id_fk_genre_id: {
                fk_movie_id: movie.movie_id,
                fk_genre_id: genreId,
              },
            },
          });

          if (!existingRelation) {
            await tx.r_movie_genre.create({
              data: {
                fk_movie_id: movie.movie_id,
                fk_genre_id: genreId,
              },
            });
            genreRelationLog.push(`added genre ${genreExternalId}`);
          } else {
            genreRelationLog.push(`kept genre ${genreExternalId}`);
          }
        }
      } catch (error) {
        logger.warn(`Failed to link genre ${genreExternalId} to movie ${movie.movie_id}`, { error });
      }
    }

    // Remove genre relations that are no longer needed
    if (genreIdsToKeep.length > 0) {
      const deletedRelations = await tx.r_movie_genre.deleteMany({
        where: {
          fk_movie_id: movie.movie_id,
          fk_genre_id: {
            notIn: genreIdsToKeep,
          },
        },
      });
      
      if (deletedRelations.count > 0) {
        genreRelationLog.push(`removed ${deletedRelations.count} old genre relation(s)`);
      }
    } else {
      // If no genres in new data, remove all existing relations
      const deletedRelations = await tx.r_movie_genre.deleteMany({
        where: { fk_movie_id: movie.movie_id },
      });
      
      if (deletedRelations.count > 0) {
        genreRelationLog.push(`removed all ${deletedRelations.count} genre relation(s)`);
      }
    }

    if (genreRelationLog.length > 0) {
      logger.debug(`Movie genre relations synced: ${externalId}`, { genres: genreRelationLog });
    }

    // Sync format code relations (update existing, add new, remove old)
    const formatCodeRelationLog: string[] = [];
    const formatCodeIdsToKeep: string[] = [];
    
    // Build format code relations
    for (const formatCodeId of formatCodeIds) {
      try {
        formatCodeIdsToKeep.push(formatCodeId);
        
        // Check if relation already exists
        const existingRelation = await tx.r_movie_format_code.findUnique({
          where: {
            fk_movie_id_fk_format_code_id: {
              fk_movie_id: movie.movie_id,
              fk_format_code_id: formatCodeId,
            },
          },
        });

        if (!existingRelation) {
          await tx.r_movie_format_code.create({
            data: {
              fk_movie_id: movie.movie_id,
              fk_format_code_id: formatCodeId,
            },
          });
          formatCodeRelationLog.push(`added format code ${formatCodeId}`);
        } else {
          formatCodeRelationLog.push(`kept format code ${formatCodeId}`);
        }
      } catch (error) {
        logger.warn(`Failed to link format code ${formatCodeId} to movie ${movie.movie_id}`, { error });
      }
    }

    // Remove format code relations that are no longer needed
    if (formatCodeIdsToKeep.length > 0) {
      const deletedRelations = await tx.r_movie_format_code.deleteMany({
        where: {
          fk_movie_id: movie.movie_id,
          fk_format_code_id: {
            notIn: formatCodeIdsToKeep,
          },
        },
      });
      
      if (deletedRelations.count > 0) {
        formatCodeRelationLog.push(`removed ${deletedRelations.count} old format code relation(s)`);
      }
    } else {
      // If no format codes in new data, remove all existing relations
      const deletedRelations = await tx.r_movie_format_code.deleteMany({
        where: { fk_movie_id: movie.movie_id },
      });
      
      if (deletedRelations.count > 0) {
        formatCodeRelationLog.push(`removed all ${deletedRelations.count} format code relation(s)`);
      }
    }

    if (formatCodeRelationLog.length > 0) {
      logger.debug(`Movie format code relations synced: ${externalId}`, { formatCodes: formatCodeRelationLog });
    }
    
    return { movie, action, differences };
  });
};

/**
 * Sync all films from Vista API
 * 
 * @param cinemaId - Optional cinema ID to filter films
 * @returns Promise with sync results
 */
export const syncAllFilmsFromVista = async (cinemaId?: string) => {
  try {
    logger.info('Starting Vista API films sync...', { cinemaId });

    // Fetch films from Vista API
    const vistaFilms = await vistaApiClient.getFilms(cinemaId);
    
    // Export raw Vista API response to JSON for reference
    try {
      await exportVistaApiResponse('films', vistaFilms, { cinemaId });
    } catch (exportError) {
      logger.warn('Failed to export Vista API films response to JSON', { error: exportError });
      // Don't fail the sync if export fails
    }
    
    if (!vistaFilms || vistaFilms.length === 0) {
      logger.warn('No films found in Vista API');
      return {
        total: 0,
        created: 0,
        updated: 0,
        errors: [],
      };
    }

    logger.info(`Found ${vistaFilms.length} films in Vista API`);

    const results = {
      total: vistaFilms.length,
      created: 0,
      updated: 0,
      errors: [] as Array<{ filmId: string; error: string }>,
    };

    // Sync each film
    for (const vistaFilm of vistaFilms) {
      try {
        const result = await syncFilmFromVista(vistaFilm);
        if (result.action === 'created') {
          results.created++;
        } else {
          results.updated++;
        }
      } catch (error) {
        const filmId = vistaFilm.ID || vistaFilm.filmId || vistaFilm.filmCode || vistaFilm.HOFilmCode || 'unknown';
        const errorInfo = getSafeErrorInfo(error);
        results.errors.push({ filmId, error: errorInfo.message });
        logger.error(`Failed to sync film ${filmId}`, { error: errorInfo.message, details: errorInfo.details });
      }
    }

    logger.info('Vista API films sync completed', results);
    return results;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error('Failed to sync films from Vista API', { error: errorInfo.message, details: errorInfo.details });
    throw new Error(`Failed to sync films: ${errorInfo.message}`);
  }
};

/**
 * Sync a specific film by ID from Vista API
 * 
 * @param filmId - Film ID from Vista API
 * @returns Promise with synced movie
 */
export const syncFilmByIdFromVista = async (filmId: string) => {
  try {
    logger.info(`Fetching film ${filmId} from Vista API...`);

    const vistaFilm = await vistaApiClient.getFilmById(filmId);
    
    if (!vistaFilm) {
      throw new Error(`Film ${filmId} not found in Vista API`);
    }

    const result = await syncFilmFromVista(vistaFilm);
    logger.info(`Successfully synced film ${filmId}`, { action: result.action });
    return result;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error(`Failed to sync film ${filmId} from Vista API`, { error: errorInfo.message, details: errorInfo.details });
    throw error;
  }
};




// ============================================================================
// CINEMAS
// ============================================================================




/**
 * Safely extract error information from Axios errors (avoids circular reference issues)
 */


/**
 * Map Vista Site to our Cinema model
 */
const mapVistaCinemaToCinema = (vistaSite: VistaCinema) => {
  // Extract ID from OData format (ID field) or legacy format
  const externalId = vistaSite.ID || vistaSite.siteId || vistaSite.cinemaId || '';
  
  // Extract name (OData uses Name, legacy uses name)
  const name = vistaSite.Name || vistaSite.name || 'Unknown Cinema';
  
  // Extract address (OData uses Address1/Address2, legacy uses address)
  const address1 = vistaSite.Address1 || vistaSite.address || '';
  const address2 = vistaSite.Address2 || '';
  
  // Extract city (OData uses City, legacy uses city)
  const city = vistaSite.City || vistaSite.city || '';
  
  // Build facilities array from OData fields
  let facilities: string[] = [];
  
  // Add parking info if available
  if (vistaSite.ParkingInfo) {
    facilities.push(`Parking: ${vistaSite.ParkingInfo}`);
  }
  
  // Add public transport if available
  if (vistaSite.PublicTransport) {
    facilities.push(`Public Transport: ${vistaSite.PublicTransport}`);
  }
  
  // Add gift store if available
  if (vistaSite.IsGiftStore) {
    facilities.push('Gift Store');
  }
  
  // Add concessions if available
  if (vistaSite.HasConcessions) {
    facilities.push('Concessions');
  }
  
  // Fallback to legacy facilities field if no OData fields found
  if (facilities.length === 0 && vistaSite.facilities) {
    if (Array.isArray(vistaSite.facilities)) {
      facilities = vistaSite.facilities.map((f: any) => String(f));
    } else if (typeof vistaSite.facilities === 'string') {
      facilities = vistaSite.facilities.split(',').map((f: string) => f.trim()).filter(Boolean);
    }
  }
  
  // Default capacity (OData doesn't provide capacity, use default)
  const capacity = vistaSite.capacity ? (typeof vistaSite.capacity === 'string' ? parseInt(vistaSite.capacity, 10) : vistaSite.capacity) : 100;

  return {
    cinemaData: {
      cinema_name: name,
      cinema_name_alt: vistaSite.NameAlt || null,
      cinema_address: address1,
      cinema_address2: address2 || null,
      cinema_city: city,
      cinema_capacity: capacity,
      cinema_external_id: externalId, // Store Vista API ID for matching
      cinema_data_source: 'VISTA' as const,
      cinema_national_id: vistaSite.CinemaNationalId || null,
      cinema_phone_number: vistaSite.PhoneNumber || null,
      cinema_email_address: vistaSite.EmailAddress || null,
      cinema_latitude: vistaSite.Latitude || null,
      cinema_longitude: vistaSite.Longitude || null,
      cinema_parking_info: vistaSite.ParkingInfo || null,
      cinema_public_transport: vistaSite.PublicTransport || null,
      cinema_loyalty_code: vistaSite.LoyaltyCode || null,
      cinema_description: vistaSite.Description || null,
      cinema_description_alt: vistaSite.DescriptionAlt || null,
      cinema_currency_code: vistaSite.CurrencyCode || null,
      cinema_time_zone_id: vistaSite.TimeZoneId || null,
      cinema_hopk: vistaSite.HOPK || null,
      cinema_is_gift_store: vistaSite.IsGiftStore || false,
      cinema_has_concessions: vistaSite.HasConcessions || false,
      cinema_allow_print_at_home_bookings: vistaSite.AllowPrintAtHomeBookings || false,
      cinema_allow_online_voucher_validation: vistaSite.AllowOnlineVoucherValidation || false,
      cinema_display_sofa_seats: vistaSite.DisplaySofaSeats || false,
      cinema_tips_compulsory: vistaSite.TipsCompulsory || false,
      cinema_tip_percentages: vistaSite.TipPercentages || null,
      cinema_server_name: vistaSite.ServerName || null,
      cinema_is_in_touch_enabled: vistaSite.IsInTouchEnabled || false,
      cinema_is_get_help_enabled: vistaSite.IsGetHelpEnabled || false,
      cinema_primary_data_language: vistaSite.PrimaryDataLanguage || null,
      cinema_alternate_data_language1: vistaSite.AlternateDataLanguage1 || null,
      cinema_alternate_data_language2: vistaSite.AlternateDataLanguage2 || null,
      cinema_alternate_data_language3: vistaSite.AlternateDataLanguage3 || null,
      cinema_synced_at: new Date(),
    },
    facilityNames: facilities, // Facility names to link via junction table
  };
};

/**
 * Sync a single cinema from Vista API
 * 
 * @param vistaSite - Site data from Vista API
 * @returns Promise with synced cinema
 */
export const syncCinemaFromVista = async (vistaSite: VistaCinema) => {
  return await transaction(async (tx) => {
    // Extract ID from OData format (ID field) or legacy format
    const externalId = vistaSite.ID || vistaSite.siteId || vistaSite.cinemaId;
    
    if (!externalId) {
      throw new Error('Site/Cinema ID is required');
    }

    // Log raw Vista API response to database
    try {
      await logVistaCinema(vistaSite);
    } catch (logError) {
      logger.warn(`Failed to log Vista cinema to database: ${externalId}`, { error: logError });
      // Don't fail the sync if logging fails
    }

    const { cinemaData, facilityNames } = mapVistaCinemaToCinema(vistaSite);

    let cinema: any;
    let action: 'created' | 'updated' = 'updated';
    const differences: Record<string, { before: any; after: any }> = {};

    // Check if cinema already exists (by external_id and data_source)
    const existing = await tx.m_cinema.findFirst({
      where: {
        cinema_external_id: externalId,
        cinema_data_source: 'VISTA',
      },
    });

    if (existing) {
      // Track differences for logging
      const differences: Record<string, { before: any; after: any }> = {};
      
      // Compare each field and track changes (only track important fields to avoid too much logging)
      if (existing.cinema_name !== cinemaData.cinema_name) {
        differences.cinema_name = { before: existing.cinema_name, after: cinemaData.cinema_name };
      }
      if (existing.cinema_address !== cinemaData.cinema_address) {
        differences.cinema_address = { before: existing.cinema_address, after: cinemaData.cinema_address };
      }
      if (existing.cinema_city !== cinemaData.cinema_city) {
        differences.cinema_city = { before: existing.cinema_city, after: cinemaData.cinema_city };
      }
      if (existing.cinema_capacity !== cinemaData.cinema_capacity) {
        differences.cinema_capacity = { before: existing.cinema_capacity, after: cinemaData.cinema_capacity };
      }
      if (existing.cinema_external_id !== cinemaData.cinema_external_id) {
        differences.cinema_external_id = { before: existing.cinema_external_id, after: cinemaData.cinema_external_id };
      }
      if (existing.cinema_phone_number !== cinemaData.cinema_phone_number) {
        differences.cinema_phone_number = { before: existing.cinema_phone_number, after: cinemaData.cinema_phone_number };
      }
      if (existing.cinema_email_address !== cinemaData.cinema_email_address) {
        differences.cinema_email_address = { before: existing.cinema_email_address, after: cinemaData.cinema_email_address };
      }
      if (existing.cinema_latitude !== cinemaData.cinema_latitude || existing.cinema_longitude !== cinemaData.cinema_longitude) {
        differences.cinema_location = { 
          before: { lat: existing.cinema_latitude, lng: existing.cinema_longitude }, 
          after: { lat: cinemaData.cinema_latitude, lng: cinemaData.cinema_longitude } 
        };
      }

      // Update existing cinema
      cinema = await tx.m_cinema.update({
        where: { cinema_id: existing.cinema_id },
        data: cinemaData,
      });

      // Log update with differences
      if (Object.keys(differences).length > 0) {
        logger.info(`Updated cinema from Vista: ${externalId} - ${cinemaData.cinema_name}`, {
          cinema_id: existing.cinema_id,
          external_id: externalId,
          action: 'update',
          differences,
        });
      } else {
        logger.debug(`Cinema unchanged from Vista: ${externalId} - ${cinemaData.cinema_name}`, {
          cinema_id: existing.cinema_id,
          external_id: externalId,
          action: 'no_change',
        });
      }

      action = 'updated';
    } else {
      // Create new cinema
      cinema = await tx.m_cinema.create({
        data: cinemaData,
      });
      action = 'created';
      
      // Log creation
      logger.info(`Created cinema from Vista: ${externalId} - ${cinemaData.cinema_name}`, {
        cinema_id: cinema.cinema_id,
        external_id: externalId,
        action: 'create',
        data: {
          cinema_name: cinemaData.cinema_name,
          cinema_city: cinemaData.cinema_city,
          cinema_capacity: cinemaData.cinema_capacity,
        },
      });
    }

    // Sync facility relations (update existing, add new, remove old)
    const facilityRelationLog: string[] = [];
    const facilityIdsToKeep: string[] = [];
    
    // Get or create facilities and build relations
    for (const facilityName of facilityNames) {
      try {
        const facilityId = await getOrCreateFacility(tx, facilityName);
        if (facilityId) {
          facilityIdsToKeep.push(facilityId);
          
          // Check if relation already exists
          const existingRelation = await tx.r_cinema_facility.findUnique({
            where: {
              fk_cinema_id_fk_facility_id: {
                fk_cinema_id: cinema.cinema_id,
                fk_facility_id: facilityId,
              },
            },
          });

          if (!existingRelation) {
            await tx.r_cinema_facility.create({
              data: {
                fk_cinema_id: cinema.cinema_id,
                fk_facility_id: facilityId,
              },
            });
            facilityRelationLog.push(`added facility ${facilityName}`);
          } else {
            facilityRelationLog.push(`kept facility ${facilityName}`);
          }
        }
      } catch (error) {
        logger.warn(`Failed to link facility ${facilityName} to cinema ${cinema.cinema_id}`, { error });
      }
    }

    // Remove facility relations that are no longer needed
    if (facilityIdsToKeep.length > 0) {
      const deletedRelations = await tx.r_cinema_facility.deleteMany({
        where: {
          fk_cinema_id: cinema.cinema_id,
          fk_facility_id: {
            notIn: facilityIdsToKeep,
          },
        },
      });
      
      if (deletedRelations.count > 0) {
        facilityRelationLog.push(`removed ${deletedRelations.count} old facility relation(s)`);
      }
    } else {
      // If no facilities in new data, remove all existing relations
      const deletedRelations = await tx.r_cinema_facility.deleteMany({
        where: { fk_cinema_id: cinema.cinema_id },
      });
      
      if (deletedRelations.count > 0) {
        facilityRelationLog.push(`removed all ${deletedRelations.count} facility relation(s)`);
      }
    }

    if (facilityRelationLog.length > 0) {
      logger.debug(`Cinema facility relations synced: ${externalId}`, { facilities: facilityRelationLog });
    }
    
    return { cinema, action, differences };
  });
};

/**
 * Sync all cinemas from Vista API
 * 
 * @returns Promise with sync results
 */
export const syncAllCinemasFromVista = async () => {
  try {
    logger.info('Starting Vista API cinemas sync...');

    // Fetch sites/cinemas from Vista API
    const vistaSites = await vistaApiClient.getCinemas();
    
    // Export raw Vista API response to JSON for reference
    try {
      await exportVistaApiResponse('cinemas', vistaSites);
    } catch (exportError) {
      logger.warn('Failed to export Vista API cinemas response to JSON', { error: exportError });
      // Don't fail the sync if export fails
    }
    
    if (!vistaSites || vistaSites.length === 0) {
      logger.warn('No cinemas found in Vista API');
      return {
        total: 0,
        created: 0,
        updated: 0,
        errors: [],
      };
    }

    logger.info(`Found ${vistaSites.length} cinemas in Vista API`);

    const results = {
      total: vistaSites.length,
      created: 0,
      updated: 0,
      errors: [] as Array<{ siteId: string; error: string }>,
    };

    // Sync each cinema
    for (const vistaSite of vistaSites) {
      try {
        const result = await syncCinemaFromVista(vistaSite);
        if (result.action === 'created') {
          results.created++;
        } else {
          results.updated++;
        }
      } catch (error) {
        const siteId = vistaSite.ID || vistaSite.siteId || vistaSite.cinemaId || 'unknown';
        const errorInfo = getSafeErrorInfo(error);
        results.errors.push({ siteId, error: errorInfo.message });
        logger.error(`Failed to sync cinema ${siteId}`, { error: errorInfo.message, details: errorInfo.details });
      }
    }

    logger.info('Vista API cinemas sync completed', results);
    return results;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error('Failed to sync cinemas from Vista API', { error: errorInfo.message, details: errorInfo.details });
    throw new Error(`Failed to sync cinemas: ${errorInfo.message}`);
  }
};

/**
 * Sync a specific cinema by ID from Vista API
 * 
 * @param siteId - Site ID from Vista API
 * @returns Promise with synced cinema
 */
export const syncCinemaByIdFromVista = async (siteId: string) => {
  try {
    logger.info(`Fetching cinema ${siteId} from Vista API...`);

    const vistaSite = await vistaApiClient.getCinemaById(siteId);
    
    if (!vistaSite) {
      throw new Error(`Cinema ${siteId} not found in Vista API`);
    }

    const result = await syncCinemaFromVista(vistaSite);
    logger.info(`Successfully synced cinema ${siteId}`, { action: result.action });
    return result;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error(`Failed to sync cinema ${siteId} from Vista API`, { error: errorInfo.message, details: errorInfo.details });
    throw error;
  }
};




// ============================================================================
// SCHEDULES
// ============================================================================




/**
 * Safely extract error information from Axios errors (avoids circular reference issues)
 */


/**
 * Map Vista Session to our Schedule model
 */
const mapVistaSessionToSchedule = async (vistaSession: VistaSession, tx: any) => {
  // Find movie by external ID (OData uses ScheduledFilmId, legacy uses filmId or filmCode)
  const filmId = vistaSession.ScheduledFilmId || vistaSession.filmId || vistaSession.filmCode;
  if (!filmId) {
    throw new Error('Film ID is required for session');
  }

  const movie = await tx.m_movie.findFirst({
    where: {
      AND: [
        { movie_data_source: 'VISTA' },
        {
          OR: [
            { movie_external_id: filmId },
            { movie_external_id: vistaSession.ScheduledFilmId || '' },
            { movie_external_id: vistaSession.filmId || '' },
            { movie_external_id: vistaSession.filmCode || '' },
          ],
        },
      ],
    },
  });

  if (!movie) {
    throw new Error(`Movie not found for film ID: ${filmId}`);
  }

  // Find cinema by external ID (OData uses CinemaId, legacy uses siteId or cinemaId)
  const cinemaExternalId = vistaSession.CinemaId || vistaSession.siteId || vistaSession.cinemaId;
  if (!cinemaExternalId) {
    throw new Error('Cinema ID is required for session');
  }

  const cinema = await tx.m_cinema.findFirst({
    where: {
      AND: [
        { cinema_data_source: 'VISTA' },
        {
          OR: [
            { cinema_external_id: cinemaExternalId },
            { cinema_id: cinemaExternalId }, // Fallback to internal ID if externalId doesn't match
          ],
        },
      ],
    },
  });

  if (!cinema) {
    throw new Error(`Cinema not found for cinema ID: ${cinemaExternalId}`);
  }

  // Parse show time (OData uses Showtime, legacy uses showTime)
  const showtimeString = vistaSession.Showtime || vistaSession.showTime;
  if (!showtimeString) {
    throw new Error('Showtime is required for session');
  }

  const showTime = new Date(showtimeString);
  if (isNaN(showTime.getTime())) {
    throw new Error(`Invalid show time: ${showtimeString}`);
  }

  // Get available seats (OData uses SeatsAvailable, legacy uses availableSeats)
  const availableSeats = vistaSession.SeatsAvailable ?? vistaSession.availableSeats ?? 0;

  // Parse price from MinimumTicketPriceInCents (convert cents to currency units)
  // OData provides price in cents, so divide by 100
  let price = 0;
  if (vistaSession.MinimumTicketPriceInCents !== null && vistaSession.MinimumTicketPriceInCents !== undefined) {
    price = vistaSession.MinimumTicketPriceInCents / 100;
  } else if (vistaSession.price !== undefined) {
    // Fallback to legacy price field
    price = typeof vistaSession.price === 'string' ? parseFloat(vistaSession.price) || 0 : vistaSession.price;
  }

  // Extract format from FormatCode (OData) or format (legacy)
  const format = vistaSession.FormatCode || vistaSession.format || null;

  // Language is not directly provided in OData response, use legacy field if available
  const language = vistaSession.language || null;

  // Parse business date if available
  let businessDate: Date | null = null;
  if (vistaSession.SessionBusinessDate) {
    const parsedBusinessDate = new Date(vistaSession.SessionBusinessDate);
    if (!isNaN(parsedBusinessDate.getTime())) {
      businessDate = parsedBusinessDate;
    }
  }

  // Extract external session ID
  const sessionExternalId = vistaSession.ID || null;
  const vistaSessionId = vistaSession.SessionId || null;

  return {
    fk_movie_id: movie.movie_id,
    fk_cinema_id: cinema.cinema_id,
    session_external_id: sessionExternalId,
    session_vista_session_id: vistaSessionId,
    session_data_source: 'VISTA' as const,
    session_show_time: showTime,
    session_available_seats: availableSeats,
    session_price: price,
    session_language: language,
    session_format: format,
    session_format_hopk: vistaSession.FormatHOPK || null,
    session_screen_name: vistaSession.ScreenName || null,
    session_screen_name_alt: vistaSession.ScreenNameAlt || null,
    session_screen_number: vistaSession.ScreenNumber || null,
    session_area_category_codes: vistaSession.AreaCategoryCodes ? (vistaSession.AreaCategoryCodes as Prisma.InputJsonValue) : Prisma.JsonNull,
    session_price_group_code: vistaSession.PriceGroupCode || null,
    session_is_allocated_seating: vistaSession.IsAllocatedSeating || false,
    session_allow_child_admits: vistaSession.AllowChildAdmits || false,
    session_allow_complimentary_tickets: vistaSession.AllowComplimentaryTickets || false,
    session_allow_ticket_sales: vistaSession.AllowTicketSales !== undefined ? vistaSession.AllowTicketSales : true,
    session_event_id: vistaSession.EventId || null,
    session_global_event_id: vistaSession.GlobalEventId || null,
    session_cinema_operator_code: vistaSession.CinemaOperatorCode || null,
    session_sales_channels: vistaSession.SalesChannels || null,
    session_attributes_names: vistaSession.SessionAttributesNames ? (vistaSession.SessionAttributesNames as Prisma.InputJsonValue) : Prisma.JsonNull,
    session_concept_attributes_names: vistaSession.ConceptAttributesNames ? (vistaSession.ConceptAttributesNames as Prisma.InputJsonValue) : Prisma.JsonNull,
    session_has_dynamically_priced_tickets_available: vistaSession.HasDynamicallyPricedTicketsAvailable || false,
    session_play_through_id: vistaSession.PlayThroughId || null,
    session_business_date: businessDate,
    session_display_priority: vistaSession.SessionDisplayPriority || null,
    session_group_sessions_by_attribute: vistaSession.GroupSessionsByAttribute || false,
    session_soldout_status: vistaSession.SoldoutStatus || null,
    session_type_code: vistaSession.TypeCode || null,
    session_in_seat_delivery_fee: vistaSession.InSeatDeliveryFee ? vistaSession.InSeatDeliveryFee / 100 : null, // Convert cents to currency units
    session_synced_at: new Date(),
  };
};

/**
 * Sync a single session from Vista API
 * 
 * @param vistaSession - Session data from Vista API
 * @returns Promise with synced schedule
 */
export const syncSessionFromVista = async (vistaSession: VistaSession) => {
  return await transaction(async (tx) => {
    // Log raw Vista API response to database
    const externalId = vistaSession.ID || vistaSession.sessionId || 'unknown';
    try {
      await logVistaSession(vistaSession);
    } catch (logError) {
      logger.warn(`Failed to log Vista session to database: ${externalId}`, { error: logError });
      // Don't fail the sync if logging fails
    }

    const scheduleData = await mapVistaSessionToSchedule(vistaSession, tx);

    // Check if schedule already exists (by external_id and data_source, or by movie/cinema/showtime)
    const existing = scheduleData.session_external_id
      ? await tx.m_session.findFirst({
          where: {
            session_external_id: scheduleData.session_external_id,
            session_data_source: 'VISTA',
          },
        })
      : await tx.m_session.findFirst({
          where: {
            fk_movie_id: scheduleData.fk_movie_id,
            fk_cinema_id: scheduleData.fk_cinema_id,
            session_show_time: scheduleData.session_show_time,
            session_data_source: 'VISTA',
          },
        });

    if (existing) {
      // Track differences for logging
      const differences: Record<string, { before: any; after: any }> = {};
      
      // Compare each field and track changes (only track important fields to avoid too much logging)
      if (existing.session_available_seats !== scheduleData.session_available_seats) {
        differences.session_available_seats = { before: existing.session_available_seats, after: scheduleData.session_available_seats };
      }
      if (existing.session_price !== scheduleData.session_price) {
        differences.session_price = { before: existing.session_price, after: scheduleData.session_price };
      }
      if (existing.session_language !== scheduleData.session_language) {
        differences.session_language = { before: existing.session_language, after: scheduleData.session_language };
      }
      if (existing.session_format !== scheduleData.session_format) {
        differences.session_format = { before: existing.session_format, after: scheduleData.session_format };
      }
      if (existing.session_screen_name !== scheduleData.session_screen_name) {
        differences.session_screen_name = { before: existing.session_screen_name, after: scheduleData.session_screen_name };
      }
      if (existing.session_allow_ticket_sales !== scheduleData.session_allow_ticket_sales) {
        differences.session_allow_ticket_sales = { before: existing.session_allow_ticket_sales, after: scheduleData.session_allow_ticket_sales };
      }
      if (existing.session_soldout_status !== scheduleData.session_soldout_status) {
        differences.session_soldout_status = { before: existing.session_soldout_status, after: scheduleData.session_soldout_status };
      }

      // Update existing schedule
      const updated = await tx.m_session.update({
        where: { session_id: existing.session_id },
        data: scheduleData,
      });

      // Log update with differences
      if (Object.keys(differences).length > 0) {
        logger.info(`Updated schedule from Vista`, {
          session_id: existing.session_id,
          fk_movie_id: scheduleData.fk_movie_id,
          fk_cinema_id: scheduleData.fk_cinema_id,
          session_show_time: scheduleData.session_show_time,
          action: 'update',
          differences,
        });
      } else {
        logger.debug(`Schedule unchanged from Vista`, {
          session_id: existing.session_id,
          fk_movie_id: scheduleData.fk_movie_id,
          fk_cinema_id: scheduleData.fk_cinema_id,
          session_show_time: scheduleData.session_show_time,
          action: 'no_change',
        });
      }
      
      return { schedule: updated, action: 'updated', differences };
    }

    // Create new schedule
    const created = await tx.m_session.create({
      data: scheduleData as Prisma.m_sessionUncheckedCreateInput,
    });
    
    // Log creation
    logger.info(`Created schedule from Vista`, {
      session_id: created.session_id,
      fk_movie_id: scheduleData.fk_movie_id,
      fk_cinema_id: scheduleData.fk_cinema_id,
      session_show_time: scheduleData.session_show_time,
      action: 'create',
      data: {
        session_available_seats: scheduleData.session_available_seats,
        session_price: scheduleData.session_price,
        session_format: scheduleData.session_format,
      },
    });
    
    return { schedule: created, action: 'created' };
  });
};

/**
 * Sync all sessions from Vista API for a cinema
 * 
 * @param cinemaId - Cinema ID (required)
 * @param filmId - Optional film ID to filter sessions
 * @param date - Optional date to filter sessions (YYYY-MM-DD)
 * @returns Promise with sync results
 */
export const syncAllSessionsFromVista = async (
  cinemaId: string,
  filmId?: string,
  date?: string
) => {
  try {
    logger.info('Starting Vista API sessions sync...', { cinemaId, filmId, date });

    // Fetch sessions from Vista API
    const vistaSessions = await vistaApiClient.getSessions(cinemaId, filmId, date);
    
    // Export raw Vista API response to JSON for reference
    try {
      await exportVistaApiResponse('sessions', vistaSessions, { cinemaId, filmId, date });
    } catch (exportError) {
      logger.warn('Failed to export Vista API sessions response to JSON', { error: exportError });
      // Don't fail the sync if export fails
    }
    
    if (!vistaSessions || vistaSessions.length === 0) {
      logger.warn('No sessions found in Vista API', { cinemaId, filmId, date });
      return {
        total: 0,
        created: 0,
        updated: 0,
        errors: [],
      };
    }

    logger.info(`Found ${vistaSessions.length} sessions in Vista API`);

    const results = {
      total: vistaSessions.length,
      created: 0,
      updated: 0,
      errors: [] as Array<{ sessionId: string; error: string }>,
    };

    // Sync each session
    for (const vistaSession of vistaSessions) {
      try {
        const result = await syncSessionFromVista(vistaSession);
        if (result.action === 'created') {
          results.created++;
        } else {
          results.updated++;
        }
      } catch (error) {
        const sessionId = vistaSession.ID || vistaSession.SessionId || vistaSession.sessionId || 'unknown';
        const errorInfo = getSafeErrorInfo(error);
        results.errors.push({ sessionId, error: errorInfo.message });
        logger.error(`Failed to sync session ${sessionId}`, { error: errorInfo.message, details: errorInfo.details });
      }
    }

    logger.info('Vista API sessions sync completed', results);
    return results;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error('Failed to sync sessions from Vista API', { error: errorInfo.message, details: errorInfo.details });
    throw new Error(`Failed to sync sessions: ${errorInfo.message}`);
  }
};




// ============================================================================
// FILM GENRES
// ============================================================================




/**
 * Map Vista Film Genre to our FilmGenre model
 */
const mapVistaFilmGenreToFilmGenre = (vistaGenre: VistaFilmGenre) => {
  const externalId = vistaGenre.ID || '';
  const name = vistaGenre.Name || 'Unknown Genre';
  const description = vistaGenre.Description || null;

  return {
    genre_external_id: externalId,
    genre_name: name,
    genre_description: description,
    genre_synced_at: new Date(),
  };
};

/**
 * Sync a single film genre from Vista API
 * 
 * @param vistaGenre - Genre data from Vista API
 * @returns Promise with synced film genre
 */
export const syncFilmGenreFromVista = async (vistaGenre: VistaFilmGenre) => {
  return await transaction(async (tx) => {
    // Extract ID from OData format (ID field)
    const externalId = vistaGenre.ID;
    
    if (!externalId) {
      throw new Error('Genre ID is required');
    }

    const genreData = mapVistaFilmGenreToFilmGenre(vistaGenre);

    // Check if genre already exists (by externalId)
    const existing = await tx.m_genre.findUnique({
      where: { genre_external_id: externalId },
    });

    if (existing) {
      // Update existing genre
      const updated = await tx.m_genre.update({
        where: { genre_id: existing.genre_id },
        data: {
          genre_name: genreData.genre_name,
          genre_description: genreData.genre_description,
          genre_synced_at: genreData.genre_synced_at,
        },
      });
      logger.debug(`Updated film genre from Vista: ${externalId} - ${genreData.genre_name}`);
      return { genre: updated, action: 'updated' };
    }

    // Create new genre
    const created = await tx.m_genre.create({
      data: genreData,
    });
    logger.debug(`Created film genre from Vista: ${externalId} - ${genreData.genre_name}`);
    return { genre: created, action: 'created' };
  });
};

/**
 * Sync all film genres from Vista API
 * 
 * @returns Promise with sync results
 */
export const syncAllFilmGenresFromVista = async () => {
  try {
    logger.info('Starting Vista API film genres sync...');

    // Fetch film genres from Vista API
    const vistaGenres = await vistaApiClient.getFilmGenres();
    
    // Export raw Vista API response to JSON for reference
    try {
      await exportVistaApiResponse('film-genres', vistaGenres);
    } catch (exportError) {
      logger.warn('Failed to export Vista API film genres response to JSON', { error: exportError });
      // Don't fail the sync if export fails
    }
    
    if (!vistaGenres || vistaGenres.length === 0) {
      logger.warn('No film genres found in Vista API');
      return {
        total: 0,
        created: 0,
        updated: 0,
        errors: [],
      };
    }

    logger.info(`Found ${vistaGenres.length} film genres in Vista API`);

    const results = {
      total: vistaGenres.length,
      created: 0,
      updated: 0,
      errors: [] as Array<{ genreId: string; error: string }>,
    };

    // Sync each genre
    for (const vistaGenre of vistaGenres) {
      try {
        const result = await syncFilmGenreFromVista(vistaGenre);
        if (result.action === 'created') {
          results.created++;
        } else {
          results.updated++;
        }
      } catch (error) {
        const genreId = vistaGenre.ID || 'unknown';
        const errorInfo = getSafeErrorInfo(error);
        results.errors.push({ genreId, error: errorInfo.message });
        logger.error(`Failed to sync film genre ${genreId}`, { error: errorInfo.message, details: errorInfo.details });
      }
    }

    logger.info('Vista API film genres sync completed', results);
    return results;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error('Failed to sync film genres from Vista API', { error: errorInfo.message, details: errorInfo.details });
    throw new Error(`Failed to sync film genres: ${errorInfo.message}`);
  }
};

/**
 * Sync a specific film genre by ID from Vista API
 * 
 * @param genreId - Genre ID from Vista API
 * @returns Promise with synced film genre
 */
export const syncFilmGenreByIdFromVista = async (genreId: string) => {
  try {
    logger.info(`Fetching film genre ${genreId} from Vista API...`);

    // Fetch all genres and find the one with matching ID
    const vistaGenres = await vistaApiClient.getFilmGenres();
    const vistaGenre = vistaGenres.find((g) => g.ID === genreId);
    
    if (!vistaGenre) {
      throw new Error(`Film genre ${genreId} not found in Vista API`);
    }

    const result = await syncFilmGenreFromVista(vistaGenre);
    logger.info(`Successfully synced film genre ${genreId}`, { action: result.action });
    return result;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error(`Failed to sync film genre ${genreId} from Vista API`, { error: errorInfo.message, details: errorInfo.details });
    throw error;
  }
};




// ============================================================================
// LANGUAGES
// ============================================================================




/**
 * Map Vista Language to our Language model
 */
const mapVistaLanguageToLanguage = (vistaLanguage: VistaLanguage) => {
  const externalId = vistaLanguage.ID || '';
  const fileName = vistaLanguage.FileName || 'Unknown';
  const ietfTag = vistaLanguage.IETFTag || null;

  return {
    language_external_id: externalId,
    language_file_name: fileName,
    language_ietf_tag: ietfTag,
    language_synced_at: new Date(),
  };
};

/**
 * Sync a single language from Vista API
 * 
 * @param vistaLanguage - Language data from Vista API
 * @returns Promise with synced language
 */
export const syncLanguageFromVista = async (vistaLanguage: VistaLanguage) => {
  return await transaction(async (tx) => {
    // Extract ID from OData format (ID field)
    const externalId = vistaLanguage.ID;
    
    if (!externalId) {
      throw new Error('Language ID is required');
    }

    const languageData = mapVistaLanguageToLanguage(vistaLanguage);

    // Check if language already exists (by externalId)
    const existing = await tx.m_language.findUnique({
      where: { language_external_id: externalId },
    });

    if (existing) {
      // Update existing language
      const updated = await tx.m_language.update({
        where: { language_id: existing.language_id },
        data: {
          language_file_name: languageData.language_file_name,
          language_ietf_tag: languageData.language_ietf_tag,
          language_synced_at: languageData.language_synced_at,
        },
      });
      logger.debug(`Updated language from Vista: ${externalId} - ${languageData.language_file_name}`);
      return { language: updated, action: 'updated' };
    }

    // Create new language
    const created = await tx.m_language.create({
      data: languageData,
    });
    logger.debug(`Created language from Vista: ${externalId} - ${languageData.language_file_name}`);
    return { language: created, action: 'created' };
  });
};

/**
 * Sync all languages from Vista API
 * 
 * @returns Promise with sync results
 */
export const syncAllLanguagesFromVista = async () => {
  try {
    logger.info('Starting Vista API languages sync...');

    // Fetch languages from Vista API
    const vistaLanguages = await vistaApiClient.getLanguages();
    
    // Export raw Vista API response to JSON for reference
    try {
      await exportVistaApiResponse('languages', vistaLanguages);
    } catch (exportError) {
      logger.warn('Failed to export Vista API languages response to JSON', { error: exportError });
      // Don't fail the sync if export fails
    }
    
    if (!vistaLanguages || vistaLanguages.length === 0) {
      logger.warn('No languages found in Vista API');
      return {
        total: 0,
        created: 0,
        updated: 0,
        errors: [],
      };
    }

    logger.info(`Found ${vistaLanguages.length} languages in Vista API`);

    const results = {
      total: vistaLanguages.length,
      created: 0,
      updated: 0,
      errors: [] as Array<{ languageId: string; error: string }>,
    };

    // Sync each language
    for (const vistaLanguage of vistaLanguages) {
      try {
        const result = await syncLanguageFromVista(vistaLanguage);
        if (result.action === 'created') {
          results.created++;
        } else {
          results.updated++;
        }
      } catch (error) {
        const languageId = vistaLanguage.ID || 'unknown';
        const errorInfo = getSafeErrorInfo(error);
        results.errors.push({ languageId, error: errorInfo.message });
        logger.error(`Failed to sync language ${languageId}`, { error: errorInfo.message, details: errorInfo.details });
      }
    }

    logger.info('Vista API languages sync completed', results);
    return results;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error('Failed to sync languages from Vista API', { error: errorInfo.message, details: errorInfo.details });
    throw new Error(`Failed to sync languages: ${errorInfo.message}`);
  }
};

/**
 * Sync a specific language by ID from Vista API
 * 
 * @param languageId - Language ID from Vista API
 * @returns Promise with synced language
 */
export const syncLanguageByIdFromVista = async (languageId: string) => {
  try {
    logger.info(`Fetching language ${languageId} from Vista API...`);

    // Fetch all languages and find the one with matching ID
    const vistaLanguages = await vistaApiClient.getLanguages();
    const vistaLanguage = vistaLanguages.find((l) => l.ID === languageId);
    
    if (!vistaLanguage) {
      throw new Error(`Language ${languageId} not found in Vista API`);
    }

    const result = await syncLanguageFromVista(vistaLanguage);
    logger.info(`Successfully synced language ${languageId}`, { action: result.action });
    return result;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error(`Failed to sync language ${languageId} from Vista API`, { error: errorInfo.message, details: errorInfo.details });
    throw error;
  }
};




// ============================================================================
// COUNTRIES
// ============================================================================




/**
 * Country name to ISO code mapping
 */
const getCountryISOCodes = (countryName: string): {
  isoCode?: string;
  isoCode3?: string;
  isoNumeric?: string;
  languageCode?: string;
} => {
  const countryMap: Record<string, { iso2: string; iso3: string; numeric: string; lang?: string }> = {
    'Afghan': { iso2: 'AF', iso3: 'AFG', numeric: '004', lang: 'ps' },
    'Albanian': { iso2: 'AL', iso3: 'ALB', numeric: '008', lang: 'sq' },
    'Algerian': { iso2: 'DZ', iso3: 'DZA', numeric: '012', lang: 'ar' },
    'American': { iso2: 'US', iso3: 'USA', numeric: '840', lang: 'en' },
    'Andorran': { iso2: 'AD', iso3: 'AND', numeric: '020', lang: 'ca' },
    'Angolan': { iso2: 'AO', iso3: 'AGO', numeric: '024', lang: 'pt' },
    'Antiguans': { iso2: 'AG', iso3: 'ATG', numeric: '028', lang: 'en' },
    'Argentinean': { iso2: 'AR', iso3: 'ARG', numeric: '032', lang: 'es' },
    'Armenian': { iso2: 'AM', iso3: 'ARM', numeric: '051', lang: 'hy' },
    'Australian': { iso2: 'AU', iso3: 'AUS', numeric: '036', lang: 'en' },
    'Austrian': { iso2: 'AT', iso3: 'AUT', numeric: '040', lang: 'de' },
    'Azerbaijani': { iso2: 'AZ', iso3: 'AZE', numeric: '031', lang: 'az' },
    'Bahamian': { iso2: 'BS', iso3: 'BHS', numeric: '044', lang: 'en' },
    'Bahraini': { iso2: 'BH', iso3: 'BHR', numeric: '048', lang: 'ar' },
    'Bangladeshi': { iso2: 'BD', iso3: 'BGD', numeric: '050', lang: 'bn' },
    'Barbadian': { iso2: 'BB', iso3: 'BRB', numeric: '052', lang: 'en' },
    'Barbudans': { iso2: 'AG', iso3: 'ATG', numeric: '028', lang: 'en' },
    'Batswana': { iso2: 'BW', iso3: 'BWA', numeric: '072', lang: 'en' },
    'Belarusian': { iso2: 'BY', iso3: 'BLR', numeric: '112', lang: 'be' },
    'Belgian': { iso2: 'BE', iso3: 'BEL', numeric: '112', lang: 'nl' },
    'Belizean': { iso2: 'BZ', iso3: 'BLZ', numeric: '084', lang: 'en' },
    'Beninese': { iso2: 'BJ', iso3: 'BEN', numeric: '204', lang: 'fr' },
    'Bhutanese': { iso2: 'BT', iso3: 'BTN', numeric: '064', lang: 'dz' },
    'Bolivian': { iso2: 'BO', iso3: 'BOL', numeric: '068', lang: 'es' },
    'Bosnian': { iso2: 'BA', iso3: 'BIH', numeric: '070', lang: 'bs' },
    'Brazilian': { iso2: 'BR', iso3: 'BRA', numeric: '076', lang: 'pt' },
    'British': { iso2: 'GB', iso3: 'GBR', numeric: '826', lang: 'en' },
    'Bruneian': { iso2: 'BN', iso3: 'BRN', numeric: '096', lang: 'ms' },
    'Bulgarian': { iso2: 'BG', iso3: 'BGR', numeric: '100', lang: 'bg' },
    'Burkinabe': { iso2: 'BF', iso3: 'BFA', numeric: '854', lang: 'fr' },
    'Burmese': { iso2: 'MM', iso3: 'MMR', numeric: '104', lang: 'my' },
    'Burundian': { iso2: 'BI', iso3: 'BDI', numeric: '108', lang: 'fr' },
    'Cambodian': { iso2: 'KH', iso3: 'KHM', numeric: '116', lang: 'km' },
    'Cameroonian': { iso2: 'CM', iso3: 'CMR', numeric: '120', lang: 'fr' },
    'Canadian': { iso2: 'CA', iso3: 'CAN', numeric: '124', lang: 'en' },
    'Cape Verdean': { iso2: 'CV', iso3: 'CPV', numeric: '132', lang: 'pt' },
    'CentralAfrican': { iso2: 'CF', iso3: 'CAF', numeric: '140', lang: 'fr' },
    'Chadian': { iso2: 'TD', iso3: 'TCD', numeric: '148', lang: 'fr' },
    'Chilean': { iso2: 'CL', iso3: 'CHL', numeric: '152', lang: 'es' },
    'Chinese': { iso2: 'CN', iso3: 'CHN', numeric: '156', lang: 'zh' },
    'Colombian': { iso2: 'CO', iso3: 'COL', numeric: '160', lang: 'es' },
    'Comoran': { iso2: 'KM', iso3: 'COM', numeric: '174', lang: 'ar' },
    'Congolese': { iso2: 'CD', iso3: 'COD', numeric: '180', lang: 'fr' },
    'Costa Rican': { iso2: 'CR', iso3: 'CRI', numeric: '188', lang: 'es' },
    'Croatian': { iso2: 'HR', iso3: 'HRV', numeric: '191', lang: 'hr' },
    'Cuban': { iso2: 'CU', iso3: 'CUB', numeric: '192', lang: 'es' },
    'Cypriot': { iso2: 'CY', iso3: 'CYP', numeric: '196', lang: 'el' },
    'Czech': { iso2: 'CZ', iso3: 'CZE', numeric: '203', lang: 'cs' },
    'Danish': { iso2: 'DK', iso3: 'DNK', numeric: '208', lang: 'da' },
    'Djibouti': { iso2: 'DJ', iso3: 'DJI', numeric: '262', lang: 'fr' },
    'Dominican': { iso2: 'DO', iso3: 'DOM', numeric: '214', lang: 'es' },
    'Dutch': { iso2: 'NL', iso3: 'NLD', numeric: '528', lang: 'nl' },
    'EastTimorese': { iso2: 'TL', iso3: 'TLS', numeric: '626', lang: 'pt' },
    'Ecuadorean': { iso2: 'EC', iso3: 'ECU', numeric: '218', lang: 'es' },
    'Egyptian': { iso2: 'EG', iso3: 'EGY', numeric: '818', lang: 'ar' },
    'Emirati': { iso2: 'AE', iso3: 'ARE', numeric: '784', lang: 'ar' },
    'EquatorialGuinean': { iso2: 'GQ', iso3: 'GNQ', numeric: '226', lang: 'es' },
    'Eritrean': { iso2: 'ER', iso3: 'ERI', numeric: '232', lang: 'ti' },
    'Estonian': { iso2: 'EE', iso3: 'EST', numeric: '233', lang: 'et' },
    'Ethiopian': { iso2: 'ET', iso3: 'ETH', numeric: '231', lang: 'am' },
    'Fijian': { iso2: 'FJ', iso3: 'FJI', numeric: '242', lang: 'en' },
    'Filipino': { iso2: 'PH', iso3: 'PHL', numeric: '608', lang: 'en' },
    'Finnish': { iso2: 'FI', iso3: 'FIN', numeric: '246', lang: 'fi' },
    'French': { iso2: 'FR', iso3: 'FRA', numeric: '250', lang: 'fr' },
    'Gabonese': { iso2: 'GA', iso3: 'GAB', numeric: '266', lang: 'fr' },
    'Gambian': { iso2: 'GM', iso3: 'GMB', numeric: '270', lang: 'en' },
    'Georgian': { iso2: 'GE', iso3: 'GEO', numeric: '268', lang: 'ka' },
    'German': { iso2: 'DE', iso3: 'DEU', numeric: '276', lang: 'de' },
    'Ghanaian': { iso2: 'GH', iso3: 'GHA', numeric: '288', lang: 'en' },
    'Greek': { iso2: 'GR', iso3: 'GRC', numeric: '300', lang: 'el' },
    'Grenadian': { iso2: 'GD', iso3: 'GRD', numeric: '308', lang: 'en' },
    'Guatemalan': { iso2: 'GT', iso3: 'GTM', numeric: '320', lang: 'es' },
    'Guinea-Bissauan': { iso2: 'GW', iso3: 'GNB', numeric: '624', lang: 'pt' },
    'Guinean': { iso2: 'GN', iso3: 'GIN', numeric: '324', lang: 'fr' },
    'Guyanese': { iso2: 'GY', iso3: 'GUY', numeric: '328', lang: 'en' },
    'Haitian': { iso2: 'HT', iso3: 'HTI', numeric: '332', lang: 'fr' },
    'Herzegovinian': { iso2: 'BA', iso3: 'BIH', numeric: '070', lang: 'bs' },
    'Honduran': { iso2: 'HN', iso3: 'HND', numeric: '340', lang: 'es' },
    'Hungarian': { iso2: 'HU', iso3: 'HUN', numeric: '348', lang: 'hu' },
    'Icelander': { iso2: 'IS', iso3: 'ISL', numeric: '352', lang: 'is' },
    'Indian': { iso2: 'IN', iso3: 'IND', numeric: '356', lang: 'hi' },
    'Indonesian': { iso2: 'ID', iso3: 'IDN', numeric: '360', lang: 'id' },
    'Iranian': { iso2: 'IR', iso3: 'IRN', numeric: '364', lang: 'fa' },
    'Iraqi': { iso2: 'IQ', iso3: 'IRQ', numeric: '368', lang: 'ar' },
    'Irish': { iso2: 'IE', iso3: 'IRL', numeric: '372', lang: 'en' },
    'Italian': { iso2: 'IT', iso3: 'ITA', numeric: '380', lang: 'it' },
    'Ivorian': { iso2: 'CI', iso3: 'CIV', numeric: '384', lang: 'fr' },
    'Jamaican': { iso2: 'JM', iso3: 'JAM', numeric: '388', lang: 'en' },
    'Japanese': { iso2: 'JP', iso3: 'JPN', numeric: '392', lang: 'ja' },
    'Jordanian': { iso2: 'JO', iso3: 'JOR', numeric: '400', lang: 'ar' },
    'Kazakhstani': { iso2: 'KZ', iso3: 'KAZ', numeric: '398', lang: 'kk' },
    'Kenyan': { iso2: 'KE', iso3: 'KEN', numeric: '404', lang: 'en' },
    'Kittian and Nevisian': { iso2: 'KN', iso3: 'KNA', numeric: '659', lang: 'en' },
    'Kuwaiti': { iso2: 'KW', iso3: 'KWT', numeric: '414', lang: 'ar' },
    'Kyrgyz': { iso2: 'KG', iso3: 'KGZ', numeric: '417', lang: 'ky' },
    'Laotian': { iso2: 'LA', iso3: 'LAO', numeric: '418', lang: 'lo' },
    'Latvian': { iso2: 'LV', iso3: 'LVA', numeric: '428', lang: 'lv' },
    'Lebanese': { iso2: 'LB', iso3: 'LBN', numeric: '422', lang: 'ar' },
    'Liberian': { iso2: 'LR', iso3: 'LBR', numeric: '430', lang: 'en' },
    'Libyan': { iso2: 'LY', iso3: 'LBY', numeric: '434', lang: 'ar' },
    'Liechtensteiner': { iso2: 'LI', iso3: 'LIE', numeric: '438', lang: 'de' },
    'Lithuanian': { iso2: 'LT', iso3: 'LTU', numeric: '440', lang: 'lt' },
    'Luxembourger': { iso2: 'LU', iso3: 'LUX', numeric: '442', lang: 'fr' },
    'Macedonian': { iso2: 'MK', iso3: 'MKD', numeric: '807', lang: 'mk' },
    'Malagasy': { iso2: 'MG', iso3: 'MDG', numeric: '450', lang: 'mg' },
    'Malawian': { iso2: 'MW', iso3: 'MWI', numeric: '454', lang: 'en' },
    'Malaysian': { iso2: 'MY', iso3: 'MYS', numeric: '458', lang: 'ms' },
    'Maldivan': { iso2: 'MV', iso3: 'MDV', numeric: '462', lang: 'dv' },
    'Malian': { iso2: 'ML', iso3: 'MLI', numeric: '466', lang: 'fr' },
    'Maltese': { iso2: 'MT', iso3: 'MLT', numeric: '470', lang: 'mt' },
    'Marshallese': { iso2: 'MH', iso3: 'MHL', numeric: '584', lang: 'en' },
    'Mauritanian': { iso2: 'MR', iso3: 'MRT', numeric: '478', lang: 'ar' },
    'Mauritian': { iso2: 'MU', iso3: 'MUS', numeric: '480', lang: 'en' },
    'Mexican': { iso2: 'MX', iso3: 'MEX', numeric: '484', lang: 'es' },
    'Micronesian': { iso2: 'FM', iso3: 'FSM', numeric: '583', lang: 'en' },
    'Moldovan': { iso2: 'MD', iso3: 'MDA', numeric: '498', lang: 'ro' },
    'Monacan': { iso2: 'MC', iso3: 'MCO', numeric: '492', lang: 'fr' },
    'Mongolian': { iso2: 'MN', iso3: 'MNG', numeric: '496', lang: 'mn' },
    'Moroccan': { iso2: 'MA', iso3: 'MAR', numeric: '504', lang: 'ar' },
    'Mosotho': { iso2: 'LS', iso3: 'LSO', numeric: '426', lang: 'st' },
    'Motswana': { iso2: 'BW', iso3: 'BWA', numeric: '072', lang: 'en' },
    'Mozambican': { iso2: 'MZ', iso3: 'MOZ', numeric: '508', lang: 'pt' },
    'Namibian': { iso2: 'NA', iso3: 'NAM', numeric: '516', lang: 'en' },
    'Nauruan': { iso2: 'NR', iso3: 'NRU', numeric: '520', lang: 'en' },
    'Nepalese': { iso2: 'NP', iso3: 'NPL', numeric: '524', lang: 'ne' },
    'New Zealander': { iso2: 'NZ', iso3: 'NZL', numeric: '554', lang: 'en' },
    'Nicaraguan': { iso2: 'NI', iso3: 'NIC', numeric: '558', lang: 'es' },
    'Nigerian': { iso2: 'NG', iso3: 'NGA', numeric: '566', lang: 'en' },
    'Ni-Vanuatu': { iso2: 'VU', iso3: 'VUT', numeric: '548', lang: 'bi' },
    'North Korean': { iso2: 'KP', iso3: 'PRK', numeric: '408', lang: 'ko' },
    'Northern Irish': { iso2: 'GB', iso3: 'GBR', numeric: '826', lang: 'en' },
    'Norwegian': { iso2: 'NO', iso3: 'NOR', numeric: '578', lang: 'no' },
    'Omani': { iso2: 'OM', iso3: 'OMN', numeric: '512', lang: 'ar' },
    'Pakistani': { iso2: 'PK', iso3: 'PAK', numeric: '586', lang: 'ur' },
    'Palauan': { iso2: 'PW', iso3: 'PLW', numeric: '585', lang: 'en' },
    'Palestine': { iso2: 'PS', iso3: 'PSE', numeric: '275', lang: 'ar' },
    'Panamanian': { iso2: 'PA', iso3: 'PAN', numeric: '591', lang: 'es' },
    'Papua New Guinean': { iso2: 'PG', iso3: 'PNG', numeric: '598', lang: 'en' },
    'Paraguayan': { iso2: 'PY', iso3: 'PRY', numeric: '600', lang: 'es' },
    'Peruvian': { iso2: 'PE', iso3: 'PER', numeric: '604', lang: 'es' },
    'Polish': { iso2: 'PL', iso3: 'POL', numeric: '616', lang: 'pl' },
    'Portuguese': { iso2: 'PT', iso3: 'PRT', numeric: '620', lang: 'pt' },
    'Qatari': { iso2: 'QA', iso3: 'QAT', numeric: '634', lang: 'ar' },
    'Romanian': { iso2: 'RO', iso3: 'ROU', numeric: '642', lang: 'ro' },
    'Russian': { iso2: 'RU', iso3: 'RUS', numeric: '643', lang: 'ru' },
    'Rwandan': { iso2: 'RW', iso3: 'RWA', numeric: '646', lang: 'rw' },
    'Saint Lucian': { iso2: 'LC', iso3: 'LCA', numeric: '662', lang: 'en' },
    'Salvadoran': { iso2: 'SV', iso3: 'SLV', numeric: '222', lang: 'es' },
    'Samoan': { iso2: 'WS', iso3: 'WSM', numeric: '882', lang: 'sm' },
    'San Marinese': { iso2: 'SM', iso3: 'SMR', numeric: '674', lang: 'it' },
    'Sao Tomean': { iso2: 'ST', iso3: 'STP', numeric: '678', lang: 'pt' },
    'Saudi': { iso2: 'SA', iso3: 'SAU', numeric: '682', lang: 'ar' },
    'Scottish': { iso2: 'GB', iso3: 'GBR', numeric: '826', lang: 'en' },
    'Senegalese': { iso2: 'SN', iso3: 'SEN', numeric: '686', lang: 'fr' },
    'Serbian': { iso2: 'RS', iso3: 'SRB', numeric: '688', lang: 'sr' },
    'Seychellois': { iso2: 'SC', iso3: 'SYC', numeric: '690', lang: 'en' },
    'Sierra Leonean': { iso2: 'SL', iso3: 'SLE', numeric: '690', lang: 'en' },
    'Singaporean': { iso2: 'SG', iso3: 'SGP', numeric: '702', lang: 'en' },
    'Slovakian': { iso2: 'SK', iso3: 'SVK', numeric: '703', lang: 'sk' },
    'Slovenian': { iso2: 'SI', iso3: 'SVN', numeric: '705', lang: 'sl' },
    'Solomon Islander': { iso2: 'SB', iso3: 'SLB', numeric: '090', lang: 'en' },
    'Somali': { iso2: 'SO', iso3: 'SOM', numeric: '706', lang: 'so' },
    'South African': { iso2: 'ZA', iso3: 'ZAF', numeric: '710', lang: 'en' },
    'South Korean': { iso2: 'KR', iso3: 'KOR', numeric: '410', lang: 'ko' },
    'Spanish': { iso2: 'ES', iso3: 'ESP', numeric: '724', lang: 'es' },
    'Sri Lankan': { iso2: 'LK', iso3: 'LKA', numeric: '144', lang: 'si' },
    'Sudanese': { iso2: 'SD', iso3: 'SDN', numeric: '729', lang: 'ar' },
    'Surinamer': { iso2: 'SR', iso3: 'SUR', numeric: '740', lang: 'nl' },
    'Swazi': { iso2: 'SZ', iso3: 'SWZ', numeric: '748', lang: 'en' },
    'Swedish': { iso2: 'SE', iso3: 'SWE', numeric: '752', lang: 'sv' },
    'Swiss': { iso2: 'CH', iso3: 'CHE', numeric: '756', lang: 'de' },
    'Syrian': { iso2: 'SY', iso3: 'SYR', numeric: '760', lang: 'ar' },
    'Taiwanese': { iso2: 'TW', iso3: 'TWN', numeric: '158', lang: 'zh' },
    'Tajik': { iso2: 'TJ', iso3: 'TJK', numeric: '762', lang: 'tg' },
    'Tanzanian': { iso2: 'TZ', iso3: 'TZA', numeric: '834', lang: 'sw' },
    'Thai': { iso2: 'TH', iso3: 'THA', numeric: '764', lang: 'th' },
    'Togolese': { iso2: 'TG', iso3: 'TGO', numeric: '768', lang: 'fr' },
    'Tongan': { iso2: 'TO', iso3: 'TON', numeric: '776', lang: 'to' },
    'Trinidadian or Tobagonian': { iso2: 'TT', iso3: 'TTO', numeric: '780', lang: 'en' },
    'Tunisian': { iso2: 'TN', iso3: 'TUN', numeric: '788', lang: 'ar' },
    'Turkish': { iso2: 'TR', iso3: 'TUR', numeric: '792', lang: 'tr' },
    'Tuvaluan': { iso2: 'TV', iso3: 'TUV', numeric: '798', lang: 'en' },
    'Ugandan': { iso2: 'UG', iso3: 'UGA', numeric: '800', lang: 'en' },
    'Ukrainian': { iso2: 'UA', iso3: 'UKR', numeric: '804', lang: 'uk' },
    'Uruguayan': { iso2: 'UY', iso3: 'URY', numeric: '807', lang: 'es' },
    'Uzbekistani': { iso2: 'UZ', iso3: 'UZB', numeric: '860', lang: 'uz' },
    'Venezuelan': { iso2: 'VE', iso3: 'VEN', numeric: '862', lang: 'es' },
    'Vietnamese': { iso2: 'VN', iso3: 'VNM', numeric: '704', lang: 'vi' },
    'Welsh': { iso2: 'GB', iso3: 'GBR', numeric: '826', lang: 'cy' },
    'Yemenite': { iso2: 'YE', iso3: 'YEM', numeric: '887', lang: 'ar' },
    'Zambian': { iso2: 'ZM', iso3: 'ZMB', numeric: '894', lang: 'en' },
    'Zimbabwean': { iso2: 'ZW', iso3: 'ZWE', numeric: '716', lang: 'en' },
  };

  const normalizedName = countryName.trim();
  const mapped = countryMap[normalizedName];
  
  if (mapped) {
    return {
      isoCode: mapped.iso2,
      isoCode3: mapped.iso3,
      isoNumeric: mapped.numeric,
      languageCode: mapped.lang,
    };
  }

  return {};
};

/**
 * Map Vista Preference to our Country model
 */
const mapVistaPreferenceToCountry = (vistaPreference: VistaPreference) => {
  const externalId = vistaPreference.ID || '';
  const name = vistaPreference.Name || 'Unknown';
  const nameAlt = vistaPreference.NameAlt || null;
  const preferenceTypeId = vistaPreference.PreferenceTypeId || '';

  let isoCode: string | null = null;
  let isoCode3: string | null = null;
  let isoNumeric: string | null = null;
  let languageCode: string | null = null;

  if (preferenceTypeId === '4' && name) {
    const isoCodes = getCountryISOCodes(name);
    isoCode = isoCodes.isoCode || null;
    isoCode3 = isoCodes.isoCode3 || null;
    isoNumeric = isoCodes.isoNumeric || null;
    languageCode = isoCodes.languageCode || null;
  }

  return {
    country_external_id: externalId,
    country_name: name,
    country_name_alt: nameAlt,
    country_preference_type_id: preferenceTypeId,
    country_iso_code: isoCode,
    country_iso_code3: isoCode3,
    country_iso_numeric: isoNumeric,
    country_country_code: isoCode,
    country_language_code: languageCode,
    country_synced_at: new Date(),
  };
};

/**
 * Sync a single country from Vista API
 * 
 * @param vistaPreference - Preference data from Vista API (PreferenceTypeId "4" for countries)
 * @returns Promise with synced country
 */
export const syncCountryFromVista = async (vistaPreference: VistaPreference) => {
  return await transaction(async (tx) => {
    // Extract ID from OData format (ID field)
    const externalId = vistaPreference.ID;
    
    if (!externalId) {
      throw new Error('Country ID is required');
    }

    const countryData = mapVistaPreferenceToCountry(vistaPreference);

    // Check if country already exists (by externalId)
    const existing = await tx.m_country.findUnique({
      where: { country_external_id: externalId },
    });

    if (existing) {
      // Update existing country
      const updated = await tx.m_country.update({
        where: { country_id: existing.country_id },
        data: {
          country_name: countryData.country_name,
          country_name_alt: countryData.country_name_alt,
          country_preference_type_id: countryData.country_preference_type_id,
          country_iso_code: countryData.country_iso_code,
          country_iso_code3: countryData.country_iso_code3,
          country_iso_numeric: countryData.country_iso_numeric,
          country_country_code: countryData.country_country_code,
          country_language_code: countryData.country_language_code,
          country_synced_at: countryData.country_synced_at,
        },
      });
      logger.debug(`Updated country from Vista: ${externalId} - ${countryData.country_name}`);
      return { country: updated, action: 'updated' };
    }

    // Create new country
    const created = await tx.m_country.create({
      data: countryData,
    });
    logger.debug(`Created country from Vista: ${externalId} - ${countryData.country_name}`);
    return { country: created, action: 'created' };
  });
};

/**
 * Sync all countries from Vista API (preferences with PreferenceTypeId "4")
 * 
 * @returns Promise with sync results
 */
export const syncAllCountriesFromVista = async () => {
  try {
    logger.info('Starting Vista API countries sync...');

    // Fetch countries from Vista API (PreferenceTypeId "4")
    const vistaPreferences = await vistaApiClient.getPreferences('4');
    
    // Export raw Vista API response to JSON for reference
    try {
      await exportVistaApiResponse('countries', vistaPreferences, { preferenceTypeId: '4' });
    } catch (exportError) {
      logger.warn('Failed to export Vista API countries response to JSON', { error: exportError });
      // Don't fail the sync if export fails
    }
    
    if (!vistaPreferences || vistaPreferences.length === 0) {
      logger.warn('No countries found in Vista API');
      return {
        total: 0,
        created: 0,
        updated: 0,
        errors: [],
      };
    }

    logger.info(`Found ${vistaPreferences.length} countries in Vista API`);

    const results = {
      total: vistaPreferences.length,
      created: 0,
      updated: 0,
      errors: [] as Array<{ countryId: string; error: string }>,
    };

    // Sync each country
    for (const vistaPreference of vistaPreferences) {
      try {
        const result = await syncCountryFromVista(vistaPreference);
        if (result.action === 'created') {
          results.created++;
        } else {
          results.updated++;
        }
      } catch (error) {
        const countryId = vistaPreference.ID || 'unknown';
        const errorInfo = getSafeErrorInfo(error);
        results.errors.push({ countryId, error: errorInfo.message });
        logger.error(`Failed to sync country ${countryId}`, { error: errorInfo.message, details: errorInfo.details });
      }
    }

    logger.info('Vista API countries sync completed', results);
    return results;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error('Failed to sync countries from Vista API', { error: errorInfo.message, details: errorInfo.details });
    throw new Error(`Failed to sync countries: ${errorInfo.message}`);
  }
};

/**
 * Sync a specific country by ID from Vista API
 * 
 * @param countryId - Country ID from Vista API
 * @returns Promise with synced country
 */
export const syncCountryByIdFromVista = async (countryId: string) => {
  try {
    logger.info(`Fetching country ${countryId} from Vista API...`);

    // Fetch all countries and find the one with matching ID
    const vistaPreferences = await vistaApiClient.getPreferences('4');
    const vistaPreference = vistaPreferences.find((p) => p.ID === countryId);
    
    if (!vistaPreference) {
      throw new Error(`Country ${countryId} not found in Vista API`);
    }

    const result = await syncCountryFromVista(vistaPreference);
    logger.info(`Successfully synced country ${countryId}`, { action: result.action });
    return result;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error(`Failed to sync country ${countryId} from Vista API`, { error: errorInfo.message, details: errorInfo.details });
    throw error;
  }
};




// ============================================================================
// CLIENTS
// ============================================================================




/**
 * Safely extract error information from Axios errors (avoids circular reference issues)
 */


/**
 * Sync all clients from Vista API (export to JSON only, no database storage)
 * 
 * @returns Promise with sync results
 */
export const syncAllClientsFromVista = async () => {
  try {
    logger.info('Starting Vista API clients sync...');

    // Fetch clients from Vista API
    const vistaClients = await vistaApiClient.getClients();
    
    // Export raw Vista API response to JSON for reference
    try {
      await exportVistaApiResponse('clients', vistaClients);
    } catch (exportError) {
      logger.warn('Failed to export Vista API clients response to JSON', { error: exportError });
      // Don't fail the sync if export fails
    }
    
    if (!vistaClients || vistaClients.length === 0) {
      logger.warn('No clients found in Vista API');
      return {
        total: 0,
        exported: 0,
        errors: [],
      };
    }

    logger.info(`Found ${vistaClients.length} clients in Vista API`);

    const results = {
      total: vistaClients.length,
      exported: vistaClients.length,
      errors: [] as Array<{ clientId: string; error: string }>,
    };

    logger.info('Vista API clients sync completed', results);
    return results;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error('Failed to sync clients from Vista API', { error: errorInfo.message, details: errorInfo.details });
    throw new Error(`Failed to sync clients: ${errorInfo.message}`);
  }
};




// ============================================================================
// CLUBS
// ============================================================================




/**
 * Safely extract error information from Axios errors (avoids circular reference issues)
 */


/**
 * Sync all clubs from Vista API (export to JSON only, no database storage)
 * 
 * @returns Promise with sync results
 */
export const syncAllClubsFromVista = async () => {
  try {
    logger.info('Starting Vista API clubs sync...');

    // Fetch clubs from Vista API
    const vistaClubs = await vistaApiClient.getClubs();
    
    // Export raw Vista API response to JSON for reference
    try {
      await exportVistaApiResponse('clubs', vistaClubs);
    } catch (exportError) {
      logger.warn('Failed to export Vista API clubs response to JSON', { error: exportError });
      // Don't fail the sync if export fails
    }
    
    if (!vistaClubs || vistaClubs.length === 0) {
      logger.warn('No clubs found in Vista API');
      return {
        total: 0,
        exported: 0,
        errors: [],
      };
    }

    logger.info(`Found ${vistaClubs.length} clubs in Vista API`);

    const results = {
      total: vistaClubs.length,
      exported: vistaClubs.length,
      errors: [] as Array<{ clubId: string; error: string }>,
    };

    logger.info('Vista API clubs sync completed', results);
    return results;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error('Failed to sync clubs from Vista API', { error: errorInfo.message, details: errorInfo.details });
    throw new Error(`Failed to sync clubs: ${errorInfo.message}`);
  }
};




// ============================================================================
// SCHEDULED FILMS
// ============================================================================




/**
 * Safely extract error information from Axios errors (avoids circular reference issues)
 */


/**
 * Map Vista Scheduled Film to our ScheduledFilm model
 */


/**
 * Sync a single scheduled film from Vista API
 * 
 * @param vistaScheduledFilm - Scheduled film data from Vista API
 * @returns Promise with synced scheduled film
 */


/**
 * Sync all scheduled films from Vista API
 * 
 * @param cinemaId - Optional cinema ID to filter scheduled films
 * @param filmId - Optional film ID to filter scheduled films
 * @returns Promise with sync results
 */
export const syncAllScheduledFilmsFromVista = async (cinemaId?: string, filmId?: string) => {
  try {
    logger.info('Starting Vista API scheduled films sync...', { cinemaId, filmId });

    // Fetch scheduled films from Vista API
    const vistaScheduledFilms = await vistaApiClient.getScheduledFilms(cinemaId, filmId);
    
    // Export raw Vista API response to JSON for reference
    // Note: Scheduled films are not stored in Prisma, only exported to JSON
    try {
      await exportVistaApiResponse('scheduled-films', vistaScheduledFilms, { cinemaId, filmId });
    } catch (exportError) {
      logger.warn('Failed to export Vista API scheduled films response to JSON', { error: exportError });
      // Don't fail the sync if export fails
    }
    
    if (!vistaScheduledFilms || vistaScheduledFilms.length === 0) {
      logger.warn('No scheduled films found in Vista API', { cinemaId, filmId });
      return {
        total: 0,
        exported: 0,
        errors: [],
      };
    }

    logger.info(`Found ${vistaScheduledFilms.length} scheduled films in Vista API`);

    const results = {
      total: vistaScheduledFilms.length,
      exported: vistaScheduledFilms.length,
      errors: [] as Array<{ scheduledFilmId: string; error: string }>,
    };

    logger.info('Vista API scheduled films sync completed', results);
    return results;
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error('Failed to sync scheduled films from Vista API', { error: errorInfo.message, details: errorInfo.details });
    throw new Error(`Failed to sync scheduled films: ${errorInfo.message}`);
  }
};

/**
 * Sync a specific scheduled film by ID from Vista API
 * 
 * @param scheduledFilmId - Scheduled film ID from Vista API (composite ID)
 * @returns Promise with synced scheduled film
 */
export const syncScheduledFilmByIdFromVista = async (scheduledFilmId: string) => {
  try {
    logger.info(`Fetching scheduled film ${scheduledFilmId} from Vista API...`);

    // Fetch all scheduled films and find the one with matching ID
    const vistaScheduledFilms = await vistaApiClient.getScheduledFilms();
    const vistaScheduledFilm = vistaScheduledFilms.find((sf) => sf.ID === scheduledFilmId);
    
    if (!vistaScheduledFilm) {
      throw new Error(`Scheduled film ${scheduledFilmId} not found in Vista API`);
    }

    // Export to JSON (scheduled films are not stored in Prisma)
    await exportVistaApiResponse('scheduled-films', [vistaScheduledFilm], { scheduledFilmId });

    logger.info(`Successfully synced scheduled film ${scheduledFilmId}`);
    return { scheduledFilm: vistaScheduledFilm, action: 'exported' };
  } catch (error) {
    const errorInfo = getSafeErrorInfo(error);
    logger.error(`Failed to sync scheduled film ${scheduledFilmId} from Vista API`, { error: errorInfo.message, details: errorInfo.details });
    throw error;
  }
};



