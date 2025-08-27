import { FastifyPluginAsync } from 'fastify';
import { searchRouteSchema } from './schemas';
import { MemoryFilters, PaginationOptions } from '../repositories/in-memory-repository';
import { memoryRepository } from '../repositories/repository-singleton';
import { logger } from '../utils/logger';

const searchRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get('/search', {
    // schema: searchRouteSchema, // Temporarily disabled for testing
    handler: async (request, reply) => {
      try {
        const query = request.query as {
          q: string;
          page?: number;
          limit?: number;
          theme?: string;
          country?: string;
          city?: string;
        };

        logger.info('Processing search request', { query });

        // Validate required search query
        if (!query.q || query.q.trim().length === 0) {
          return reply.code(400).send({
            error: 'Bad Request',
            message: 'Search query parameter "q" is required and cannot be empty'
          });
        }

        const searchQuery = query.q.trim();

        // Validate search query length
        if (searchQuery.length > 200) {
          return reply.code(400).send({
            error: 'Bad Request',
            message: 'Search query cannot exceed 200 characters'
          });
        }

        // Parse and validate pagination parameters
        const pagination: PaginationOptions = {
          page: Math.max(1, query.page || 1),
          limit: Math.min(100, Math.max(1, query.limit || 20))
        };

        // Parse and validate filters
        const filters: MemoryFilters = {};

        if (query.theme && query.theme.trim().length > 0) {
          filters.theme = query.theme.trim();
        }

        if (query.country && query.country.trim().length > 0) {
          filters.country = query.country.trim();
        }

        if (query.city && query.city.trim().length > 0) {
          filters.city = query.city.trim();
        }

        // Perform search
        const result = await memoryRepository.search(searchQuery, filters, pagination);

        logger.info('Search completed successfully', {
          query: searchQuery,
          count: result.data.length,
          total: result.pagination.total,
          page: result.pagination.page,
          filters
        });

        // Format response
        const response = {
          data: result.data.map(memory => ({
            id: memory.id,
            original_text: memory.original_text,
            translated_text: memory.translated_text,
            location: memory.location,
            date: memory.date,
            theme: memory.theme,
            language: memory.language,
            created_at: memory.created_at,
            updated_at: memory.updated_at
          })),
          pagination: result.pagination
        };

        return reply.code(200).send(response);

      } catch (error) {
        logger.error('Search endpoint error', error);

        // Check if it's a MongoDB text search error
        if (error instanceof Error && error.message.includes('text index')) {
          return reply.code(503).send({
            error: 'Service Unavailable',
            message: 'Search functionality temporarily unavailable'
          });
        }

        // Check if it's a database error
        if (error instanceof Error && error.message.includes('database')) {
          return reply.code(503).send({
            error: 'Service Unavailable',
            message: 'Database temporarily unavailable'
          });
        }

        // Check for invalid search query errors
        if (error instanceof Error && error.message.includes('invalid query')) {
          return reply.code(400).send({
            error: 'Bad Request',
            message: 'Invalid search query format'
          });
        }

        // Generic server error
        return reply.code(500).send({
          error: 'Internal Server Error',
          message: 'An unexpected error occurred while searching memories'
        });
      }
    }
  });
};

export = searchRoute;
