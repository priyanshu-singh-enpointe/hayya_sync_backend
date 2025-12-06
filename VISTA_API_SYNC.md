# Vista API Sync Guide

This guide explains how to sync Films (Movies) and Sessions (Schedules) from the Novo Cinemas Vista API.

## Overview

The Vista API integration allows you to:
- **Sync Films** from Vista API to your Movies database
- **Sync Sessions** from Vista API to your Schedules database
- Automatically map Vista API data structures to your database models

## API Documentation

Reference: [Vista API Documentation](https://vistaapi.novocinemas.com/WSVistaWebClient/api-docs/api-reference/v1#/)

## Configuration

### Environment Variables

Add these to your `.env` file:

```env
# Vista API Configuration (Novo Cinemas)
VISTA_API_BASE_URL=https://uatvista.novocinemas.com/WSVistaWebClient/RESTData.svc
VISTA_API_TOKEN=420077A0-BABD-43F8-9156-7E8C5E429061
```

### Default Values

- **Base URL**: `https://uatvista.novocinemas.com/WSVistaWebClient/RESTData.svc`
- **Token**: `420077A0-BABD-43F8-9156-7E8C5E429061` (from your example)

## API Endpoints

### Sync Films (Movies)

#### Sync All Films
```http
POST /api/movies/vista-sync
```

**Query Parameters:**
- `cinemaId` (optional) - Filter films by cinema ID

**Example:**
```bash
curl -X POST "http://localhost:3000/api/movies/vista-sync?cinemaId=0030"
```

**Response:**
```json
{
  "success": true,
  "message": "Synced 25 films: 20 created, 5 updated",
  "data": {
    "total": 25,
    "created": 20,
    "updated": 5,
    "errors": []
  }
}
```

#### Sync Single Film
```http
POST /api/movies/vista-sync?filmId={filmId}
```

**Example:**
```bash
curl -X POST "http://localhost:3000/api/movies/vista-sync?filmId=12345"
```

**Response:**
```json
{
  "success": true,
  "message": "Film updated successfully from Vista API",
  "data": {
    "movie": { ... },
    "action": "updated"
  }
}
```

### Sync Sessions (Schedules)

#### Sync Sessions for a Cinema
```http
POST /api/schedules/vista-sync
```

**Request Body:**
```json
{
  "cinemaId": "0030",
  "filmId": "12345",      // Optional: filter by film
  "date": "2024-12-06"    // Optional: filter by date (YYYY-MM-DD)
}
```

**Example:**
```bash
curl -X POST "http://localhost:3000/api/schedules/vista-sync" \
  -H "Content-Type: application/json" \
  -d '{
    "cinemaId": "0030",
    "filmId": "12345",
    "date": "2024-12-06"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Synced 50 sessions: 45 created, 5 updated",
  "data": {
    "total": 50,
    "created": 45,
    "updated": 5,
    "errors": []
  }
}
```

## Data Mapping

### Films → Movies

| Vista API Field | Our Database Field | Notes |
|----------------|-------------------|-------|
| `filmId` / `filmCode` | `externalId` | Used as unique identifier |
| `title` | `title` | Movie title |
| `description` | `description` | Movie description |
| `releaseDate` | `releaseDate` | Parsed as Date |
| `duration` | `duration` | Converted to minutes |
| `genre` | `genre` | Parsed as JSON array |
| `rating` | `rating` | Parsed as number (0-10) |
| `posterUrl` | `posterUrl` | Poster image URL |
| `trailerUrl` | `trailerUrl` | Trailer video URL |

### Sessions → Schedules

| Vista API Field | Our Database Field | Notes |
|----------------|-------------------|-------|
| `filmId` / `filmCode` | `movieId` | Linked to Movie by externalId |
| `siteId` / `cinemaId` | `cinemaId` | Linked to Cinema |
| `showTime` | `showTime` | Parsed as Date |
| `availableSeats` | `availableSeats` | Number of available seats |
| `totalSeats` | - | Used to calculate available seats |
| `price` | `price` | Ticket price |
| `language` | `language` | Show language |
| `format` | `format` | Show format (2D, 3D, IMAX, etc.) |

## Usage Examples

### 1. Sync All Films

```typescript
import { vistaApiClient } from './helpers/vista-api.helper';
import { syncAllFilmsFromVista } from './modules/movies/vista-sync.service';

// Sync all films
const result = await syncAllFilmsFromVista();
console.log(`Synced ${result.total} films: ${result.created} created, ${result.updated} updated`);
```

### 2. Sync Films for Specific Cinema

```typescript
// Sync films for cinema ID 0030
const result = await syncAllFilmsFromVista('0030');
```

### 3. Sync Single Film

```typescript
import { syncFilmByIdFromVista } from './modules/movies/vista-sync.service';

// Sync specific film
const result = await syncFilmByIdFromVista('12345');
console.log(`Film ${result.action}:`, result.movie);
```

### 4. Sync Sessions

```typescript
import { syncAllSessionsFromVista } from './modules/schedules/vista-sync.service';

// Sync all sessions for a cinema
const result = await syncAllSessionsFromVista('0030');

// Sync sessions for specific film and date
const result = await syncAllSessionsFromVista('0030', '12345', '2024-12-06');
```

## Error Handling

The sync services handle errors gracefully:

- **Individual item errors**: If one film/session fails to sync, others continue
- **Error reporting**: All errors are collected and returned in the response
- **Logging**: All operations are logged for debugging

**Example error response:**
```json
{
  "success": true,
  "message": "Synced 25 films: 20 created, 5 updated",
  "data": {
    "total": 25,
    "created": 20,
    "updated": 5,
    "errors": [
      {
        "filmId": "12345",
        "error": "Movie not found for film ID: 12345"
      }
    ]
  }
}
```

## Prerequisites

Before syncing sessions, ensure:

1. **Films are synced first**: Sessions require movies to exist in the database
2. **Cinemas exist**: Sessions require cinemas to exist (you may need to sync sites/cinemas first)

## Testing Connection

You can test the Vista API connection:

```typescript
import { vistaApiClient } from './helpers/vista-api.helper';

const status = await vistaApiClient.testConnection();
console.log(status);
// { connected: true, message: 'Successfully connected to Vista API' }
```

## Direct API Access

You can also use the Vista API client directly:

```typescript
import { vistaApiClient } from './helpers/vista-api.helper';

// Get all films
const films = await vistaApiClient.getFilms();

// Get films for specific cinema
const films = await vistaApiClient.getFilms('0030');

// Get sessions
const sessions = await vistaApiClient.getSessions('0030', '12345', '2024-12-06');

// Get sites/cinemas
const sites = await vistaApiClient.getSites();
```

## Notes

- The sync process uses **transactions** to ensure data consistency
- Existing records are **updated** if they already exist (matched by externalId)
- The `syncedAt` field is automatically updated on each sync
- All operations are logged for debugging and monitoring

## Troubleshooting

### Connection Issues

If you get connection errors:
1. Check your `VISTA_API_BASE_URL` is correct
2. Verify your `VISTA_API_TOKEN` is valid
3. Check network connectivity to the Vista API server

### Data Mapping Issues

If data doesn't map correctly:
1. Check the Vista API response structure (it may vary)
2. Review the mapping functions in `vista-sync.service.ts`
3. Check logs for detailed error messages

### Missing Movies/Cinemas

If sessions fail to sync:
1. Ensure movies are synced first
2. Ensure cinemas exist in the database
3. Check that external IDs match between Vista API and your database

