
import * as XLSX from 'xlsx';
import * as csv from 'csv-writer';
import { parse } from 'csv-parse/sync';
import logger from '../utils/logger';

export interface ColumnDefinition<T = any> {
  /** Header name in the Excel/CSV file */
  header: string;
  /** Key to access the value from the data object */
  key: keyof T | string;
  /** Optional formatter function to transform the value */
  formatter?: (value: any, row: T) => string | number | Date | null;
  /** Optional parser function to transform imported value */
  parser?: (value: string) => any;
  /** Column width for Excel (optional) */
  width?: number;
}

export interface ExportOptions {
  /** Sheet name for Excel (default: 'Sheet1') */
  sheetName?: string;
  /** Include headers in export (default: true) */
  includeHeaders?: boolean;
  /** Date format for dates (default: 'YYYY-MM-DD') */
  dateFormat?: string;
}

export interface ImportOptions {
  /** Skip first N rows (default: 0, but will skip header if hasHeader is true) */
  skipRows?: number;
  /** Whether the file has headers (default: true) */
  hasHeader?: boolean;
  /** Maximum number of rows to import (optional) */
  maxRows?: number;
  /** Validation function for each row */
  validateRow?: (row: any, index: number) => boolean | string;
}

export const exportToExcel = <T extends Record<string, any>>(
  data: T[],
  columns: ColumnDefinition<T>[],
  options: ExportOptions = {}
): Buffer => {
  try {
    const {
      sheetName = 'Sheet1',
      includeHeaders = true,
      dateFormat = 'YYYY-MM-DD',
    } = options;

    // Prepare worksheet data
    const worksheetData: any[][] = [];

    // Add headers if needed
    if (includeHeaders) {
      const headers = columns.map((col) => col.header);
      worksheetData.push(headers);
    }

    // Add data rows
    data.forEach((row) => {
      const rowData = columns.map((col) => {
        let value: any = row[col.key as keyof T];

        // Apply formatter if provided
        if (col.formatter) {
          value = col.formatter(value, row);
        }

        // Handle dates
        if (value instanceof Date) {
          value = formatDate(value, dateFormat);
        }

        // Handle null/undefined
        if (value === null || value === undefined) {
          value = '';
        }

        // Handle JSON objects/arrays
        if (typeof value === 'object' && !(value instanceof Date)) {
          value = JSON.stringify(value);
        }

        return value;
      });
      worksheetData.push(rowData);
    });

    // Create workbook and worksheet
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    // Set column widths if provided
    if (columns.some((col) => col.width)) {
      worksheet['!cols'] = columns.map((col) => ({
        wch: col.width || 15,
      }));
    }

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    // Generate buffer
    const buffer = XLSX.write(workbook, {
      type: 'buffer',
      bookType: 'xlsx',
    });

    logger.info(`Exported ${data.length} rows to Excel format`);
    return buffer;
  } catch (error) {
    logger.error('Error exporting to Excel', error);
    throw new Error(`Failed to export to Excel: ${(error as Error).message}`);
  }
};

export const exportToCSV = async <T extends Record<string, any>>(
  data: T[],
  columns: ColumnDefinition<T>[],
  options: ExportOptions = {}
): Promise<string> => {
  try {
    const { includeHeaders = true, dateFormat = 'YYYY-MM-DD' } = options;

    // Create CSV writer
    const csvWriter = csv.createObjectCsvStringifier({
      header: includeHeaders
        ? columns.map((col) => ({ id: col.key as string, title: col.header }))
        : [],
    });

    // Prepare data
    const csvData = data.map((row) => {
      const csvRow: Record<string, any> = {};
      columns.forEach((col) => {
        let value: any = row[col.key as keyof T];

        // Apply formatter if provided
        if (col.formatter) {
          value = col.formatter(value, row);
        }

        // Handle dates
        if (value instanceof Date) {
          value = formatDate(value, dateFormat);
        }

        // Handle null/undefined
        if (value === null || value === undefined) {
          value = '';
        }

        // Handle JSON objects/arrays
        if (typeof value === 'object' && !(value instanceof Date)) {
          value = JSON.stringify(value);
        }

        csvRow[col.key as string] = value;
      });
      return csvRow;
    });

    // Generate CSV string
    let csvString = '';
    if (includeHeaders) {
      csvString += csvWriter.getHeaderString() || '';
    }
    csvString += csvWriter.stringifyRecords(csvData);

    logger.info(`Exported ${data.length} rows to CSV format`);
    return csvString;
  } catch (error) {
    logger.error('Error exporting to CSV', error);
    throw new Error(`Failed to export to CSV: ${(error as Error).message}`);
  }
};

export const importFromExcel = <T extends Record<string, any>>(
  buffer: Buffer,
  columns: ColumnDefinition<T>[],
  options: ImportOptions = {}
): T[] => {
  try {
    const {
      skipRows = 0,
      hasHeader = true,
      maxRows,
      validateRow,
    } = options;

    // Parse workbook
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];

    // Convert to JSON
    const rawData = XLSX.utils.sheet_to_json(worksheet, {
      header: 1,
      defval: null,
    }) as any[][];

    if (rawData.length === 0) {
      throw new Error('Excel file is empty');
    }

    // Determine start row (skip header if present)
    const startRow = hasHeader ? 1 : 0;
    const dataStartRow = startRow + skipRows;

    // Extract headers if present
    let headerRow: string[] = [];
    if (hasHeader && rawData.length > 0) {
      headerRow = rawData[0] as string[];
    }

    // Create column mapping (header name -> column key)
    const columnMap = new Map<string, string>();
    columns.forEach((col) => {
      // Try to find matching header (case-insensitive)
      const matchingHeader = headerRow.find(
        (h) => h && h.toString().trim().toLowerCase() === col.header.toLowerCase()
      );
      if (matchingHeader) {
        columnMap.set(matchingHeader.toString(), col.key as string);
      } else if (!hasHeader) {
        // If no headers, use column index
        const index = columns.indexOf(col);
        if (rawData[0] && index < rawData[0].length) {
          columnMap.set(index.toString(), col.key as string);
        }
      }
    });

    // Parse rows
    const parsedData: T[] = [];
    const rowsToProcess = maxRows
      ? rawData.slice(dataStartRow, dataStartRow + maxRows)
      : rawData.slice(dataStartRow);

    rowsToProcess.forEach((row, index) => {
      try {
        const rowData: any = {};

        // Map columns
        columns.forEach((col) => {
          let value: any = null;

          if (hasHeader && headerRow.length > 0) {
            // Find column index by header
            const headerIndex = headerRow.findIndex(
              (h) => h && h.toString().trim().toLowerCase() === col.header.toLowerCase()
            );
            if (headerIndex >= 0 && row[headerIndex] !== undefined) {
              value = row[headerIndex];
            }
          } else {
            // Use column index directly
            const colIndex = columns.indexOf(col);
            if (colIndex >= 0 && row[colIndex] !== undefined) {
              value = row[colIndex];
            }
          }

          // Apply parser if provided
          if (value !== null && value !== undefined && col.parser) {
            value = col.parser(value.toString());
          }

          rowData[col.key as string] = value;
        });

        // Validate row if validator provided
        if (validateRow) {
          const validationResult = validateRow(rowData, index);
          if (validationResult !== true) {
            if (typeof validationResult === 'string') {
              throw new Error(validationResult);
            }
            return; // Skip invalid row
          }
        }

        parsedData.push(rowData as T);
      } catch (error) {
        logger.warn(`Error parsing row ${index + dataStartRow + 1}: ${(error as Error).message}`);
        // Continue with next row
      }
    });

    logger.info(`Imported ${parsedData.length} rows from Excel format`);
    return parsedData;
  } catch (error) {
    logger.error('Error importing from Excel', error);
    throw new Error(`Failed to import from Excel: ${(error as Error).message}`);
  }
};

export const importFromCSV = <T extends Record<string, any>>(
  buffer: Buffer,
  columns: ColumnDefinition<T>[],
  options: ImportOptions = {}
): T[] => {
  try {
    const {
      skipRows = 0,
      hasHeader = true,
      maxRows,
      validateRow,
    } = options;

    // Parse CSV
    const csvContent = buffer.toString('utf-8');
    const records = parse(csvContent, {
      columns: hasHeader,
      skip_empty_lines: true,
      skip_records_with_error: true,
      trim: true,
      relax_column_count: true,
    }) as any[];

    if (records.length === 0) {
      throw new Error('CSV file is empty');
    }

    // Skip rows if needed
    const startIndex = skipRows;
    const rowsToProcess = maxRows
      ? records.slice(startIndex, startIndex + maxRows)
      : records.slice(startIndex);

    // Parse rows
    const parsedData: T[] = [];

    rowsToProcess.forEach((row, index) => {
      try {
        const rowData: any = {};

        // Map columns
        columns.forEach((col) => {
          let value: any = null;

          if (hasHeader) {
            // Try to find value by header name (case-insensitive)
            const headerKey = Object.keys(row).find(
              (key) => key && key.trim().toLowerCase() === col.header.toLowerCase()
            );
            if (headerKey) {
              value = row[headerKey];
            }
          } else {
            // Use column index
            const colIndex = columns.indexOf(col);
            const rowArray = Object.values(row);
            if (colIndex >= 0 && rowArray[colIndex] !== undefined) {
              value = rowArray[colIndex];
            }
          }

          // Apply parser if provided
          if (value !== null && value !== undefined && col.parser) {
            value = col.parser(value.toString());
          }

          rowData[col.key as string] = value;
        });

        // Validate row if validator provided
        if (validateRow) {
          const validationResult = validateRow(rowData, index);
          if (validationResult !== true) {
            if (typeof validationResult === 'string') {
              throw new Error(validationResult);
            }
            return; // Skip invalid row
          }
        }

        parsedData.push(rowData as T);
      } catch (error) {
        logger.warn(`Error parsing CSV row ${index + startIndex + 1}: ${(error as Error).message}`);
        // Continue with next row
      }
    });

    logger.info(`Imported ${parsedData.length} rows from CSV format`);
    return parsedData;
  } catch (error) {
    logger.error('Error importing from CSV', error);
    throw new Error(`Failed to import from CSV: ${(error as Error).message}`);
  }
};

const formatDate = (date: Date, format: string): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return format
    .replace('YYYY', year.toString())
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
};

export const detectFileFormat = (buffer: Buffer, filename?: string): 'excel' | 'csv' | 'unknown' => {
  // Check by filename extension
  if (filename) {
    const ext = filename.toLowerCase().split('.').pop();
    if (ext === 'xlsx' || ext === 'xls') return 'excel';
    if (ext === 'csv') return 'csv';
  }

  // Check by file signature (magic bytes)
  // Excel files start with PK (ZIP signature)
  if (buffer[0] === 0x50 && buffer[1] === 0x4b) {
    return 'excel';
  }

  // CSV is plain text, check if it's likely CSV
  const text = buffer.toString('utf-8', 0, Math.min(1000, buffer.length));
  if (text.includes(',') || text.includes(';')) {
    return 'csv';
  }

  return 'unknown';
};

export const autoImport = <T extends Record<string, any>>(
  buffer: Buffer,
  columns: ColumnDefinition<T>[],
  filename?: string,
  options: ImportOptions = {}
): T[] => {
  const format = detectFileFormat(buffer, filename);

  switch (format) {
    case 'excel':
      return importFromExcel(buffer, columns, options);
    case 'csv':
      return importFromCSV(buffer, columns, options);
    default:
      throw new Error(
        `Unsupported file format. Please provide Excel (.xlsx) or CSV (.csv) file.`
      );
  }
};

