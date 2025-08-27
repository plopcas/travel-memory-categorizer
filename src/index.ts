import Fastify from 'fastify';
import config from './config';
import { logger } from './utils/logger';
import { database } from './utils/database';
import { dataLoader } from './utils/data-loaders';

const fastify = Fastify({
  logger: false, // We'll use our custom logger
});

// Register plugins
fastify.register(require('@fastify/swagger'), {
  swagger: {
    info: {
      title: 'Travel Memory Categorizer API',
      description: 'API for categorizing and retrieving travel memories',
      version: '1.0.0',
    },
    host: `${config.server.host}:${config.server.port}`,
    schemes: ['http'],
    consumes: ['application/json'],
    produces: ['application/json'],
  },
});

fastify.register(require('@fastify/swagger-ui'), {
  routePrefix: '/docs',
  uiConfig: {
    docExpansion: 'full',
    deepLinking: false,
  },
});

// Register routes
fastify.register(require('./routes/ingest'), { prefix: '/api' });
fastify.register(require('./routes/memories'), { prefix: '/api' });
fastify.register(require('./routes/search'), { prefix: '/api' });

// Health check endpoint
fastify.get('/health', async (request, reply) => {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'travel-memory-categorizer',
    version: '1.0.0'
  };
});

// Error handler
fastify.setErrorHandler((error, request, reply) => {
  logger.error('Request error', { 
    error: error.message, 
    stack: error.stack,
    url: request.url,
    method: request.method 
  });
  
  reply.status(500).send({ 
    error: 'Internal Server Error',
    message: 'An unexpected error occurred'
  });
});

// Start server
const start = async () => {
  try {
    // Skip database connection for demo - using in-memory storage
    logger.info('Using in-memory storage for demonstration');

    // Load data assets
    await dataLoader.loadGazetteer();
    await dataLoader.loadThemes();

    await fastify.listen({
      port: config.server.port,
      host: config.server.host
    });

    logger.info(`Server listening on ${config.server.host}:${config.server.port}`);
    logger.info(`API documentation available at http://${config.server.host}:${config.server.port}/docs`);
  } catch (err) {
    logger.error('Error starting server', err);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Received SIGINT, shutting down gracefully');
  await fastify.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Received SIGTERM, shutting down gracefully');
  await fastify.close();
  process.exit(0);
});

start();
