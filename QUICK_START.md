# Quick Start Guide

## Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your configuration
```

## Running the Application

```bash
# Development mode (with hot reload)
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## Testing the API

Once the server is running, test the endpoints:

```bash
# Health check
curl http://localhost:3000/health

# API root
curl http://localhost:3000/api
```

## Project Structure Overview

- **src/config/** - Configuration management
- **src/controllers/** - Request handlers (create your controllers here)
- **src/services/** - Business logic (create your services here)
- **src/routes/** - Route definitions
- **src/middleware/** - Express middleware
- **src/helpers/** - Utility functions
- **src/hooks/** - Lifecycle hooks
- **src/types/** - TypeScript type definitions
- **src/utils/** - Utility modules (logger, etc.)

## Next Steps

1. Create your first controller in `src/controllers/`
2. Create corresponding service in `src/services/`
3. Add routes in `src/routes/`
4. Import routes in `src/routes/index.ts`

See README.md for detailed documentation.

