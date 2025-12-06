
import { Prisma } from '@prisma/client';
import { transaction } from './database.helper';
import logger from '../utils/logger';

export const logVistaFilm = async (vistaFilm: any) => {
  return await transaction(async (tx) => {
    const externalId = vistaFilm.ID || vistaFilm.filmId || vistaFilm.filmCode || vistaFilm.HOFilmCode || 'unknown';
    
    try {
      // Parse OpeningDate if it's a string
      let openingDate: Date | null = null;
      if (vistaFilm.OpeningDate) {
        const parsed = new Date(vistaFilm.OpeningDate);
        if (!isNaN(parsed.getTime())) {
          openingDate = parsed;
        }
      }

      // Check if log already exists for this sync time
      const existing = await tx.v_films.findFirst({
        where: {
          v_film_external_id: externalId,
          v_film_synced_at: {
            gte: new Date(Date.now() - 60000), // Within last minute (same sync batch)
          },
        },
        orderBy: {
          v_film_synced_at: 'desc',
        },
      });

      if (!existing) {
        const logged = await tx.v_films.create({
          data: {
            v_film_external_id: externalId,
            // Map all Vista API fields to individual columns
            v_film_id_field: vistaFilm.ID || null,
            v_film_short_code: vistaFilm.ShortCode || null,
            v_film_title: vistaFilm.Title || null,
            v_film_title_alt: vistaFilm.TitleAlt || null,
            v_film_rating: vistaFilm.Rating || null,
            v_film_rating_description: vistaFilm.RatingDescription || null,
            v_film_rating_alt: vistaFilm.RatingAlt || null,
            v_film_rating_description_alt: vistaFilm.RatingDescriptionAlt || null,
            v_film_synopsis: vistaFilm.Synopsis || null,
            v_film_synopsis_alt: vistaFilm.SynopsisAlt || null,
            v_film_short_synopsis: vistaFilm.ShortSynopsis || null,
            v_film_short_synopsis_alt: vistaFilm.ShortSynopsisAlt || null,
            v_film_ho_film_code: vistaFilm.HOFilmCode || null,
            v_film_corporate_film_id: vistaFilm.CorporateFilmId || null,
            v_film_run_time: vistaFilm.RunTime || null,
            v_film_opening_date: openingDate,
            v_film_graphic_url: vistaFilm.GraphicUrl || null,
            v_film_film_name_url: vistaFilm.FilmNameUrl || null,
            v_film_trailer_url: vistaFilm.TrailerUrl || null,
            v_film_website_url: vistaFilm.WebsiteUrl || null,
            v_film_is_coming_soon: vistaFilm.IsComingSoon ?? null,
            v_film_is_scheduled_at_cinema: vistaFilm.IsScheduledAtCinema ?? null,
            v_film_genre_id: vistaFilm.GenreId || null,
            v_film_genre_id2: vistaFilm.GenreId2 || null,
            v_film_genre_id3: vistaFilm.GenreId3 || null,
            v_film_edi_code: vistaFilm.EDICode || null,
            v_film_format_codes: vistaFilm.FormatCodes ? (vistaFilm.FormatCodes as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_film_twitter_tag: vistaFilm.TwitterTag || null,
            v_film_distributor_name: vistaFilm.DistributorName || null,
            v_film_government_code: vistaFilm.GovernmentCode || null,
            v_film_film_web_id: vistaFilm.FilmWebId || null,
            v_film_movie_xchange_code: vistaFilm.MovieXchangeCode || null,
            v_film_additional_urls: vistaFilm.AdditionalUrls ? (vistaFilm.AdditionalUrls as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_film_title_translations: vistaFilm.TitleTranslations ? (vistaFilm.TitleTranslations as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_film_short_synopsis_translations: vistaFilm.ShortSynopsisTranslations ? (vistaFilm.ShortSynopsisTranslations as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_film_rating_description_translations: vistaFilm.RatingDescriptionTranslations ? (vistaFilm.RatingDescriptionTranslations as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_film_synopsis_translations: vistaFilm.SynopsisTranslations ? (vistaFilm.SynopsisTranslations as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_film_customer_rating_statistics: vistaFilm.CustomerRatingStatistics ? (vistaFilm.CustomerRatingStatistics as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_film_customer_rating_trailer_statistics: vistaFilm.CustomerRatingTrailerStatistics ? (vistaFilm.CustomerRatingTrailerStatistics as Prisma.InputJsonValue) : Prisma.JsonNull,
            // Legacy fields
            v_film_film_id: vistaFilm.filmId || null,
            v_film_film_code: vistaFilm.filmCode || null,
            v_film_description: vistaFilm.description || null,
            v_film_synced_at: new Date(),
          },
        });
        logger.debug(`Logged Vista film to database: ${externalId}`, { 
          log_id: logged.v_film_id,
        });
        return logged;
      }
      
      return existing;
    } catch (error) {
      logger.warn(`Failed to log Vista film to database: ${externalId}`, { error });
      return null;
    }
  });
};

export const logVistaSession = async (vistaSession: any) => {
  return await transaction(async (tx) => {
    const externalId = vistaSession.ID || vistaSession.sessionId || 'unknown';
    
    try {
      // Parse dates
      let showtime: Date | null = null;
      if (vistaSession.Showtime) {
        const parsed = new Date(vistaSession.Showtime);
        if (!isNaN(parsed.getTime())) {
          showtime = parsed;
        }
      }
      
      let businessDate: Date | null = null;
      if (vistaSession.SessionBusinessDate) {
        const parsed = new Date(vistaSession.SessionBusinessDate);
        if (!isNaN(parsed.getTime())) {
          businessDate = parsed;
        }
      }

      const existing = await tx.v_sessions.findFirst({
        where: {
          v_session_external_id: externalId,
          v_session_synced_at: {
            gte: new Date(Date.now() - 60000), // Within last minute
          },
        },
        orderBy: {
          v_session_synced_at: 'desc',
        },
      });

      if (!existing) {
        const logged = await tx.v_sessions.create({
          data: {
            v_session_external_id: externalId,
            // Map all Vista API fields to individual columns
            v_session_id_field: vistaSession.ID || null,
            v_session_cinema_id: vistaSession.CinemaId || null,
            v_session_scheduled_film_id: vistaSession.ScheduledFilmId || null,
            v_session_session_id: vistaSession.SessionId || null,
            v_session_showtime: showtime,
            v_session_seats_available: vistaSession.SeatsAvailable ?? null,
            v_session_screen_name: vistaSession.ScreenName || null,
            v_session_screen_name_alt: vistaSession.ScreenNameAlt || null,
            v_session_screen_number: vistaSession.ScreenNumber ?? null,
            v_session_format_code: vistaSession.FormatCode || null,
            v_session_format_hopk: vistaSession.FormatHOPK || null,
            v_session_area_category_codes: vistaSession.AreaCategoryCodes ? (vistaSession.AreaCategoryCodes as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_session_price_group_code: vistaSession.PriceGroupCode || null,
            v_session_minimum_ticket_price_in_cents: vistaSession.MinimumTicketPriceInCents ?? null,
            v_session_is_allocated_seating: vistaSession.IsAllocatedSeating ?? null,
            v_session_allow_child_admits: vistaSession.AllowChildAdmits ?? null,
            v_session_allow_complimentary_tickets: vistaSession.AllowComplimentaryTickets ?? null,
            v_session_allow_ticket_sales: vistaSession.AllowTicketSales ?? null,
            v_session_event_id: vistaSession.EventId || null,
            v_session_global_event_id: vistaSession.GlobalEventId || null,
            v_session_cinema_operator_code: vistaSession.CinemaOperatorCode || null,
            v_session_sales_channels: vistaSession.SalesChannels || null,
            v_session_attributes_names: vistaSession.SessionAttributesNames ? (vistaSession.SessionAttributesNames as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_session_concept_attributes_names: vistaSession.ConceptAttributesNames ? (vistaSession.ConceptAttributesNames as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_session_has_dynamically_priced_tickets_available: vistaSession.HasDynamicallyPricedTicketsAvailable ?? null,
            v_session_play_through_id: vistaSession.PlayThroughId || null,
            v_session_business_date: businessDate,
            v_session_display_priority: vistaSession.SessionDisplayPriority ?? null,
            v_session_group_sessions_by_attribute: vistaSession.GroupSessionsByAttribute ?? null,
            v_session_soldout_status: vistaSession.SoldoutStatus ?? null,
            v_session_type_code: vistaSession.TypeCode || null,
            v_session_in_seat_delivery_fee: vistaSession.InSeatDeliveryFee ?? null,
            // Legacy fields
            v_session_film_id: vistaSession.filmId || null,
            v_session_film_code: vistaSession.filmCode || null,
            v_session_site_id: vistaSession.siteId || null,
            v_session_total_seats: vistaSession.totalSeats ?? null,
            v_session_price: vistaSession.price ?? null,
            v_session_language: vistaSession.language || null,
            v_session_format: vistaSession.format || null,
            v_session_synced_at: new Date(),
          },
        });
        logger.debug(`Logged Vista session to database: ${externalId}`, { 
          log_id: logged.v_session_id,
        });
        return logged;
      }
      
      return existing;
    } catch (error) {
      logger.warn(`Failed to log Vista session to database: ${externalId}`, { error });
      return null;
    }
  });
};

export const logVistaCinema = async (vistaCinema: any) => {
  return await transaction(async (tx) => {
    const externalId = vistaCinema.ID || vistaCinema.siteId || vistaCinema.cinemaId || 'unknown';
    
    try {
      const existing = await tx.v_cinemas.findFirst({
        where: {
          v_cinema_external_id: externalId,
          v_cinema_synced_at: {
            gte: new Date(Date.now() - 60000), // Within last minute
          },
        },
        orderBy: {
          v_cinema_synced_at: 'desc',
        },
      });

      if (!existing) {
        const logged = await tx.v_cinemas.create({
          data: {
            v_cinema_external_id: externalId,
            // Map all Vista API fields to individual columns
            v_cinema_id_field: vistaCinema.ID || null,
            v_cinema_cinema_national_id: vistaCinema.CinemaNationalId || null,
            v_cinema_name: vistaCinema.Name || null,
            v_cinema_name_alt: vistaCinema.NameAlt || null,
            v_cinema_phone_number: vistaCinema.PhoneNumber || null,
            v_cinema_email_address: vistaCinema.EmailAddress || null,
            v_cinema_address1: vistaCinema.Address1 || null,
            v_cinema_address2: vistaCinema.Address2 || null,
            v_cinema_city: vistaCinema.City || null,
            v_cinema_latitude: vistaCinema.Latitude ?? null,
            v_cinema_longitude: vistaCinema.Longitude ?? null,
            v_cinema_parking_info: vistaCinema.ParkingInfo || null,
            v_cinema_loyalty_code: vistaCinema.LoyaltyCode || null,
            v_cinema_is_gift_store: vistaCinema.IsGiftStore ?? null,
            v_cinema_description: vistaCinema.Description || null,
            v_cinema_description_alt: vistaCinema.DescriptionAlt || null,
            v_cinema_public_transport: vistaCinema.PublicTransport || null,
            v_cinema_currency_code: vistaCinema.CurrencyCode || null,
            v_cinema_allow_print_at_home_bookings: vistaCinema.AllowPrintAtHomeBookings ?? null,
            v_cinema_allow_online_voucher_validation: vistaCinema.AllowOnlineVoucherValidation ?? null,
            v_cinema_display_sofa_seats: vistaCinema.DisplaySofaSeats ?? null,
            v_cinema_time_zone_id: vistaCinema.TimeZoneId || null,
            v_cinema_hopk: vistaCinema.HOPK || null,
            v_cinema_name_translations: vistaCinema.NameTranslations ? (vistaCinema.NameTranslations as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_cinema_description_translations: vistaCinema.DescriptionTranslations ? (vistaCinema.DescriptionTranslations as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_cinema_parking_info_translations: vistaCinema.ParkingInfoTranslations ? (vistaCinema.ParkingInfoTranslations as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_cinema_public_transport_translations: vistaCinema.PublicTransportTranslations ? (vistaCinema.PublicTransportTranslations as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_cinema_tips_compulsory: vistaCinema.TipsCompulsory ?? null,
            v_cinema_tip_percentages: vistaCinema.TipPercentages || null,
            v_cinema_server_name: vistaCinema.ServerName || null,
            v_cinema_is_in_touch_enabled: vistaCinema.IsInTouchEnabled ?? null,
            v_cinema_is_get_help_enabled: vistaCinema.IsGetHelpEnabled ?? null,
            v_cinema_primary_data_language: vistaCinema.PrimaryDataLanguage || null,
            v_cinema_alternate_data_language1: vistaCinema.AlternateDataLanguage1 || null,
            v_cinema_alternate_data_language2: vistaCinema.AlternateDataLanguage2 || null,
            v_cinema_alternate_data_language3: vistaCinema.AlternateDataLanguage3 || null,
            v_cinema_has_concessions: vistaCinema.HasConcessions ?? null,
            // Legacy fields
            v_cinema_site_id: vistaCinema.siteId || null,
            v_cinema_capacity: vistaCinema.capacity ? (typeof vistaCinema.capacity === 'string' ? parseInt(vistaCinema.capacity, 10) : vistaCinema.capacity) : null,
            v_cinema_facilities: vistaCinema.facilities ? (vistaCinema.facilities as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_cinema_synced_at: new Date(),
          },
        });
        logger.debug(`Logged Vista cinema to database: ${externalId}`, { 
          log_id: logged.v_cinema_id,
        });
        return logged;
      }
      
      return existing;
    } catch (error) {
      logger.warn(`Failed to log Vista cinema to database: ${externalId}`, { error });
      return null;
    }
  });
};

export const logVistaClient = async (vistaClient: any) => {
  return await transaction(async (tx) => {
    const externalId = vistaClient.ID || vistaClient.clientId || 'unknown';
    
    try {
      const existing = await tx.v_clients.findFirst({
        where: {
          v_client_external_id: externalId,
          v_client_synced_at: {
            gte: new Date(Date.now() - 60000), // Within last minute
          },
        },
        orderBy: {
          v_client_synced_at: 'desc',
        },
      });

      if (!existing) {
        const logged = await tx.v_clients.create({
          data: {
            v_client_external_id: externalId,
            // Map all Vista API fields to individual columns
            v_client_id_field: vistaClient.ID || null,
            v_client_client_class: vistaClient.ClientClass || null,
            v_client_workstation_code: vistaClient.WorkstationCode || null,
            v_client_synced_at: new Date(),
          },
        });
        logger.debug(`Logged Vista client to database: ${externalId}`, { 
          log_id: logged.v_client_id,
        });
        return logged;
      }
      
      return existing;
    } catch (error) {
      logger.warn(`Failed to log Vista client to database: ${externalId}`, { error });
      return null;
    }
  });
};

export const logVistaClub = async (vistaClub: any) => {
  return await transaction(async (tx) => {
    const externalId = vistaClub.ID || vistaClub.clubId || 'unknown';
    
    try {
      const existing = await tx.v_clubs.findFirst({
        where: {
          v_club_external_id: externalId,
          v_club_synced_at: {
            gte: new Date(Date.now() - 60000), // Within last minute
          },
        },
        orderBy: {
          v_club_synced_at: 'desc',
        },
      });

      if (!existing) {
        const logged = await tx.v_clubs.create({
          data: {
            v_club_external_id: externalId,
            // Map all Vista API fields to individual columns
            v_club_id_field: vistaClub.ID || null,
            v_club_name: vistaClub.Name || null,
            v_club_name_alt: vistaClub.NameAlt || null,
            v_club_primary_language_tag: vistaClub.PrimaryLanguageTag || null,
            v_club_levels: vistaClub.Levels ? (vistaClub.Levels as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_club_name_translations: vistaClub.NameTranslations ? (vistaClub.NameTranslations as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_club_synced_at: new Date(),
          },
        });
        logger.debug(`Logged Vista club to database: ${externalId}`, { 
          log_id: logged.v_club_id,
        });
        return logged;
      }
      
      return existing;
    } catch (error) {
      logger.warn(`Failed to log Vista club to database: ${externalId}`, { error });
      return null;
    }
  });
};

export const logVistaFilmGenre = async (vistaFilmGenre: any) => {
  return await transaction(async (tx) => {
    const externalId = vistaFilmGenre.ID || vistaFilmGenre.genreId || 'unknown';
    
    try {
      const existing = await tx.v_film_genres.findFirst({
        where: {
          v_film_genre_external_id: externalId,
          v_film_genre_synced_at: {
            gte: new Date(Date.now() - 60000), // Within last minute
          },
        },
        orderBy: {
          v_film_genre_synced_at: 'desc',
        },
      });

      if (!existing) {
        const logged = await tx.v_film_genres.create({
          data: {
            v_film_genre_external_id: externalId,
            // Map all Vista API fields to individual columns
            v_film_genre_id_field: vistaFilmGenre.ID || null,
            v_film_genre_name: vistaFilmGenre.Name || null,
            v_film_genre_description: vistaFilmGenre.Description || null,
            v_film_genre_name_translations: vistaFilmGenre.NameTranslations ? (vistaFilmGenre.NameTranslations as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_film_genre_description_translations: vistaFilmGenre.DescriptionTranslations ? (vistaFilmGenre.DescriptionTranslations as Prisma.InputJsonValue) : Prisma.JsonNull,
            v_film_genre_synced_at: new Date(),
          },
        });
        logger.debug(`Logged Vista film genre to database: ${externalId}`, { 
          log_id: logged.v_film_genre_id,
        });
        return logged;
      }
      
      return existing;
    } catch (error) {
      logger.warn(`Failed to log Vista film genre to database: ${externalId}`, { error });
      return null;
    }
  });
};

export const logVistaLanguage = async (vistaLanguage: any) => {
  return await transaction(async (tx) => {
    const externalId = vistaLanguage.ID || vistaLanguage.languageId || 'unknown';
    
    try {
      const existing = await tx.v_languages.findFirst({
        where: {
          v_language_external_id: externalId,
          v_language_synced_at: {
            gte: new Date(Date.now() - 60000), // Within last minute
          },
        },
        orderBy: {
          v_language_synced_at: 'desc',
        },
      });

      if (!existing) {
        const logged = await tx.v_languages.create({
          data: {
            v_language_external_id: externalId,
            // Map all Vista API fields to individual columns
            v_language_id_field: vistaLanguage.ID || null,
            v_language_file_name: vistaLanguage.FileName || null,
            v_language_ietf_tag: vistaLanguage.IETFTag || null,
            v_language_synced_at: new Date(),
          },
        });
        logger.debug(`Logged Vista language to database: ${externalId}`, { 
          log_id: logged.v_language_id,
        });
        return logged;
      }
      
      return existing;
    } catch (error) {
      logger.warn(`Failed to log Vista language to database: ${externalId}`, { error });
      return null;
    }
  });
};

export const logVistaCountry = async (vistaCountry: any) => {
  return await transaction(async (tx) => {
    const externalId = vistaCountry.ID || vistaCountry.countryId || 'unknown';
    
    try {
      const existing = await tx.v_countries.findFirst({
        where: {
          v_country_external_id: externalId,
          v_country_synced_at: {
            gte: new Date(Date.now() - 60000), // Within last minute
          },
        },
        orderBy: {
          v_country_synced_at: 'desc',
        },
      });

      if (!existing) {
        const logged = await tx.v_countries.create({
          data: {
            v_country_external_id: externalId,
            // Map all Vista API fields to individual columns
            v_country_id_field: vistaCountry.ID || null,
            v_country_name: vistaCountry.Name || null,
            v_country_name_alt: vistaCountry.NameAlt || null,
            v_country_preference_type_id: vistaCountry.PreferenceTypeId || null,
            v_country_synced_at: new Date(),
          },
        });
        logger.debug(`Logged Vista country to database: ${externalId}`, { 
          log_id: logged.v_country_id,
        });
        return logged;
      }
      
      return existing;
    } catch (error) {
      logger.warn(`Failed to log Vista country to database: ${externalId}`, { error });
      return null;
    }
  });
};

