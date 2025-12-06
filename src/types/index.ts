/**
 * Type Definitions
 * 
 * This file contains all TypeScript type definitions used across the application.
 * Centralizing types here makes it easier to maintain and ensures consistency.
 */

import { Request, Response, NextFunction } from 'express';

/**
 * Custom Express Request interface with optional user property
 * Useful for authentication middleware
 */
export interface CustomRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

/**
 * API Response wrapper for consistent response structure
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  timestamp: string;
}

/**
 * Pagination parameters for list endpoints
 */
export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}

/**
 * Paginated response wrapper
 */
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Rating data structure (m_rating table)
 */
export interface Rating {
  rating_id: string;
  rating_external_id?: string;
  rating_code: string; // e.g., "PG", "PG13", "18+", "R"
  rating_name: string; // Full name
  rating_description?: string;
  rating_min_age?: number;
  rating_synced_at: string;
  rating_created_at: string;
  rating_updated_at: string;
}

/**
 * Movie data structure (m_movie table)
 */
export interface Movie {
  movie_id: string;
  movie_title: string;
  movie_title_alt?: string | null;
  movie_description?: string | null;
  movie_short_synopsis?: string | null;
  movie_synopsis_alt?: string | null;
  movie_release_date: string | Date;
  movie_duration: number; // in minutes
  fk_rating_id?: string | null; // Foreign key to rating table
  movie_rating_description?: string | null;
  movie_rating_numeric?: number | null; // Parsed numeric rating if available
  fk_language_id?: string | null; // Primary language foreign key
  movie_poster_url?: string | null;
  movie_trailer_url?: string | null;
  movie_website_url?: string | null;
  movie_film_name_url?: string | null;
  movie_external_id?: string | null; // ID from external API (e.g., TMDB)
  movie_short_code?: string | null;
  movie_ho_film_code?: string | null;
  movie_corporate_film_id?: string | null;
  movie_edi_code?: string | null;
  movie_format_codes?: string[];
  movie_twitter_tag?: string | null;
  movie_distributor_name?: string | null;
  movie_government_code?: string | null;
  movie_film_web_id?: string | null;
  movie_movie_xchange_code?: string | null;
  movie_is_coming_soon?: boolean;
  movie_is_scheduled_at_cinema?: boolean;
  // Customer rating statistics (individual columns, not JSON)
  movie_customer_rating_count?: number; // RatingCount
  movie_customer_rating_average_score?: number | null; // AverageScore
  // Customer trailer rating statistics (individual columns, not JSON)
  movie_customer_trailer_rating_count?: number; // RatingCount
  movie_customer_trailer_rating_liked_count?: number; // RatingCountLiked
  movie_synced_at: string | Date;
  movie_created_at: string | Date;
  movie_updated_at: string | Date;
  // Relations (when populated)
  rating?: Rating | null;
  language?: Language | null;  // Primary language
  genres?: Array<{ genre: FilmGenre }> | null;  // Multiple genres via relation table (wrapped in junction table structure)
  languages?: Language[] | null;  // Additional languages via relation table
  countries?: Country[] | null;  // Countries where movie is available via relation table
}

/**
 * Movie-Genre Relation (r_movie_genre table)
 * Many-to-many relationship: A movie can have multiple genres
 */
export interface MovieGenre {
  movie_genre_id: string;
  fk_movie_id: string;
  fk_genre_id: string;
  movie_genre_created_at: string;
  // Relations (when populated)
  movie?: Movie;
  genre?: FilmGenre;
}

/**
 * Movie-Language Relation (r_movie_language table)
 * Many-to-many relationship: A movie can be available in multiple languages
 */
export interface MovieLanguage {
  movie_language_id: string;
  fk_movie_id: string;
  fk_language_id: string;
  movie_language_created_at: string;
  // Relations (when populated)
  movie?: Movie;
  language?: Language;
}

/**
 * Movie-Country Relation (r_movie_country table)
 * Many-to-many relationship: A movie can be available in multiple countries
 */
export interface MovieCountry {
  movie_country_id: string;
  fk_movie_id: string;
  fk_country_id: string;
  movie_country_created_at: string;
  // Relations (when populated)
  movie?: Movie;
  country?: Country;
}

/**
 * Cinema/Screen data structure (m_cinema table)
 */
export interface Cinema {
  cinema_id: string;
  cinema_name: string;
  cinema_name_alt?: string;
  cinema_address: string;
  cinema_address2?: string;
  cinema_city: string;
  cinema_capacity: number;
  cinema_facilities: string[];
  cinema_external_id?: string;
  cinema_national_id?: string;
  cinema_phone_number?: string;
  cinema_email_address?: string;
  cinema_latitude?: number;
  cinema_longitude?: number;
  cinema_parking_info?: string;
  cinema_public_transport?: string;
  cinema_loyalty_code?: string;
  cinema_description?: string;
  cinema_description_alt?: string;
  cinema_currency_code?: string;
  cinema_time_zone_id?: string;
  cinema_hopk?: string;
  cinema_is_gift_store?: boolean;
  cinema_has_concessions?: boolean;
  cinema_allow_print_at_home_bookings?: boolean;
  cinema_allow_online_voucher_validation?: boolean;
  cinema_display_sofa_seats?: boolean;
  cinema_tips_compulsory?: boolean;
  cinema_tip_percentages?: string;
  cinema_server_name?: string;
  cinema_is_in_touch_enabled?: boolean;
  cinema_is_get_help_enabled?: boolean;
  cinema_primary_data_language?: string;
  cinema_alternate_data_language1?: string;
  cinema_alternate_data_language2?: string;
  cinema_alternate_data_language3?: string;
  cinema_synced_at: string;
  cinema_created_at: string;
  cinema_updated_at: string;
}

/**
 * Schedule/Showtime data structure (m_session table)
 */
export interface Schedule {
  session_id: string;
  fk_movie_id: string;
  fk_cinema_id: string;
  session_external_id?: string; // Composite ID from Vista API (e.g., "0018-261828")
  session_vista_session_id?: string; // Session ID from Vista API (e.g., "261828")
  session_show_time: string; // ISO 8601 format
  session_available_seats: number;
  session_price: number;
  session_language?: string;
  session_format?: string; // 2D, 3D, IMAX, etc.
  session_format_hopk?: string;
  session_screen_name?: string;
  session_screen_name_alt?: string;
  session_screen_number?: number;
  session_area_category_codes?: string[];
  session_price_group_code?: string;
  session_is_allocated_seating?: boolean;
  session_allow_child_admits?: boolean;
  session_allow_complimentary_tickets?: boolean;
  session_allow_ticket_sales?: boolean;
  session_event_id?: string;
  session_global_event_id?: string;
  session_cinema_operator_code?: string;
  session_sales_channels?: string; // Semicolon-separated string
  session_attributes_names?: string[];
  session_concept_attributes_names?: string[];
  session_has_dynamically_priced_tickets_available?: boolean;
  session_play_through_id?: string;
  session_business_date?: string; // ISO 8601 format
  session_display_priority?: number;
  session_group_sessions_by_attribute?: boolean;
  session_soldout_status?: number;
  session_type_code?: string;
  session_in_seat_delivery_fee?: number;
  session_synced_at: string;
  session_created_at: string;
  session_updated_at: string;
}

/**
 * Film Genre data structure (m_genre table)
 */
export interface FilmGenre {
  genre_id: string;
  genre_external_id: string;
  genre_name: string;
  genre_description?: string;
  genre_synced_at: string;
  genre_created_at: string;
  genre_updated_at: string;
}

/**
 * Language data structure (m_language table)
 */
export interface Language {
  language_id: string;
  language_external_id: string;
  language_file_name: string;
  language_ietf_tag?: string;
  language_synced_at: string;
  language_created_at: string;
  language_updated_at: string;
}

/**
 * Country data structure (m_country table)
 */
export interface Country {
  country_id: string;
  country_external_id: string;
  country_name: string;
  country_name_alt?: string;
  country_preference_type_id: string;
  country_iso_code?: string;
  country_iso_code3?: string;
  country_iso_numeric?: string;
  country_country_code?: string;
  country_language_code?: string;
  country_synced_at: string;
  country_created_at: string;
  country_updated_at: string;
}

/**
 * Sync status for data synchronization operations
 */
export interface SyncStatus {
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  lastSyncAt?: string;
  recordsSynced?: number;
  error?: string;
}

/**
 * Error response structure
 */
export interface ErrorResponse {
  success: false;
  message: string;
  error: string;
  statusCode: number;
  timestamp: string;
  path?: string;
}

/**
 * Middleware function type
 */
export type Middleware = (
  req: CustomRequest,
  res: Response,
  next: NextFunction
) => void | Promise<void>;

/**
 * Controller function type
 */
export type Controller = (
  req: CustomRequest,
  res: Response,
  next: NextFunction
) => Promise<void>;

/**
 * Service function type
 */
export type ServiceFunction<T = unknown> = (...args: unknown[]) => Promise<T>;

/**
 * Vista API - Film data structure (from OData API)
 */
export interface VistaFilm {
  // OData response fields
  ID?: string;
  ShortCode?: string;
  Title?: string;
  TitleAlt?: string;
  Rating?: string;
  RatingDescription?: string;
  RatingAlt?: string;
  RatingDescriptionAlt?: string;
  Synopsis?: string | null;
  SynopsisAlt?: string;
  ShortSynopsis?: string | null;
  ShortSynopsisAlt?: string | null;
  HOFilmCode?: string;
  CorporateFilmId?: string | null;
  RunTime?: number; // Duration in minutes
  OpeningDate?: string | null; // ISO date string
  GraphicUrl?: string;
  FilmNameUrl?: string;
  TrailerUrl?: string;
  WebsiteUrl?: string;
  IsComingSoon?: boolean;
  IsScheduledAtCinema?: boolean;
  GenreId?: string;
  GenreId2?: string | null;
  GenreId3?: string | null;
  EDICode?: string | null;
  FormatCodes?: string[];
  TwitterTag?: string;
  DistributorName?: string;
  GovernmentCode?: string | null;
  FilmWebId?: string | null;
  MovieXchangeCode?: string | null;
  AdditionalUrls?: string[];
  TitleTranslations?: any[];
  ShortSynopsisTranslations?: any[];
  RatingDescriptionTranslations?: any[];
  SynopsisTranslations?: any[];
  CustomerRatingStatistics?: {
    RatingCount?: number;
    AverageScore?: number | null;
  };
  CustomerRatingTrailerStatistics?: {
    RatingCount?: number;
    RatingCountLiked?: number;
  };
  // Legacy fields for backward compatibility
  filmId?: string;
  filmCode?: string;
  title?: string;
  description?: string;
  releaseDate?: string;
  duration?: number;
  rating?: string;
  genre?: string[] | string;
  posterUrl?: string;
  trailerUrl?: string;
  [key: string]: any; // Allow additional fields
}

/**
 * Vista API - Session/Showtime data structure (from OData API)
 */
export interface VistaSession {
  // OData response fields
  ID?: string; // Composite ID like "0018-261828"
  CinemaId?: string; // Cinema ID like "0018"
  ScheduledFilmId?: string; // Film ID like "HO00006437"
  SessionId?: string; // Session ID like "261828"
  Showtime?: string; // ISO date string like "2025-12-05T14:15:00"
  SeatsAvailable?: number; // Available seats count
  ScreenName?: string; // Screen name like "4"
  ScreenNameAlt?: string;
  ScreenNumber?: number; // Screen number
  FormatCode?: string; // Format code like "0000000001"
  FormatHOPK?: string;
  AreaCategoryCodes?: string[]; // Array of area category codes
  PriceGroupCode?: string; // Price group code
  MinimumTicketPriceInCents?: number | null; // Minimum ticket price in cents
  IsAllocatedSeating?: boolean;
  AllowChildAdmits?: boolean;
  AllowComplimentaryTickets?: boolean;
  AllowTicketSales?: boolean;
  EventId?: string;
  GlobalEventId?: string | null;
  CinemaOperatorCode?: string;
  SalesChannels?: string; // Semicolon-separated string
  SessionAttributesNames?: string[];
  ConceptAttributesNames?: string[];
  HasDynamicallyPricedTicketsAvailable?: boolean;
  PlayThroughId?: string | null;
  SessionBusinessDate?: string; // ISO date string
  SessionDisplayPriority?: number;
  GroupSessionsByAttribute?: boolean;
  SoldoutStatus?: number;
  TypeCode?: string;
  InSeatDeliveryFee?: number | null;
  // Legacy fields for backward compatibility
  sessionId?: string;
  filmId?: string;
  filmCode?: string;
  siteId?: string;
  cinemaId?: string;
  showTime?: string;
  availableSeats?: number;
  totalSeats?: number;
  price?: number;
  language?: string;
  format?: string;
  [key: string]: any; // Allow additional fields
}

/**
 * Vista API - Site/Cinema data structure (from OData API)
 */
export interface VistaCinema {
  // OData response fields
  ID?: string;
  CinemaNationalId?: string | null;
  Name?: string;
  NameAlt?: string;
  PhoneNumber?: string;
  EmailAddress?: string;
  Address1?: string;
  Address2?: string;
  City?: string;
  Latitude?: number | null;
  Longitude?: number | null;
  ParkingInfo?: string;
  LoyaltyCode?: string;
  IsGiftStore?: boolean;
  Description?: string;
  DescriptionAlt?: string | null;
  PublicTransport?: string;
  CurrencyCode?: string | null;
  AllowPrintAtHomeBookings?: boolean;
  AllowOnlineVoucherValidation?: boolean;
  DisplaySofaSeats?: boolean;
  TimeZoneId?: string;
  HOPK?: string;
  NameTranslations?: any[];
  DescriptionTranslations?: any[];
  ParkingInfoTranslations?: any[];
  PublicTransportTranslations?: any[];
  TipsCompulsory?: boolean;
  TipPercentages?: string;
  ServerName?: string | null;
  IsInTouchEnabled?: boolean;
  IsGetHelpEnabled?: boolean;
  PrimaryDataLanguage?: string | null;
  AlternateDataLanguage1?: string | null;
  AlternateDataLanguage2?: string | null;
  AlternateDataLanguage3?: string | null;
  HasConcessions?: boolean;
  // Legacy fields for backward compatibility
  siteId?: string;
  cinemaId?: string;
  name?: string;
  address?: string;
  city?: string;
  capacity?: number | string;
  facilities?: string[] | string;
  [key: string]: any;
}

/**
 * Vista API - Client data structure (from OData API)
 */
export interface VistaClient {
  // OData response fields
  ID?: string; // Client ID (IP address or identifier)
  ClientClass?: string; // Client class like "WWW", "CALL", "POS", "RSP", "CELL", "KIOSK"
  WorkstationCode?: string; // Workstation code like "WEBSERVER", "ELAN-WB1", "POS", etc.
  [key: string]: any; // Allow additional fields
}

/**
 * Vista API - Club Level data structure (nested in Clubs)
 */
export interface VistaClubLevel {
  Id?: number;
  Name?: string;
  [key: string]: any;
}

/**
 * Vista API - Club data structure (from OData API)
 */
export interface VistaClub {
  // OData response fields
  ID?: string; // Club ID
  Name?: string; // Club name like "PREMIER CLUB"
  NameAlt?: string | null; // Alternative name
  PrimaryLanguageTag?: string; // Primary language tag like "en"
  Levels?: VistaClubLevel[]; // Array of club levels
  NameTranslations?: any[]; // Name translations
  [key: string]: any; // Allow additional fields
}

/**
 * Vista API - Film Genre data structure (from OData API)
 */
export interface VistaFilmGenre {
  // OData response fields
  ID?: string; // Genre ID like "0000000001"
  Name?: string; // Genre name like "Action", "Comedy", "Action | Adventure"
  Description?: string | null; // Genre description
  NameTranslations?: any[]; // Name translations
  DescriptionTranslations?: any[]; // Description translations
  [key: string]: any; // Allow additional fields
}

/**
 * Vista API - Language data structure (from OData API)
 */
export interface VistaLanguage {
  // OData response fields
  ID?: string; // Language ID like "1", "2"
  FileName?: string; // File name like "INTENG", "SPNLAT", "ARABIC"
  IETFTag?: string | null; // IETF language tag like "en", "es-419", "ar", null
  [key: string]: any; // Allow additional fields
}

/**
 * Vista API - Preference data structure (from OData API)
 * Includes Countries (PreferenceTypeId "4"), Directors, etc.
 */
export interface VistaPreference {
  // OData response fields
  ID?: string; // Preference ID like "7", "8", "201"
  Name?: string; // Name like "Afghan", "American", "Directors", "Elan"
  NameAlt?: string | null; // Alternative name
  PreferenceTypeId?: string; // Preference type ID: "1" (Directors/Elan/Novo), "2" (Top Tier), "3" (IsVerified), "4" (Nationality/Country)
  [key: string]: any; // Allow additional fields
}

/**
 * Vista API - Scheduled Film data structure (from OData API)
 * Represents films scheduled at specific cinemas
 */
export interface VistaScheduledFilm {
  // OData response fields
  ID?: string; // Composite ID like "0018-HO00006547"
  ScheduledFilmId?: string; // Film ID like "HO00006547"
  CinemaId?: string; // Cinema ID like "0018"
  Title?: string;
  TitleAlt?: string | null;
  Distributor?: string | null;
  Rating?: string | null;
  RatingAlt?: string | null;
  RatingDescription?: string | null;
  RatingDescriptionAlt?: string | null;
  Synopsis?: string | null;
  SynopsisAlt?: string | null;
  OpeningDate?: string | null; // ISO date string
  NationalOpeningDate?: string | null; // ISO date string
  FilmHOPK?: string | null;
  FilmHOCode?: string | null;
  ShortCode?: string | null;
  RunTime?: string | null; // Duration as string (e.g., "131")
  TrailerUrl?: string | null;
  GraphicUrl?: string | null;
  DisplaySequence?: number | null;
  TwitterTag?: string | null;
  CinemaName?: string | null;
  CinemaNameAlt?: string | null;
  HasFutureSessions?: boolean;
  HasSessionsAvailable?: boolean;
  AllowTicketSales?: boolean;
  AdvertiseAdvanceBookingDate?: boolean;
  AdvanceBookingDate?: string | null; // ISO date string
  LoyaltyAdvanceBookingDate?: string | null; // ISO date string
  HasDynamicallyPricedTicketsAvailable?: boolean;
  IsPlayThroughMarketingFilm?: boolean;
  GenreId?: string | null;
  GenreId2?: string | null;
  GenreId3?: string | null;
  CorporateFilmId?: string | null;
  EDICode?: string | null;
  GovernmentCode?: string | null;
  CustomerRatingStatistics?: {
    RatingCount?: number;
    AverageScore?: number | null;
  };
  CustomerRatingTrailerStatistics?: {
    RatingCount?: number;
    RatingCountLiked?: number;
  };
  [key: string]: any; // Allow additional fields
}

