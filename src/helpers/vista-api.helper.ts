

import axios, { AxiosInstance, AxiosError } from 'axios';
import config from '../config';
import logger from '../utils/logger';
import { VistaFilm, VistaSession, VistaCinema, VistaClient, VistaClub, VistaFilmGenre, VistaLanguage, VistaPreference, VistaScheduledFilm } from '../types';

const getSafeErrorInfo = (error: unknown): { message: string; details?: any } => {
  if (error instanceof Error) {
    // Handle Axios errors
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

class VistaApiClient {
  private client: AxiosInstance;
  private baseUrl: string;
  private apiToken: string;

  constructor() {
    this.baseUrl = config.vistaApi.baseUrl;
    this.apiToken = config.vistaApi.token;

    if (!this.baseUrl || !this.apiToken) {
      logger.warn('Vista API configuration missing. Sync features will not work.');
    }

    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000, // 30 seconds
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'connectApiToken': this.apiToken,
      },
      // Add request interceptor to log full URL
      validateStatus: (status) => {
        // Don't throw on 404, let us handle it
        return status < 500;
      },
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        logger.debug(`Vista API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        const errorInfo = getSafeErrorInfo(error);
        logger.debug('Vista API Request Error', { error: errorInfo.message, details: errorInfo.details });
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        logger.debug(`Vista API Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error: AxiosError) => {
        // Only log as error if it's not a 404 (404s are expected when trying different endpoints)
        if (error.response?.status !== 404) {
          logger.error('Vista API Response Error', {
            url: error.config?.url,
            status: error.response?.status,
            message: error.message,
            data: error.response?.data,
          });
        } else {
          logger.debug('Vista API endpoint not found (404)', {
            url: error.config?.url,
            message: 'Trying alternative endpoints...',
          });
        }
        return Promise.reject(error);
      }
    );
  }

  async getFilms(cinemaId?: string): Promise<VistaFilm[]> {
    try {
      const params: any = {};
      if (cinemaId) {
        params.cinemaId = cinemaId;
      }

      logger.debug('Fetching films from Vista API', { endpoint: '/Films', params });
      const response = await this.client.get('/Films', { params });
      
      logger.info('Vista API response received', {
        status: response.status,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
      });
      
      console.log('response.data from Films:', JSON.stringify(response.data, null, 2));
      
      // Handle OData response structure (typically has 'value' property)
      // Also handle different response structures
      if (Array.isArray(response.data)) {
        logger.info(`Found ${response.data.length} films in array response`);
        return response.data;
      } else if (response.data?.value) {
        // OData format: { value: [...] }
        const films = Array.isArray(response.data.value) ? response.data.value : [];
        logger.info(`Found ${films.length} films in OData value property`);
        return films;
      } else if (response.data?.films) {
        const films = Array.isArray(response.data.films) ? response.data.films : [];
        logger.info(`Found ${films.length} films in response.data.films`);
        return films;
      } else if (response.data?.data) {
        const films = Array.isArray(response.data.data) ? response.data.data : [];
        logger.info(`Found ${films.length} films in response.data.data`);
        return films;
      } else if (response.data?.result) {
        const films = Array.isArray(response.data.result) ? response.data.result : [];
        logger.info(`Found ${films.length} films in response.data.result`);
        return films;
      } else if (response.data && typeof response.data === 'object') {
        // If it's an object, try to find an array property
        const keys = Object.keys(response.data);
        logger.debug(`Response object keys: ${keys.join(', ')}`);
        for (const key of keys) {
          if (Array.isArray(response.data[key])) {
            logger.info(`Found films array in property: ${key} (${response.data[key].length} items)`);
            return response.data[key];
          }
        }
      }
      
      // If we got here, the endpoint worked but no films found
      logger.warn('Vista API returned response but no films found', {
        status: response.status,
        data: response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
      });
      return [];
    } catch (error) {
      const errorInfo = getSafeErrorInfo(error);
      logger.error('Failed to fetch films from Vista API', {
        error: errorInfo.message,
        details: errorInfo.details,
        baseUrl: this.baseUrl,
        endpoint: '/Films',
      });
      throw new Error(`Failed to fetch films: ${errorInfo.message}`);
    }
  }

  async getFilmById(filmId: string): Promise<VistaFilm | null> {
    try {
      const response = await this.client.get(`/Films/${filmId}`);
      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      if (axiosError.response?.status === 404) {
        return null;
      }
      const errorInfo = getSafeErrorInfo(error);
      logger.error(`Failed to fetch film ${filmId} from Vista API`, { error: errorInfo.message, details: errorInfo.details });
      throw new Error(`Failed to fetch film: ${errorInfo.message}`);
    }
  }

  async getSessions(
    cinemaId: string,
    filmId?: string,
    date?: string
  ): Promise<VistaSession[]> {
    try {
      const params: any = { cinemaId };
      if (filmId) {
        params.filmId = filmId;
      }
      if (date) {
        params.date = date;
      }

      logger.debug('Fetching sessions from Vista API', { endpoint: '/Sessions', params });
      const response = await this.client.get('/Sessions', { params });
      
      logger.info('Vista API sessions response received', {
        status: response.status,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
      });
      
      console.log('response.data from Sessions:', JSON.stringify(response.data, null, 2));
      
      // Handle OData response structure (typically has 'value' property)
      // Also handle different response structures
      if (Array.isArray(response.data)) {
        logger.info(`Found ${response.data.length} sessions in array response`);
        return response.data;
      } else if (response.data?.value) {
        // OData format: { value: [...] }
        const sessions = Array.isArray(response.data.value) ? response.data.value : [];
        logger.info(`Found ${sessions.length} sessions in OData value property`);
        return sessions;
      } else if (response.data?.sessions) {
        const sessions = Array.isArray(response.data.sessions) ? response.data.sessions : [];
        logger.info(`Found ${sessions.length} sessions in response.data.sessions`);
        return sessions;
      } else if (response.data?.data) {
        const sessions = Array.isArray(response.data.data) ? response.data.data : [];
        logger.info(`Found ${sessions.length} sessions in response.data.data`);
        return sessions;
      } else if (response.data?.result) {
        const sessions = Array.isArray(response.data.result) ? response.data.result : [];
        logger.info(`Found ${sessions.length} sessions in response.data.result`);
        return sessions;
      } else if (response.data && typeof response.data === 'object') {
        // If it's an object, try to find an array property
        const keys = Object.keys(response.data);
        logger.debug(`Response object keys: ${keys.join(', ')}`);
        for (const key of keys) {
          if (Array.isArray(response.data[key])) {
            logger.info(`Found sessions array in property: ${key} (${response.data[key].length} items)`);
            return response.data[key];
          }
        }
      }
      
      logger.warn('Vista API returned response but no sessions found', {
        status: response.status,
        data: response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
      });
      return [];
    } catch (error) {
      const errorInfo = getSafeErrorInfo(error);
      logger.error('Failed to fetch sessions from Vista API', { error: errorInfo.message, details: errorInfo.details });
      throw new Error(`Failed to fetch sessions: ${errorInfo.message}`);
    }
  }

  async getSites(): Promise<VistaCinema[]> {
    try {
      logger.debug('Fetching sites/cinemas from Vista API', { endpoint: '/Sites' });
      const response = await this.client.get('/Sites');
      
      logger.info('Vista API sites response received', {
        status: response.status,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
      });
      
      console.log('response.data from Sites:', JSON.stringify(response.data, null, 2));
      
      // Handle OData response structure (typically has 'value' property)
      // Also handle different response structures
      if (Array.isArray(response.data)) {
        logger.info(`Found ${response.data.length} sites in array response`);
        return response.data;
      } else if (response.data?.value) {
        // OData format: { value: [...] }
        const sites = Array.isArray(response.data.value) ? response.data.value : [];
        logger.info(`Found ${sites.length} sites in OData value property`);
        return sites;
      } else if (response.data?.sites) {
        const sites = Array.isArray(response.data.sites) ? response.data.sites : [];
        logger.info(`Found ${sites.length} sites in response.data.sites`);
        return sites;
      } else if (response.data?.data) {
        const sites = Array.isArray(response.data.data) ? response.data.data : [];
        logger.info(`Found ${sites.length} sites in response.data.data`);
        return sites;
      } else if (response.data?.result) {
        const sites = Array.isArray(response.data.result) ? response.data.result : [];
        logger.info(`Found ${sites.length} sites in response.data.result`);
        return sites;
      } else if (response.data && typeof response.data === 'object') {
        // If it's an object, try to find an array property
        const keys = Object.keys(response.data);
        logger.debug(`Response object keys: ${keys.join(', ')}`);
        for (const key of keys) {
          if (Array.isArray(response.data[key])) {
            logger.info(`Found sites array in property: ${key} (${response.data[key].length} items)`);
            return response.data[key];
          }
        }
      }
      
      logger.warn('Vista API returned response but no sites found', {
        status: response.status,
        data: response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
      });
      return [];
    } catch (error) {
      const errorInfo = getSafeErrorInfo(error);
      logger.error('Failed to fetch sites from Vista API', { error: errorInfo.message, details: errorInfo.details });
      throw new Error(`Failed to fetch sites: ${errorInfo.message}`);
    }
  }

  async getCinemas(): Promise<VistaCinema[]> {
    try {
      logger.debug('Fetching cinemas from Vista API', { endpoint: '/Cinemas' });
      const response = await this.client.get('/Cinemas');
      
      logger.info('Vista API cinemas response received', {
        status: response.status,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
      });
      
      console.log('response.data from Cinemas:', JSON.stringify(response.data, null, 2));
      
      // Handle OData response structure (typically has 'value' property)
      // Also handle different response structures
      if (Array.isArray(response.data)) {
        logger.info(`Found ${response.data.length} cinemas in array response`);
        return response.data;
      } else if (response.data?.value) {
        // OData format: { value: [...] }
        const cinemas = Array.isArray(response.data.value) ? response.data.value : [];
        logger.info(`Found ${cinemas.length} cinemas in OData value property`);
        return cinemas;
      } else if (response.data?.cinemas) {
        const cinemas = Array.isArray(response.data.cinemas) ? response.data.cinemas : [];
        logger.info(`Found ${cinemas.length} cinemas in response.data.cinemas`);
        return cinemas;
      } else if (response.data?.sites) {
        const sites = Array.isArray(response.data.sites) ? response.data.sites : [];
        logger.info(`Found ${sites.length} sites in response.data.sites`);
        return sites;
      } else if (response.data?.data) {
        const cinemas = Array.isArray(response.data.data) ? response.data.data : [];
        logger.info(`Found ${cinemas.length} cinemas in response.data.data`);
        return cinemas;
      } else if (response.data?.result) {
        const cinemas = Array.isArray(response.data.result) ? response.data.result : [];
        logger.info(`Found ${cinemas.length} cinemas in response.data.result`);
        return cinemas;
      } else if (response.data && typeof response.data === 'object') {
        // If it's an object, try to find an array property
        const keys = Object.keys(response.data);
        logger.debug(`Response object keys: ${keys.join(', ')}`);
        for (const key of keys) {
          if (Array.isArray(response.data[key])) {
            logger.info(`Found cinemas array in property: ${key} (${response.data[key].length} items)`);
            return response.data[key];
          }
        }
      }
      
      logger.warn('Vista API returned response but no cinemas found', {
        status: response.status,
        data: response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
      });
      return [];
    } catch (error) {
      const errorInfo = getSafeErrorInfo(error);
      logger.error('Failed to fetch cinemas from Vista API', { error: errorInfo.message, details: errorInfo.details });
      throw new Error(`Failed to fetch cinemas: ${errorInfo.message}`);
    }
  }

  async getSiteById(siteId: string): Promise<VistaCinema | null> {
    try {
      const response = await this.client.get(`/Sites/${siteId}`);
      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      if (axiosError.response?.status === 404) {
        return null;
      }
      const errorInfo = getSafeErrorInfo(error);
      logger.error(`Failed to fetch site ${siteId} from Vista API`, { error: errorInfo.message, details: errorInfo.details });
      throw new Error(`Failed to fetch site: ${errorInfo.message}`);
    }
  }

  async getCinemaById(cinemaId: string): Promise<VistaCinema | null> {
    return this.getSiteById(cinemaId);
  }

  async getClients(): Promise<VistaClient[]> {
    try {
      logger.debug('Fetching clients from Vista API', { endpoint: '/Clients' });
      const response = await this.client.get('/Clients');
      
      logger.info('Vista API clients response received', {
        status: response.status,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
      });
      
      console.log('response.data from Clients:', JSON.stringify(response.data, null, 2));
      
      // Handle OData response structure (typically has 'value' property)
      // Also handle different response structures
      if (Array.isArray(response.data)) {
        logger.info(`Found ${response.data.length} clients in array response`);
        return response.data;
      } else if (response.data?.value) {
        // OData format: { value: [...] }
        const clients = Array.isArray(response.data.value) ? response.data.value : [];
        logger.info(`Found ${clients.length} clients in OData value property`);
        return clients;
      } else if (response.data?.clients) {
        const clients = Array.isArray(response.data.clients) ? response.data.clients : [];
        logger.info(`Found ${clients.length} clients in response.data.clients`);
        return clients;
      } else if (response.data?.data) {
        const clients = Array.isArray(response.data.data) ? response.data.data : [];
        logger.info(`Found ${clients.length} clients in response.data.data`);
        return clients;
      } else if (response.data?.result) {
        const clients = Array.isArray(response.data.result) ? response.data.result : [];
        logger.info(`Found ${clients.length} clients in response.data.result`);
        return clients;
      } else if (response.data && typeof response.data === 'object') {
        // If it's an object, try to find an array property
        const keys = Object.keys(response.data);
        logger.debug(`Response object keys: ${keys.join(', ')}`);
        for (const key of keys) {
          if (Array.isArray(response.data[key])) {
            logger.info(`Found clients array in property: ${key} (${response.data[key].length} items)`);
            return response.data[key];
          }
        }
      }
      
      logger.warn('Vista API returned response but no clients found', {
        status: response.status,
        data: response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
      });
      return [];
    } catch (error) {
      const errorInfo = getSafeErrorInfo(error);
      logger.error('Failed to fetch clients from Vista API', { error: errorInfo.message, details: errorInfo.details });
      throw new Error(`Failed to fetch clients: ${errorInfo.message}`);
    }
  }

  async getClubs(): Promise<VistaClub[]> {
    try {
      logger.debug('Fetching clubs from Vista API', { endpoint: '/Clubs' });
      const response = await this.client.get('/Clubs');
      
      logger.info('Vista API clubs response received', {
        status: response.status,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
      });
      
      console.log('response.data from Clubs:', JSON.stringify(response.data, null, 2));
      
      // Handle OData response structure (typically has 'value' property)
      // Also handle different response structures
      if (Array.isArray(response.data)) {
        logger.info(`Found ${response.data.length} clubs in array response`);
        return response.data;
      } else if (response.data?.value) {
        // OData format: { value: [...] }
        const clubs = Array.isArray(response.data.value) ? response.data.value : [];
        logger.info(`Found ${clubs.length} clubs in OData value property`);
        return clubs;
      } else if (response.data?.clubs) {
        const clubs = Array.isArray(response.data.clubs) ? response.data.clubs : [];
        logger.info(`Found ${clubs.length} clubs in response.data.clubs`);
        return clubs;
      } else if (response.data?.data) {
        const clubs = Array.isArray(response.data.data) ? response.data.data : [];
        logger.info(`Found ${clubs.length} clubs in response.data.data`);
        return clubs;
      } else if (response.data?.result) {
        const clubs = Array.isArray(response.data.result) ? response.data.result : [];
        logger.info(`Found ${clubs.length} clubs in response.data.result`);
        return clubs;
      } else if (response.data && typeof response.data === 'object') {
        // If it's an object, try to find an array property
        const keys = Object.keys(response.data);
        logger.debug(`Response object keys: ${keys.join(', ')}`);
        for (const key of keys) {
          if (Array.isArray(response.data[key])) {
            logger.info(`Found clubs array in property: ${key} (${response.data[key].length} items)`);
            return response.data[key];
          }
        }
      }
      
      logger.warn('Vista API returned response but no clubs found', {
        status: response.status,
        data: response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
      });
      return [];
    } catch (error) {
      const errorInfo = getSafeErrorInfo(error);
      logger.error('Failed to fetch clubs from Vista API', { error: errorInfo.message, details: errorInfo.details });
      throw new Error(`Failed to fetch clubs: ${errorInfo.message}`);
    }
  }

  async getFilmGenres(): Promise<VistaFilmGenre[]> {
    try {
      logger.debug('Fetching film genres from Vista API', { endpoint: '/FilmGenres' });
      const response = await this.client.get('/FilmGenres');
      
      logger.info('Vista API film genres response received', {
        status: response.status,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
      });
      
      console.log('response.data from FilmGenres:', JSON.stringify(response.data, null, 2));
    
      if (Array.isArray(response.data)) {
        logger.info(`Found ${response.data.length} film genres in array response`);
        return response.data;
      } else if (response.data?.value) {
        // OData format: { value: [...] }
        const genres = Array.isArray(response.data.value) ? response.data.value : [];
        logger.info(`Found ${genres.length} film genres in OData value property`);
        return genres;
      } else if (response.data?.genres) {
        const genres = Array.isArray(response.data.genres) ? response.data.genres : [];
        logger.info(`Found ${genres.length} film genres in response.data.genres`);
        return genres;
      } else if (response.data?.data) {
        const genres = Array.isArray(response.data.data) ? response.data.data : [];
        logger.info(`Found ${genres.length} film genres in response.data.data`);
        return genres;
      } else if (response.data?.result) {
        const genres = Array.isArray(response.data.result) ? response.data.result : [];
        logger.info(`Found ${genres.length} film genres in response.data.result`);
        return genres;
      } else if (response.data && typeof response.data === 'object') {
        // If it's an object, try to find an array property
        const keys = Object.keys(response.data);
        logger.debug(`Response object keys: ${keys.join(', ')}`);
        for (const key of keys) {
          if (Array.isArray(response.data[key])) {
            logger.info(`Found film genres array in property: ${key} (${response.data[key].length} items)`);
            return response.data[key];
          }
        }
      }
      
      logger.warn('Vista API returned response but no film genres found', {
        status: response.status,
        data: response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
      });
      return [];
    } catch (error) {
      const errorInfo = getSafeErrorInfo(error);
      logger.error('Failed to fetch film genres from Vista API', { error: errorInfo.message, details: errorInfo.details });
      throw new Error(`Failed to fetch film genres: ${errorInfo.message}`);
    }
  }

  async getLanguages(): Promise<VistaLanguage[]> {
    try {
      logger.debug('Fetching languages from Vista API', { endpoint: '/Languages' });
      const response = await this.client.get('/Languages');
      
      logger.info('Vista API languages response received', {
        status: response.status,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
      });
      
      console.log('response.data from Languages:', JSON.stringify(response.data, null, 2));
      
      // Handle OData response structure (typically has 'value' property)
      // Also handle different response structures
      if (Array.isArray(response.data)) {
        logger.info(`Found ${response.data.length} languages in array response`);
        return response.data;
      } else if (response.data?.value) {
        // OData format: { value: [...] }
        const languages = Array.isArray(response.data.value) ? response.data.value : [];
        logger.info(`Found ${languages.length} languages in OData value property`);
        return languages;
      } else if (response.data?.languages) {
        const languages = Array.isArray(response.data.languages) ? response.data.languages : [];
        logger.info(`Found ${languages.length} languages in response.data.languages`);
        return languages;
      } else if (response.data?.data) {
        const languages = Array.isArray(response.data.data) ? response.data.data : [];
        logger.info(`Found ${languages.length} languages in response.data.data`);
        return languages;
      } else if (response.data?.result) {
        const languages = Array.isArray(response.data.result) ? response.data.result : [];
        logger.info(`Found ${languages.length} languages in response.data.result`);
        return languages;
      } else if (response.data && typeof response.data === 'object') {
        // If it's an object, try to find an array property
        const keys = Object.keys(response.data);
        logger.debug(`Response object keys: ${keys.join(', ')}`);
        for (const key of keys) {
          if (Array.isArray(response.data[key])) {
            logger.info(`Found languages array in property: ${key} (${response.data[key].length} items)`);
            return response.data[key];
          }
        }
      }
      
      logger.warn('Vista API returned response but no languages found', {
        status: response.status,
        data: response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
      });
      return [];
    } catch (error) {
      const errorInfo = getSafeErrorInfo(error);
      logger.error('Failed to fetch languages from Vista API', { error: errorInfo.message, details: errorInfo.details });
      throw new Error(`Failed to fetch languages: ${errorInfo.message}`);
    }
  }

  async getPreferences(preferenceTypeId?: string): Promise<VistaPreference[]> {
    try {
      const params: any = {};
      if (preferenceTypeId) {
        params.preferenceTypeId = preferenceTypeId;
      }

      logger.debug('Fetching preferences from Vista API', { endpoint: '/Preferences', params });
      const response = await this.client.get('/Preferences', { params });
      
      logger.info('Vista API preferences response received', {
        status: response.status,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
      });
      
      console.log('response.data from Preferences:', JSON.stringify(response.data, null, 2));
      
      // Handle OData response structure (typically has 'value' property)
      // Also handle different response structures
      if (Array.isArray(response.data)) {
        logger.info(`Found ${response.data.length} preferences in array response`);
        return response.data;
      } else if (response.data?.value) {
        // OData format: { value: [...] }
        const preferences = Array.isArray(response.data.value) ? response.data.value : [];
        logger.info(`Found ${preferences.length} preferences in OData value property`);
        return preferences;
      } else if (response.data?.preferences) {
        const preferences = Array.isArray(response.data.preferences) ? response.data.preferences : [];
        logger.info(`Found ${preferences.length} preferences in response.data.preferences`);
        return preferences;
      } else if (response.data?.data) {
        const preferences = Array.isArray(response.data.data) ? response.data.data : [];
        logger.info(`Found ${preferences.length} preferences in response.data.data`);
        return preferences;
      } else if (response.data?.result) {
        const preferences = Array.isArray(response.data.result) ? response.data.result : [];
        logger.info(`Found ${preferences.length} preferences in response.data.result`);
        return preferences;
      } else if (response.data && typeof response.data === 'object') {
        // If it's an object, try to find an array property
        const keys = Object.keys(response.data);
        logger.debug(`Response object keys: ${keys.join(', ')}`);
        for (const key of keys) {
          if (Array.isArray(response.data[key])) {
            logger.info(`Found preferences array in property: ${key} (${response.data[key].length} items)`);
            return response.data[key];
          }
        }
      }
      
      logger.warn('Vista API returned response but no preferences found', {
        status: response.status,
        data: response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
      });
      return [];
    } catch (error) {
      const errorInfo = getSafeErrorInfo(error);
      logger.error('Failed to fetch preferences from Vista API', { error: errorInfo.message, details: errorInfo.details });
      throw new Error(`Failed to fetch preferences: ${errorInfo.message}`);
    }
  }

  async getCountries(): Promise<VistaPreference[]> {
    return this.getPreferences('4');
  }

  async getScheduledFilms(cinemaId?: string, filmId?: string): Promise<VistaScheduledFilm[]> {
    try {
      const params: any = {};
      if (cinemaId) {
        params.cinemaId = cinemaId;
      }
      if (filmId) {
        params.filmId = filmId;
      }

      logger.debug('Fetching scheduled films from Vista API', { endpoint: '/ScheduledFilms', params });
      const response = await this.client.get('/ScheduledFilms', { params });
      
      logger.info('Vista API scheduled films response received', {
        status: response.status,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
      });
      
      console.log('response.data from ScheduledFilms:', JSON.stringify(response.data, null, 2));
      
      // Handle OData response structure (typically has 'value' property)
      // Also handle different response structures
      if (Array.isArray(response.data)) {
        logger.info(`Found ${response.data.length} scheduled films in array response`);
        return response.data;
      } else if (response.data?.value) {
        // OData format: { value: [...] }
        const scheduledFilms = Array.isArray(response.data.value) ? response.data.value : [];
        logger.info(`Found ${scheduledFilms.length} scheduled films in OData value property`);
        return scheduledFilms;
      } else if (response.data?.scheduledFilms) {
        const scheduledFilms = Array.isArray(response.data.scheduledFilms) ? response.data.scheduledFilms : [];
        logger.info(`Found ${scheduledFilms.length} scheduled films in response.data.scheduledFilms`);
        return scheduledFilms;
      } else if (response.data?.data) {
        const scheduledFilms = Array.isArray(response.data.data) ? response.data.data : [];
        logger.info(`Found ${scheduledFilms.length} scheduled films in response.data.data`);
        return scheduledFilms;
      } else if (response.data?.result) {
        const scheduledFilms = Array.isArray(response.data.result) ? response.data.result : [];
        logger.info(`Found ${scheduledFilms.length} scheduled films in response.data.result`);
        return scheduledFilms;
      } else if (response.data && typeof response.data === 'object') {
        // If it's an object, try to find an array property
        const keys = Object.keys(response.data);
        logger.debug(`Response object keys: ${keys.join(', ')}`);
        for (const key of keys) {
          if (Array.isArray(response.data[key])) {
            logger.info(`Found scheduled films array in property: ${key} (${response.data[key].length} items)`);
            return response.data[key];
          }
        }
      }
      
      logger.warn('Vista API returned response but no scheduled films found', {
        status: response.status,
        data: response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
      });
      return [];
    } catch (error) {
      const errorInfo = getSafeErrorInfo(error);
      logger.error('Failed to fetch scheduled films from Vista API', { error: errorInfo.message, details: errorInfo.details });
      throw new Error(`Failed to fetch scheduled films: ${errorInfo.message}`);
    }
  }

  async testConnection(): Promise<{ connected: boolean; message: string }> {
    try {
      // Try to fetch sites as a connection test
      await this.getSites();
      return {
        connected: true,
        message: 'Successfully connected to Vista API',
      };
    } catch (error) {
      return {
        connected: false,
        message: `Connection failed: ${(error as AxiosError).message}`,
      };
    }
  }
}

// Export singleton instance
export const vistaApiClient = new VistaApiClient();

