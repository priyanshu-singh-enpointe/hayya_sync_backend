/**
 * Server Entry Point
 * 
 * This is the main entry point for the application.
 * It starts the HTTP server and handles application lifecycle.
 * 
 * Usage:
 *   npm run dev    - Start development server with hot reload
 *   npm run build  - Build for production
 *   npm start      - Start production server
 */

import http from 'http';
import app from './app';
import config from './config';
import logger from './utils/logger';
import { runStartupHooks, validateEnvironment } from './hooks/startup.hook';
import { setupShutdownHooks } from './hooks/shutdown.hook';

/**
 * Create HTTP server
 */
const server = http.createServer(app);

/**
 * Start server function
 */
  const startServer = async (): Promise<void> => {
    console.log('\n⏳ Starting server...\n');
    try {
      // Fast mode: Start server immediately, run hooks in background
    const fastMode = config.server.isDevelopment && process.env.FAST_START === 'true';

    if (fastMode) {
      // Start server immediately
      server.listen(config.server.port, config.server.host, () => {
        console.log('\n✅ ============================================');
        console.log('✅  SERVER STARTED (FAST MODE)');
        console.log('✅ ============================================');
        console.log(`✅  Environment: ${config.server.env}`);
        console.log(`✅  URL: http://${config.server.host}:${config.server.port}`);
        console.log(`✅  API: http://${config.server.host}:${config.server.port}${config.api.prefix}`);
        console.log(`✅  Health: http://${config.server.host}:${config.server.port}/health`);
        console.log('✅ ============================================\n');
        
        logger.info('🚀 Server started (fast mode)', {
          environment: config.server.env,
          host: config.server.host,
          port: config.server.port,
          apiUrl: `http://${config.server.host}:${config.server.port}${config.api.prefix}`,
          healthUrl: `http://${config.server.host}:${config.server.port}/health`,
        });
      });

      // Run hooks in background (non-blocking)
      Promise.all([
        validateEnvironment(),
        runStartupHooks(),
      ]).catch((error) => {
        logger.error('Background startup hooks failed', error);
      });
    } else {
      // Normal mode: Run all hooks before starting server
      await validateEnvironment();
      await runStartupHooks();

      // Start HTTP server
      server.listen(config.server.port, config.server.host, () => {
        console.log('\n✅ ============================================');
        console.log('✅  SERVER STARTED SUCCESSFULLY');
        console.log('✅ ============================================');
        console.log(`✅  Environment: ${config.server.env}`);
        console.log(`✅  URL: http://${config.server.host}:${config.server.port}`);
        console.log(`✅  API: http://${config.server.host}:${config.server.port}${config.api.prefix}`);
        console.log(`✅  Health: http://${config.server.host}:${config.server.port}/health`);
        console.log('✅ ============================================\n');
        
        logger.info('🚀 Server started successfully', {
          environment: config.server.env,
          host: config.server.host,
          port: config.server.port,
          apiUrl: `http://${config.server.host}:${config.server.port}${config.api.prefix}`,
          healthUrl: `http://${config.server.host}:${config.server.port}/health`,
        });
      });
    }

    // Setup shutdown hooks for graceful shutdown
    setupShutdownHooks(server);
  } catch (error) {
    console.error('\n❌ ============================================');
    console.error('❌  SERVER FAILED TO START');
    console.error('❌ ============================================');
    console.error('❌', error);
    console.error('❌ ============================================\n');
    logger.error('Failed to start server', error);
    process.exit(1);
  }
};

// Start the server
startServer();

// Export server for testing purposes
export default server;

