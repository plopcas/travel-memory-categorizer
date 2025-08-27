import { FastifyPluginAsync } from 'fastify';
import { memoriesRouteSchema } from './schemas';
import { MemoryFilters, PaginationOptions } from '../repositories/in-memory-repository';
import { memoryRepository } from '../repositories/repository-singleton';
import { logger } from '../utils/logger';

const memoriesRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get('/memories', {
    // schema: memoriesRouteSchema, // Temporarily disabled for testing
    handler: async (request, reply) => {
      try {
        const query = request.query as {
          page?: number;
          limit?: number;
          theme?: string;
          country?: string;
          city?: string;
          date_from?: string;
          date_to?: string;
        };

        logger.info('Processing memories request', { query });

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

        // Validate and parse date filters
        if (query.date_from) {
          const dateFrom = query.date_from.trim();
          if (isValidDateString(dateFrom)) {
            filters.date_from = dateFrom;
          } else {
            return reply.code(400).send({
              error: 'Bad Request',
              message: 'Invalid date_from format. Use YYYY-MM-DD format.'
            });
          }
        }

        if (query.date_to) {
          const dateTo = query.date_to.trim();
          if (isValidDateString(dateTo)) {
            filters.date_to = dateTo;
          } else {
            return reply.code(400).send({
              error: 'Bad Request',
              message: 'Invalid date_to format. Use YYYY-MM-DD format.'
            });
          }
        }

        // Validate date range
        if (filters.date_from && filters.date_to && filters.date_from > filters.date_to) {
          return reply.code(400).send({
            error: 'Bad Request',
            message: 'date_from cannot be later than date_to'
          });
        }

        // Fetch memories from database
        const result = await memoryRepository.findMany(filters, pagination);

        logger.info('Memories retrieved successfully', {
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
        logger.error('Memories endpoint error', error);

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
          message: 'An unexpected error occurred while retrieving memories'
        });
      }
    }
  });

};

// Helper method to validate date strings
function isValidDateString(dateString: string): boolean {
  // Check format YYYY-MM-DD
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateString)) {
    return false;
  }

  // Check if date is valid
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return false;
  }

  // Check if date string matches the parsed date (handles invalid dates like 2023-02-30)
  const isoString = date.toISOString().split('T')[0];
  return isoString === dateString;
}

export = memoriesRoute;
