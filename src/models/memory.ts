export interface Location {
  country: string;
  city?: string;
}

export interface Memory {
  id: string;
  original_text: string;
  translated_text: string;
  location: Location;
  date: string; // ISO date string or "Unknown"
  theme: string[];
  language: string;
  created_at: Date;
  updated_at: Date;
}

// Input schemas for API validation
export const IngestRequestSchema = {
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
} as const;

export const MemoriesQuerySchema = {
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
} as const;

export const SearchQuerySchema = {
  type: 'object',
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
} as const;

// Response schemas
export const MemoryResponseSchema = {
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
  },
  required: ['id', 'original_text', 'translated_text', 'location', 'date', 'theme', 'language']
} as const;

export const PaginatedMemoriesResponseSchema = {
  type: 'object',
  properties: {
    data: {
      type: 'array',
      items: MemoryResponseSchema
    },
    pagination: {
      type: 'object',
      properties: {
        page: { type: 'integer' },
        limit: { type: 'integer' },
        total: { type: 'integer' },
        pages: { type: 'integer' }
      },
      required: ['page', 'limit', 'total', 'pages']
    }
  },
  required: ['data', 'pagination']
} as const;
