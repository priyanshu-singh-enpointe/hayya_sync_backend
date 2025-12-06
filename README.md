# Hayya Backend

A robust Node.js TypeScript backend API for syncing movie and cinema schedule data. This project provides a complete boilerplate with all essential hooks, helpers, middleware, and utilities for building a production-ready backend service.

## 📋 Table of Contents

- [Features](#features)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Architecture](#architecture)
- [API Documentation](#api-documentation)
- [Development](#development)
- [Deployment](#deployment)

## ✨ Features

- **TypeScript**: Full TypeScript support with strict type checking
- **Express.js**: Fast, unopinionated web framework
- **Prisma ORM**: Latest Prisma with PostgreSQL support for type-safe database access
- **API Format**: All API endpoints are prefixed with `/api`
- **Security**: Helmet, CORS, rate limiting, and request validation
- **Logging**: Winston-based logging with file and console output
- **Error Handling**: Comprehensive error handling with all HTTP status codes (400, 401, 403, 404, 409, 422, 429, 500, 503)
- **Health Checks**: Ready, live, and health check endpoints
- **Lifecycle Hooks**: Startup and shutdown hooks for graceful application management
- **Validation**: Request validation using express-validator
- **Helpers**: Utility functions for API responses, dates, validation, and database operations
- **Middleware**: Comprehensive middleware stack for security, logging, and error handling
- **Controllers & Routes**: Complete CRUD operations for Movies, Cinemas, and Schedules

## 📁 Project Structure

```
hayya-backend/
├── prisma/
│   ├── schema.prisma        # Prisma schema for database models
│   └── seed.ts              # Database seed file
├── src/
│   ├── config/              # Configuration management
│   │   └── index.ts         # Centralized config with env variables
│   ├── controllers/         # Request handlers
│   │   ├── movies.controller.ts
│   │   ├── cinemas.controller.ts
│   │   └── schedules.controller.ts
│   ├── services/            # Business logic
│   │   ├── movies.service.ts
│   │   ├── cinemas.service.ts
│   │   └── schedules.service.ts
│   ├── routes/              # Route definitions
│   │   ├── index.ts         # Main routes file
│   │   ├── movies.routes.ts
│   │   ├── cinemas.routes.ts
│   │   └── schedules.routes.ts
│   ├── middleware/          # Express middleware
│   │   ├── error.middleware.ts      # Error handling
│   │   ├── logging.middleware.ts    # Request logging
│   │   ├── security.middleware.ts   # Security headers, CORS, rate limiting
│   │   └── validation.middleware.ts # Request validation
│   ├── helpers/             # Utility functions
│   │   ├── api.helper.ts     # API response helpers
│   │   ├── database.helper.ts # Database utilities
│   │   ├── date.helper.ts    # Date/time utilities
│   │   └── validation.helper.ts # Validation utilities
│   ├── hooks/                # Lifecycle hooks
│   │   ├── startup.hook.ts   # Application startup
│   │   ├── shutdown.hook.ts  # Graceful shutdown
│   │   └── health.hook.ts    # Health check endpoints
│   ├── types/                # TypeScript type definitions
│   │   └── index.ts          # All type definitions
│   ├── utils/                # Utility modules
│   │   └── logger.ts         # Winston logger setup
│   ├── app.ts                # Express app configuration
│   └── server.ts             # Server entry point
├── logs/                     # Application logs (gitignored)
├── dist/                     # Compiled JavaScript (gitignored)
├── .env.example              # Environment variables template
├── .eslintrc.json            # ESLint configuration
├── .gitignore                # Git ignore rules
├── package.json              # Dependencies and scripts
├── tsconfig.json             # TypeScript configuration
└── README.md                 # This file
```

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0

### Installation

1. **Clone the repository** (or navigate to the project directory)

```bash
cd hayya-backend
```

2. **Install dependencies**

```bash
npm install
```

3. **Set up environment variables**

```bash
cp .env.example .env
```

Edit `.env` file with your configuration:

```env
NODE_ENV=development
PORT=3000
HOST=localhost
API_VERSION=v1
API_PREFIX=/api
CORS_ORIGIN=http://localhost:3000
DATABASE_URL="postgresql://user:password@localhost:5432/hayya_db"
```

4. **Set up Docker (for local development)**

```bash
# Start MySQL and phpMyAdmin
docker-compose up -d

# Wait a few seconds for MySQL to be ready, then run migrations
npm run prisma:migrate

# Generate Prisma Client
npm run prisma:generate

# (Optional) Seed the database
npm run prisma:seed
```

**Note:** If you're not using Docker, make sure you have MySQL/PostgreSQL installed and update `DATABASE_URL` in `.env` accordingly.

5. **Start development server**

```bash
npm run dev
```

The server will start at `http://localhost:3000`

**All API endpoints are available at:** `http://localhost:3000/api`

### Available Scripts

- `npm run dev` - Start development server with hot reload (using tsx)
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server (requires build first)
- `npm run start:prod` - Start production server with NODE_ENV=production
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors automatically
- `npm run type-check` - Type check without building
- `npm run clean` - Remove dist directory
- `npm run prisma:generate` - Generate Prisma Client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio (database GUI)
- `npm run prisma:seed` - Seed the database with sample data

## ⚙️ Configuration

### Environment Variables

All configuration is managed through environment variables. See `.env.example` for all available options:

#### Server Configuration
- `NODE_ENV` - Environment (development, production)
- `PORT` - Server port (default: 3000)
- `HOST` - Server host (default: localhost)

#### API Configuration
- `API_VERSION` - API version (default: v1)
- `API_PREFIX` - API route prefix (default: /api)

#### CORS Configuration
- `CORS_ORIGIN` - Allowed origin for CORS
- `CORS_CREDENTIALS` - Allow credentials in CORS requests

#### Rate Limiting
- `RATE_LIMIT_WINDOW_MS` - Time window in milliseconds (default: 900000 = 15 minutes)
- `RATE_LIMIT_MAX_REQUESTS` - Max requests per window (default: 100)

#### Logging
- `LOG_LEVEL` - Log level (error, warn, info, debug)
- `LOG_FILE_PATH` - Path to log file (default: ./logs/app.log)

#### Database
- `DATABASE_URL` - Database connection string (required for Prisma)
  - PostgreSQL: `postgresql://user:password@localhost:5432/hayya_db`
  - MySQL: `mysql://user:password@localhost:3306/hayya_db`
  - SQLite: `file:./dev.db`

## 🏗️ Architecture

### Middleware Stack

The application uses the following middleware in order:

1. **Security Middleware** (`security.middleware.ts`)
   - Helmet for security headers
   - CORS configuration
   - Request ID generation

2. **Compression** - Compresses response bodies

3. **Body Parsing** - Parses JSON and URL-encoded bodies

4. **Cookie Parser** - Parses cookies

5. **Logging** (`logging.middleware.ts`)
   - HTTP request logging using Morgan
   - Integrated with Winston logger

6. **Rate Limiting** (`security.middleware.ts`)
   - Limits requests per IP address

7. **Routes** - Application routes

8. **404 Handler** - Handles unknown routes

9. **Error Handler** (`error.middleware.ts`)
   - Catches all errors
   - Returns consistent error responses

### Helpers

#### API Helper (`helpers/api.helper.ts`)

Provides consistent API response formatting:

```typescript
import { sendSuccess, sendError, sendPaginated } from './helpers/api.helper';

// Success response
sendSuccess(res, data, 'Movies fetched successfully');

// Error response
sendError(res, 'Movie not found', 404);

// Paginated response
sendPaginated(res, movies, page, limit, total, 'Movies fetched');
```

#### Validation Helper (`helpers/validation.helper.ts`)

Request validation utilities:

```typescript
import { validateRequest } from './helpers/validation.helper';
import { body } from 'express-validator';

router.post('/movies', [
  body('title').notEmpty().withMessage('Title is required'),
  body('releaseDate').isISO8601().withMessage('Invalid date format'),
  validateRequest
], controller.createMovie);
```

#### Date Helper (`helpers/date.helper.ts`)

Date and time utilities:

```typescript
import { formatDate, addDays, isFuture } from './helpers/date.helper';

const formatted = formatDate(new Date(), 'YYYY-MM-DD');
const futureDate = addDays(new Date(), 7);
const isUpcoming = isFuture(schedule.showTime);
```

#### Database Helper (`helpers/database.helper.ts`)

Prisma database utilities:

```typescript
import { prisma, transaction } from './helpers/database.helper';

// Query movies
const movies = await prisma.movie.findMany();

// Use transactions
await transaction(async (tx) => {
  const movie = await tx.movie.create({ data: {...} });
  await tx.schedule.create({ data: {...} });
});
```

### Hooks

#### Startup Hooks (`hooks/startup.hook.ts`)

Runs before server starts:
- Validates environment configuration
- Initializes database connection
- Performs health checks
- Loads configuration

#### Shutdown Hooks (`hooks/shutdown.hook.ts`)

Handles graceful shutdown:
- Stops accepting new connections
- Closes database connections
- Performs cleanup tasks
- Handles SIGTERM, SIGINT, uncaught exceptions

#### Health Check Hooks (`hooks/health.hook.ts`)

Provides health check endpoints:
- `GET /health` - Full health check
- `GET /health/ready` - Readiness probe (for Kubernetes)
- `GET /health/live` - Liveness probe (for Kubernetes)

### Error Handling

The application uses a centralized error handling system with support for all HTTP status codes:

**Available Error Classes:**
- `BadRequestError` (400) - Invalid request
- `UnauthorizedError` (401) - Authentication required
- `ForbiddenError` (403) - Access denied
- `NotFoundError` (404) - Resource not found
- `ConflictError` (409) - Resource conflict (e.g., duplicate entry)
- `UnprocessableEntityError` (422) - Validation failed
- `TooManyRequestsError` (429) - Rate limit exceeded
- `InternalServerError` (500) - Server error
- `ServiceUnavailableError` (503) - Service unavailable

**Usage:**

```typescript
import { NotFoundError, BadRequestError, ConflictError } from './middleware/error.middleware';

// Throw specific error types
throw new NotFoundError('Movie not found');
throw new BadRequestError('Invalid movie data');
throw new ConflictError('Movie with this external ID already exists');

// Custom error with status code
throw new AppError('Custom error', 422);
```

**Prisma Errors:**
The error handler automatically converts Prisma errors to appropriate HTTP status codes:
- `P2002` (Unique constraint) → 409 Conflict
- `P2025` (Record not found) → 404 Not Found
- `P2003` (Foreign key violation) → 400 Bad Request
- `P2014` (Invalid ID) → 400 Bad Request

### Logging

Winston-based logging with multiple transports:

```typescript
import logger from './utils/logger';

logger.info('Server started');
logger.error('Error occurred', error);
logger.warn('Warning message');
logger.debug('Debug information');
```

Logs are written to:
- Console (colored in development)
- `logs/app.log` - All logs
- `logs/error.log` - Error logs only
- `logs/exceptions.log` - Uncaught exceptions
- `logs/rejections.log` - Unhandled promise rejections

## 📚 API Documentation

### Base URL

**All API endpoints are prefixed with `/api`**

```
http://localhost:3000/api
```

### API Endpoints

#### Movies
- `GET /api/movies` - Get all movies (with pagination and filters)
- `GET /api/movies/:id` - Get movie by ID
- `POST /api/movies` - Create a new movie
- `PUT /api/movies/:id` - Update movie by ID
- `DELETE /api/movies/:id` - Delete movie by ID
- `POST /api/movies/sync` - Sync movie from external API

#### Cinemas
- `GET /api/cinemas` - Get all cinemas (with pagination and filters)
- `GET /api/cinemas/:id` - Get cinema by ID
- `POST /api/cinemas` - Create a new cinema
- `PUT /api/cinemas/:id` - Update cinema by ID
- `DELETE /api/cinemas/:id` - Delete cinema by ID

#### Schedules
- `GET /api/schedules` - Get all schedules (with pagination and filters)
- `GET /api/schedules/:id` - Get schedule by ID
- `POST /api/schedules` - Create a new schedule
- `PUT /api/schedules/:id` - Update schedule by ID
- `DELETE /api/schedules/:id` - Delete schedule by ID

### Health Check Endpoints

#### GET /health

Full health check including all services.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 3600,
  "environment": "development",
  "version": "1.0.0",
  "services": {
    "database": {
      "status": "healthy",
      "message": "Connected"
    }
  }
}
```

#### GET /health/ready

Readiness probe for Kubernetes.

**Response:**
```json
{
  "status": "ready",
  "checks": {
    "database": true
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### GET /health/live

Liveness probe for Kubernetes.

**Response:**
```json
{
  "status": "alive",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 3600
}
```

### API Response Format

All API responses follow a consistent format:

**Success Response:**
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

**Error Response:**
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

**HTTP Status Codes:**
- `200` - OK (Success)
- `201` - Created (Resource created successfully)
- `400` - Bad Request (Invalid request data)
- `401` - Unauthorized (Authentication required)
- `403` - Forbidden (Access denied)
- `404` - Not Found (Resource not found)
- `409` - Conflict (Resource conflict, e.g., duplicate)
- `422` - Unprocessable Entity (Validation failed)
- `429` - Too Many Requests (Rate limit exceeded)
- `500` - Internal Server Error (Server error)
- `503` - Service Unavailable (Service unavailable)

**Paginated Response:**
```json
{
  "success": true,
  "message": "Data fetched successfully",
  "data": [ ... ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## 💻 Development

### Adding New Routes

Routes are already set up for Movies, Cinemas, and Schedules. To add new routes:

1. Create route file in `src/routes/`:

```typescript
// src/routes/example.routes.ts
import { Router } from 'express';
import { body } from 'express-validator';
import { validateRequest } from '../middleware/validation.middleware';
import { asyncHandler } from '../middleware/validation.middleware';
import * as exampleController from '../controllers/example.controller';

const router = Router();

router.get('/', asyncHandler(exampleController.getExamples));
router.post('/', [
  body('name').notEmpty(),
  validateRequest
], asyncHandler(exampleController.createExample));

export default router;
```

2. Import in `src/routes/index.ts`:

```typescript
import exampleRoutes from './example.routes';
router.use('/examples', exampleRoutes);
```

**Note:** All routes are automatically prefixed with `/api` as configured in `app.ts`

### Adding New Controllers

```typescript
// src/controllers/movies.controller.ts
import { Request, Response } from 'express';
import { sendSuccess, sendError } from '../helpers/api.helper';
import * as movieService from '../services/movies.service';

export const getMovies = async (req: Request, res: Response): Promise<void> => {
  const movies = await movieService.getAllMovies();
  sendSuccess(res, movies, 'Movies fetched successfully');
};
```

### Adding New Services

```typescript
// src/services/movies.service.ts
import { Movie } from '../types';
import { query } from '../helpers/database.helper';

export const getAllMovies = async (): Promise<Movie[]> => {
  return await query<Movie>('SELECT * FROM movies');
};
```

## 🚢 Deployment

### Building for Production

```bash
npm run build
```

### Running in Production

```bash
npm run start:prod
```

### Environment Setup

Ensure all production environment variables are set:

```env
NODE_ENV=production
PORT=3000
CORS_ORIGIN=https://yourdomain.com
LOG_LEVEL=info
```

### Docker (Optional)

Create a `Dockerfile`:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 3000
CMD ["node", "dist/server.js"]
```

### Process Management

Use PM2 or similar process manager:

```bash
npm install -g pm2
pm2 start dist/server.js --name hayya-backend
```

## 📝 Type Definitions

All TypeScript types are defined in `src/types/index.ts`:

- `Movie` - Movie data structure
- `Cinema` - Cinema/Screen data structure
- `Schedule` - Schedule/Showtime data structure
- `ApiResponse<T>` - Standard API response format
- `PaginatedResponse<T>` - Paginated API response format
- `CustomRequest` - Extended Express Request with user property

## 🔒 Security Features

- **Helmet**: Sets security HTTP headers
- **CORS**: Configurable cross-origin resource sharing
- **Rate Limiting**: Prevents abuse and DDoS attacks
- **Input Validation**: Request validation using express-validator
- **Error Handling**: Prevents information leakage in error messages

## 📊 Monitoring

### Health Checks

Use the health check endpoints for monitoring:
- `/health` - Full health check
- `/health/ready` - Readiness probe
- `/health/live` - Liveness probe

### Logging

All requests and errors are logged. Check log files in the `logs/` directory.

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Run tests and linting
4. Submit a pull request

## 📄 License

ISC

## 🆘 Support

For issues and questions, please open an issue in the repository.

---

**Built with ❤️ for Hayya - Movie & Cinema Data Sync**

