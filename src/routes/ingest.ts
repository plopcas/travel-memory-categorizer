import { FastifyPluginAsync } from 'fastify';
import { IngestRequestSchema } from '../models/memory';
import { ingestRouteSchema } from './schemas';
import { memoryCategorizerService } from '../services/memory-categorizer';
import { memoryRepository } from '../repositories/repository-singleton';
import { logger } from '../utils/logger';

const ingestRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post('/ingest', {
    // schema: ingestRouteSchema, // Temporarily disabled for testing
    handler: async (request, reply) => {
      try {
        const { text, metadata } = request.body as {
          text: string;
          metadata?: {
            date?: string;
            location?: string;
            tags?: string[];
          };
        };

        logger.info('Processing ingest request', {
          textLength: text.length,
          hasMetadata: !!metadata
        });

        // Validate input
        if (!text || text.trim().length === 0) {
          return reply.code(400).send({
            error: 'Bad Request',
            message: 'Text field is required and cannot be empty'
          });
        }

        if (text.length > 1000) {
          return reply.code(400).send({
            error: 'Bad Request',
            message: 'Text field cannot exceed 1000 characters'
          });
        }

        // Categorize the memory
        const categorizationResult = await memoryCategorizerService.categorizeMemory({
          text: text.trim(),
          metadata
        });

        // Save to database
        const savedMemory = await memoryRepository.create(categorizationResult.memory);

        logger.info('Memory ingested successfully', {
          memoryId: savedMemory.id,
          location: savedMemory.location,
          themes: savedMemory.theme,
          processingErrors: categorizationResult.processingDetails.errors.length
        });

        // Return the structured memory object
        return reply.code(200).send({
          id: savedMemory.id,
          original_text: savedMemory.original_text,
          translated_text: savedMemory.translated_text,
          location: savedMemory.location,
          date: savedMemory.date,
          theme: savedMemory.theme,
          language: savedMemory.language,
          created_at: savedMemory.created_at,
          updated_at: savedMemory.updated_at
        });

      } catch (error) {
        logger.error('Ingest endpoint error', error);

        // Check if it's a validation error
        if (error instanceof Error && error.message.includes('validation')) {
          return reply.code(400).send({
            error: 'Bad Request',
            message: 'Invalid input data'
          });
        }

        // Check if it's a database error
        if (error instanceof Error && error.message.includes('database')) {
          return reply.code(503).send({
            error: 'Service Unavailable',
            message: 'Database temporarily unavailable'
          });
        }

        // Generic server error
        return reply.code(500).send({
          error: 'Internal Server Error',
          message: 'An unexpected error occurred while processing your request'
        });
      }
    }
  });
};

export = ingestRoute;
