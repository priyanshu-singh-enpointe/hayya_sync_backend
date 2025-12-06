
/**
 * Format a date according to the specified format
 * 
 * @param date - Date object or date string
 * @param format - Format string (YYYY-MM-DD, HH:mm:ss, etc.)
 * @returns Formatted date string
 */
export const formatDate = (date: Date | string, format: string = 'YYYY-MM-DD'): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  
  return format
    .replace('YYYY', String(year))
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
};

/**
 * Parse a date string to Date object
 * 
 * @param dateString - Date string in ISO 8601 format
 * @returns Date object
 */
export const parseDate = (dateString: string): Date => {
  return new Date(dateString);
};

/**
 * Check if a date is valid
 * 
 * @param date - Date object or date string
 * @returns True if date is valid
 */
export const isValidDate = (date: Date | string): boolean => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return !isNaN(d.getTime());
};

/**
 * Add days to a date
 * 
 * @param date - Date object or date string
 * @param days - Number of days to add (can be negative)
 * @returns New Date object
 */
export const addDays = (date: Date | string, days: number): Date => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const result = new Date(d);
  result.setDate(result.getDate() + days);
  return result;
};

/**
 * Add hours to a date
 * 
 * @param date - Date object or date string
 * @param hours - Number of hours to add (can be negative)
 * @returns New Date object
 */
export const addHours = (date: Date | string, hours: number): Date => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const result = new Date(d);
  result.setHours(result.getHours() + hours);
  return result;
};

/**
 * Get start of day (00:00:00)
 * 
 * @param date - Date object or date string
 * @returns Date object at start of day
 */
export const startOfDay = (date: Date | string): Date => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const result = new Date(d);
  result.setHours(0, 0, 0, 0);
  return result;
};

/**
 * Get end of day (23:59:59)
 * 
 * @param date - Date object or date string
 * @returns Date object at end of day
 */
export const endOfDay = (date: Date | string): Date => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const result = new Date(d);
  result.setHours(23, 59, 59, 999);
  return result;
};

/**
 * Check if a date is in the past
 * 
 * @param date - Date object or date string
 * @returns True if date is in the past
 */
export const isPast = (date: Date | string): boolean => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d < new Date();
};

/**
 * Check if a date is in the future
 * 
 * @param date - Date object or date string
 * @returns True if date is in the future
 */
export const isFuture = (date: Date | string): boolean => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d > new Date();
};

/**
 * Get difference in days between two dates
 * 
 * @param date1 - First date
 * @param date2 - Second date
 * @returns Number of days difference
 */
export const diffInDays = (date1: Date | string, date2: Date | string): number => {
  const d1 = typeof date1 === 'string' ? new Date(date1) : date1;
  const d2 = typeof date2 === 'string' ? new Date(date2) : date2;
  const diffTime = Math.abs(d2.getTime() - d1.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

/**
 * Format date for display (e.g., "January 1, 2024")
 * 
 * @param date - Date object or date string
 * @returns Formatted date string
 */
export const formatDateDisplay = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

/**
 * Format time for display (e.g., "2:30 PM")
 * 
 * @param date - Date object or date string
 * @returns Formatted time string
 */
export const formatTimeDisplay = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

