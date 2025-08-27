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
        description: 'The travel memory text to categorize'
      },
      metadata: {
        type: 'object',
        properties: {
          date: {
            type: 'string',
            description: 'Optional date hint (ISO format or natural language)'
          },
          location: {
            type: 'string',
            description: 'Optional location hint'
          },
          tags: {
            type: 'array',
            items: { type: 'string' },
            description: 'Optional user-defined tags'
          }
        }
      }
    }
  },
  response: {
    200: {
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
          },
          required: ['country']
        },
        date: { type: 'string' },
        theme: {
          type: 'array',
          items: { type: 'string' }
        },
        language: { type: 'string' },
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
        description: 'Filter by theme'
      },
      country: {
        type: 'string',
        description: 'Filter by country'
      },
      city: {
        type: 'string',
        description: 'Filter by city'
      },
      date_from: {
        type: 'string',
        format: 'date',
        description: 'Filter memories from this date (ISO format)'
      },
      date_to: {
        type: 'string',
        format: 'date',
        description: 'Filter memories until this date (ISO format)'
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
        description: 'Search query text'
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
        description: 'Filter by theme'
      },
      country: {
        type: 'string',
        description: 'Filter by country'
      },
      city: {
        type: 'string',
        description: 'Filter by city'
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
