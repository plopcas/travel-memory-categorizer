// OpenAPI route schemas for Fastify
export const ingestRouteSchema = {
  description: 'Ingest and categorize a travel memory',
  tags: ['memories'],
  body: {
    type: 'object',
    required: ['text'],
    properties: {
      text: {
        type: 'string',
        minLength: 1,
        maxLength: 1000,
        description: 'The travel memory text to categorize',
        example: 'coffee in Paris with Anna, 2019'
      },
      metadata: {
        type: 'object',
        properties: {
          date: {
            type: 'string',
            description: 'Optional date hint (ISO format or natural language)',
            example: '2019-08-15'
          },
          location: {
            type: 'string',
            description: 'Optional location hint',
            example: 'Paris, France'
          },
          tags: {
            type: 'array',
            items: { type: 'string' },
            description: 'Optional user-defined tags',
            example: ['vacation', 'friends']
          }
        }
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'string', example: 'uuid-123' },
        original_text: { type: 'string', example: 'coffee in Paris with Anna, 2019' },
        translated_text: { type: 'string', example: 'coffee in Paris with Anna, 2019' },
        location: {
          type: 'object',
          properties: {
            country: { type: 'string', example: 'France' },
            city: { type: 'string', example: 'Paris' }
          },
          required: ['country']
        },
        date: { type: 'string', example: '2019-01-01' },
        theme: {
          type: 'array',
          items: { type: 'string' },
          example: ['Food']
        },
        language: { type: 'string', example: 'en' },
        created_at: { type: 'string', format: 'date-time' },
        updated_at: { type: 'string', format: 'date-time' }
      }
    },
    400: {
      type: 'object',
      properties: {
        error: { type: 'string' },
        message: { type: 'string' }
      }
    },
    500: {
      type: 'object',
      properties: {
        error: { type: 'string' },
        message: { type: 'string' }
      }
    },
    503: {
      type: 'object',
      properties: {
        error: { type: 'string' },
        message: { type: 'string' }
      }
    }
  }
};

export const memoriesRouteSchema = {
  description: 'Get paginated list of memories with optional filters',
  tags: ['memories'],
  querystring: {
    type: 'object',
    properties: {
      page: {
        type: 'integer',
        minimum: 1,
        default: 1,
        description: 'Page number for pagination'
      },
      limit: {
        type: 'integer',
        minimum: 1,
        maximum: 100,
        default: 20,
        description: 'Number of memories per page'
      },
      theme: {
        type: 'string',
        description: 'Filter by theme',
        example: 'Food'
      },
      country: {
        type: 'string',
        description: 'Filter by country',
        example: 'France'
      },
      city: {
        type: 'string',
        description: 'Filter by city',
        example: 'Paris'
      },
      date_from: {
        type: 'string',
        format: 'date',
        description: 'Filter memories from this date (ISO format)',
        example: '2019-01-01'
      },
      date_to: {
        type: 'string',
        format: 'date',
        description: 'Filter memories until this date (ISO format)',
        example: '2019-12-31'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              original_text: { type: 'string' },
              translated_text: { type: 'string' },
              location: {
                type: 'object',
                properties: {
                  country: { type: 'string' },
                  city: { type: 'string' }
                }
              },
              date: { type: 'string' },
              theme: { type: 'array', items: { type: 'string' } },
              language: { type: 'string' },
              created_at: { type: 'string', format: 'date-time' },
              updated_at: { type: 'string', format: 'date-time' }
            }
          }
        },
        pagination: {
          type: 'object',
          properties: {
            page: { type: 'integer' },
            limit: { type: 'integer' },
            total: { type: 'integer' },
            pages: { type: 'integer' }
          }
        }
      }
    }
  }
};

export const searchRouteSchema = {
  description: 'Search memories by text with optional filters',
  tags: ['search'],
  querystring: {
    type: 'object',
    required: ['q'],
    properties: {
      q: {
        type: 'string',
        minLength: 1,
        description: 'Search query text',
        example: 'coffee Paris'
      },
      page: {
        type: 'integer',
        minimum: 1,
        default: 1,
        description: 'Page number for pagination'
      },
      limit: {
        type: 'integer',
        minimum: 1,
        maximum: 100,
        default: 20,
        description: 'Number of results per page'
      },
      theme: {
        type: 'string',
        description: 'Filter by theme',
        example: 'Food'
      },
      country: {
        type: 'string',
        description: 'Filter by country',
        example: 'France'
      },
      city: {
        type: 'string',
        description: 'Filter by city',
        example: 'Paris'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              original_text: { type: 'string' },
              translated_text: { type: 'string' },
              location: {
                type: 'object',
                properties: {
                  country: { type: 'string' },
                  city: { type: 'string' }
                }
              },
              date: { type: 'string' },
              theme: { type: 'array', items: { type: 'string' } },
              language: { type: 'string' },
              created_at: { type: 'string', format: 'date-time' },
              updated_at: { type: 'string', format: 'date-time' }
            }
          }
        },
        pagination: {
          type: 'object',
          properties: {
            page: { type: 'integer' },
            limit: { type: 'integer' },
            total: { type: 'integer' },
            pages: { type: 'integer' }
          }
        }
      }
    },
    400: {
      type: 'object',
      properties: {
        error: { type: 'string' },
        message: { type: 'string' }
      }
    }
  }
};
