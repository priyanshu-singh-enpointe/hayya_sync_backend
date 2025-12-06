# API Error Codes Documentation

This document describes all HTTP status codes and error handling in the Hayya Backend API.

## Base URL

**All API endpoints are prefixed with `/api`**

Example: `http://localhost:3000/api/movies`

## HTTP Status Codes

### Success Codes

- **200 OK** - Request successful
- **201 Created** - Resource created successfully

### Client Error Codes (4xx)

- **400 Bad Request** - Invalid request data or malformed request
  - Example: Missing required fields, invalid data types
  - Error Class: `BadRequestError`

- **401 Unauthorized** - Authentication required
  - Example: Missing or invalid authentication token
  - Error Class: `UnauthorizedError`

- **403 Forbidden** - Access denied
  - Example: User doesn't have permission to access resource
  - Error Class: `ForbiddenError`

- **404 Not Found** - Resource not found
  - Example: Movie, Cinema, or Schedule with given ID doesn't exist
  - Error Class: `NotFoundError`

- **409 Conflict** - Resource conflict
  - Example: Duplicate entry, unique constraint violation
  - Error Class: `ConflictError`
  - Prisma Error: `P2002` (Unique constraint violation)

- **422 Unprocessable Entity** - Validation failed
  - Example: Request validation errors, invalid data format
  - Error Class: `UnprocessableEntityError`
  - Prisma Error: `PrismaClientValidationError`

- **429 Too Many Requests** - Rate limit exceeded
  - Example: Too many requests from the same IP address
  - Error Class: `TooManyRequestsError`

### Server Error Codes (5xx)

- **500 Internal Server Error** - Server error
  - Example: Unexpected server error, database connection failure
  - Error Class: `InternalServerError`

- **503 Service Unavailable** - Service unavailable
  - Example: Database unavailable, external service down
  - Error Class: `ServiceUnavailableError`

## Error Response Format

All error responses follow this format:

```json
{
  "success": false,
  "message": "Error message",
  "error": "Error details",
  "statusCode": 400,
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/api/movies"
}
```

## Using Error Classes

### In Services

```typescript
import { NotFoundError, BadRequestError, ConflictError } from '../middleware/error.middleware';

// Throw specific errors
if (!movie) {
  throw new NotFoundError('Movie not found');
}

if (existingMovie) {
  throw new ConflictError('Movie with this external ID already exists');
}

if (availableSeats > capacity) {
  throw new BadRequestError('Available seats cannot exceed capacity');
}
```

### In Controllers

Controllers use `asyncHandler` which automatically catches errors and passes them to the error middleware:

```typescript
import { asyncHandler } from '../middleware/validation.middleware';

export const getMovie = asyncHandler(
  async (req, res, next) => {
    const movie = await movieService.getMovieById(req.params.id);
    // If movie not found, service throws NotFoundError
    // Error middleware automatically handles it
    sendSuccess(res, movie, 'Movie fetched successfully');
  }
);
```

## Prisma Error Mapping

The error handler automatically maps Prisma errors to appropriate HTTP status codes:

| Prisma Error Code | HTTP Status | Description |
|-------------------|-------------|-------------|
| `P2002` | 409 Conflict | Unique constraint violation |
| `P2025` | 404 Not Found | Record not found |
| `P2003` | 400 Bad Request | Foreign key constraint violation |
| `P2014` | 400 Bad Request | Invalid ID provided |
| `PrismaClientValidationError` | 422 Unprocessable Entity | Validation error |

## Validation Errors

Validation errors from `express-validator` return 400 Bad Request with detailed field errors:

```json
{
  "success": false,
  "message": "Validation failed",
  "error": "[{\"field\":\"title\",\"message\":\"Title is required\"}]",
  "statusCode": 400,
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/api/movies"
}
```

## Example Error Scenarios

### 404 Not Found
```bash
GET /api/movies/non-existent-id
```
Response:
```json
{
  "success": false,
  "message": "Movie with ID non-existent-id not found",
  "error": "Movie with ID non-existent-id not found",
  "statusCode": 404,
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/api/movies/non-existent-id"
}
```

### 400 Bad Request (Validation)
```bash
POST /api/movies
Content-Type: application/json

{
  "title": "",
  "duration": -10
}
```
Response:
```json
{
  "success": false,
  "message": "Validation failed",
  "error": "[{\"field\":\"title\",\"message\":\"Title is required\"},{\"field\":\"duration\",\"message\":\"Duration must be a positive integer\"}]",
  "statusCode": 400,
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/api/movies"
}
```

### 409 Conflict
```bash
POST /api/movies
Content-Type: application/json

{
  "title": "Existing Movie",
  "externalId": "tmdb-12345"
}
# If movie with externalId already exists
```
Response:
```json
{
  "success": false,
  "message": "Unique constraint violation",
  "error": "Unique constraint violation",
  "statusCode": 409,
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/api/movies"
}
```

### 429 Too Many Requests
```bash
# After exceeding rate limit (100 requests per 15 minutes)
GET /api/movies
```
Response:
```json
{
  "success": false,
  "message": "Too many requests from this IP, please try again later.",
  "error": "Rate limit exceeded",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Best Practices

1. **Use specific error classes** - Use `NotFoundError`, `BadRequestError`, etc. instead of generic `AppError`
2. **Provide clear error messages** - Help users understand what went wrong
3. **Log errors** - All errors are automatically logged with full context
4. **Handle Prisma errors** - The error handler automatically maps Prisma errors to HTTP status codes
5. **Validate input** - Use express-validator to validate requests before processing

