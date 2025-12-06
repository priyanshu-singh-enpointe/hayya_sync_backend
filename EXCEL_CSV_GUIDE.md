# Excel/CSV Export and Import Guide

This guide explains how to use the dynamic Excel/CSV export and import helper across all modules in the Hayya Backend.

## Overview

The `excel.helper.ts` provides reusable functions for:
- **Exporting** data to Excel (.xlsx) and CSV formats
- **Importing** data from Excel (.xlsx) and CSV formats
- **Auto-detecting** file format
- **Validating** imported data

## Installation

The required packages are already installed:
- `xlsx` - For Excel file operations
- `csv-writer` - For CSV export
- `csv-parse` - For CSV import
- `multer` - For file upload handling

## Basic Usage

### 1. Define Column Definitions

First, define the columns for your module:

```typescript
import { ColumnDefinition } from '../../helpers/excel.helper';
import { Movie } from '@prisma/client';

const movieColumns: ColumnDefinition<Movie>[] = [
  { header: 'ID', key: 'id', width: 36 },
  { header: 'Title', key: 'title', width: 30 },
  { 
    header: 'Release Date', 
    key: 'releaseDate', 
    width: 15,
    formatter: (value) => value instanceof Date ? value.toISOString().split('T')[0] : '',
    parser: (value) => new Date(value),
  },
  {
    header: 'Genre',
    key: 'genre',
    width: 30,
    formatter: (value) => Array.isArray(value) ? value.join(', ') : JSON.stringify(value),
    parser: (value) => {
      try {
        return JSON.parse(value);
      } catch {
        return value.split(',').map((g: string) => g.trim());
      }
    },
  },
];
```

### 2. Export to Excel

```typescript
import { exportToExcel } from '../../helpers/excel.helper';

// In your controller
export const exportMoviesToExcel = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const movies = await movieService.getAllMovies();
    const buffer = exportToExcel(movies, movieColumns, { sheetName: 'Movies' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=movies.xlsx');
    res.send(buffer);
  }
);
```

### 3. Export to CSV

```typescript
import { exportToCSV } from '../../helpers/excel.helper';

export const exportMoviesToCSV = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    const movies = await movieService.getAllMovies();
    const csv = await exportToCSV(movies, movieColumns);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=movies.csv');
    res.send(csv);
  }
);
```

### 4. Import from File

```typescript
import { autoImport, detectFileFormat } from '../../helpers/excel.helper';
import { singleFileUpload } from '../../middleware/upload.middleware';

// In routes
router.post('/import', singleFileUpload, controller.importMovies);

// In controller
export const importMovies = asyncHandler(
  async (req: CustomRequest, res: Response, _next: NextFunction): Promise<void> => {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'No file uploaded' });
      return;
    }

    const fileBuffer = req.file.buffer;
    const filename = req.file.originalname;

    // Validate file format
    const format = detectFileFormat(fileBuffer, filename);
    if (format === 'unknown') {
      res.status(400).json({
        success: false,
        message: 'Unsupported file format',
      });
      return;
    }

    // Import with validation
    const importedData = autoImport(fileBuffer, movieColumns, filename, {
      hasHeader: true,
      validateRow: (row, index) => {
        if (!row.title) {
          return `Row ${index + 1}: Title is required`;
        }
        return true;
      },
    });

    // Process imported data
    const results = await movieService.bulkImportMovies(importedData);
    sendSuccess(res, results, 'Import completed');
  }
);
```

## Column Definition Options

### Basic Column

```typescript
{ header: 'Title', key: 'title', width: 30 }
```

### Column with Formatter

```typescript
{
  header: 'Release Date',
  key: 'releaseDate',
  formatter: (value, row) => {
    if (value instanceof Date) {
      return value.toISOString().split('T')[0];
    }
    return '';
  },
}
```

### Column with Parser

```typescript
{
  header: 'Rating',
  key: 'rating',
  parser: (value) => {
    const num = parseFloat(value);
    return isNaN(num) ? null : num;
  },
}
```

### Column with Both Formatter and Parser

```typescript
{
  header: 'Genre',
  key: 'genre',
  formatter: (value) => {
    return Array.isArray(value) ? value.join(', ') : JSON.stringify(value);
  },
  parser: (value) => {
    try {
      return JSON.parse(value);
    } catch {
      return value.split(',').map((g: string) => g.trim());
    }
  },
}
```

## Export Options

```typescript
exportToExcel(data, columns, {
  sheetName: 'Movies',        // Sheet name (default: 'Sheet1')
  includeHeaders: true,        // Include headers (default: true)
  dateFormat: 'YYYY-MM-DD',   // Date format (default: 'YYYY-MM-DD')
});
```

## Import Options

```typescript
autoImport(buffer, columns, filename, {
  skipRows: 0,                // Skip first N rows (default: 0)
  hasHeader: true,            // File has headers (default: true)
  maxRows: 1000,              // Max rows to import (optional)
  validateRow: (row, index) => {
    // Return true if valid, or error message string
    if (!row.title) {
      return `Row ${index + 1}: Title is required`;
    }
    return true;
  },
});
```

## Example: Movies Module

See `src/modules/movies/controller.ts` for a complete example:

- **Export to Excel**: `GET /api/movies/export/excel`
- **Export to CSV**: `GET /api/movies/export/csv`
- **Import**: `POST /api/movies/import` (with file upload)

## Using in Other Modules

To add export/import to other modules (cinemas, schedules):

1. **Define column definitions** in your controller:
   ```typescript
   const cinemaColumns: ColumnDefinition<Cinema>[] = [
     { header: 'Name', key: 'name', width: 30 },
     { header: 'Address', key: 'address', width: 40 },
     // ... more columns
   ];
   ```

2. **Add export endpoints**:
   ```typescript
   export const exportCinemasToExcel = asyncHandler(async (req, res, _next) => {
     const cinemas = await cinemaService.getAllCinemas();
     const buffer = exportToExcel(cinemas, cinemaColumns, { sheetName: 'Cinemas' });
     res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
     res.setHeader('Content-Disposition', 'attachment; filename=cinemas.xlsx');
     res.send(buffer);
   });
   ```

3. **Add import endpoint**:
   ```typescript
   export const importCinemas = asyncHandler(async (req, res, _next) => {
     if (!req.file) {
       res.status(400).json({ success: false, message: 'No file uploaded' });
       return;
     }
     const importedData = autoImport(req.file.buffer, cinemaColumns, req.file.originalname);
     const results = await cinemaService.bulkImportCinemas(importedData);
     sendSuccess(res, results, 'Import completed');
   });
   ```

4. **Add routes**:
   ```typescript
   router.get('/export/excel', controller.exportCinemasToExcel);
   router.get('/export/csv', controller.exportCinemasToCSV);
   router.post('/import', singleFileUpload, controller.importCinemas);
   ```

5. **Add bulk import service method**:
   ```typescript
   export const bulkImportCinemas = async (cinemasData: any[]) => {
     return await transaction(async (tx) => {
       // Implementation similar to bulkImportMovies
     });
   };
   ```

## File Upload Middleware

The `upload.middleware.ts` provides:

- **Memory storage** - Files stored as buffers
- **File type validation** - Only Excel and CSV files
- **Size limit** - 10MB maximum

Usage:
```typescript
import { singleFileUpload } from '../../middleware/upload.middleware';

router.post('/import', singleFileUpload, controller.import);
```

The uploaded file will be available as `req.file`:
- `req.file.buffer` - File buffer
- `req.file.originalname` - Original filename
- `req.file.mimetype` - MIME type

## Error Handling

The helper functions throw errors that should be caught:

```typescript
try {
  const data = autoImport(buffer, columns, filename);
} catch (error) {
  logger.error('Import failed', error);
  res.status(400).json({
    success: false,
    message: `Import failed: ${(error as Error).message}`,
  });
}
```

## Tips

1. **Always validate imported data** using the `validateRow` option
2. **Use formatters** for complex data types (dates, JSON, arrays)
3. **Use parsers** to convert string values to proper types
4. **Set appropriate column widths** for better Excel readability
5. **Handle errors gracefully** - log and continue with valid rows
6. **Use transactions** for bulk imports to ensure data consistency

## API Endpoints (Movies Example)

- `GET /api/movies/export/excel` - Export movies to Excel
- `GET /api/movies/export/csv` - Export movies to CSV
- `POST /api/movies/import` - Import movies from Excel/CSV file

Request format for import:
```
Content-Type: multipart/form-data
Body: file (Excel or CSV file)
```

