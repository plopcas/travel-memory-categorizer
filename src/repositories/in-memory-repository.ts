import { Memory, Location } from '../models/memory';
import { logger } from '../utils/logger';

export interface MemoryFilters {
  theme?: string;
  country?: string;
  city?: string;
  date_from?: string;
  date_to?: string;
}

export interface PaginationOptions {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export class InMemoryRepository {
  private memories: Memory[] = [];

  async create(memory: Omit<Memory, 'created_at' | 'updated_at'>): Promise<Memory> {
    const now = new Date();
    const newMemory: Memory = {
      ...memory,
      created_at: now,
      updated_at: now,
    };

    this.memories.push(newMemory);
    logger.debug('Memory created in memory', { id: memory.id });
    
    return newMemory;
  }

  async findById(id: string): Promise<Memory | null> {
    const memory = this.memories.find(m => m.id === id);
    return memory || null;
  }

  async findMany(
    filters: MemoryFilters = {},
    pagination: PaginationOptions = { page: 1, limit: 20 }
  ): Promise<PaginatedResult<Memory>> {
    try {
      // Apply filters
      let filteredMemories = this.memories.filter(memory => {
        if (filters.theme && !memory.theme.includes(filters.theme)) {
          return false;
        }
        
        if (filters.country && memory.location.country !== filters.country) {
          return false;
        }
        
        if (filters.city && memory.location.city !== filters.city) {
          return false;
        }
        
        if (filters.date_from && memory.date !== 'Unknown' && memory.date < filters.date_from) {
          return false;
        }
        
        if (filters.date_to && memory.date !== 'Unknown' && memory.date > filters.date_to) {
          return false;
        }
        
        return true;
      });

      // Sort by date (newest first), then by created_at
      filteredMemories.sort((a, b) => {
        if (a.date === 'Unknown' && b.date === 'Unknown') {
          return b.created_at.getTime() - a.created_at.getTime();
        }
        if (a.date === 'Unknown') return 1;
        if (b.date === 'Unknown') return -1;
        
        const dateCompare = b.date.localeCompare(a.date);
        if (dateCompare !== 0) return dateCompare;
        
        return b.created_at.getTime() - a.created_at.getTime();
      });

      // Apply pagination
      const total = filteredMemories.length;
      const skip = (pagination.page - 1) * pagination.limit;
      const paginatedMemories = filteredMemories.slice(skip, skip + pagination.limit);
      const pages = Math.ceil(total / pagination.limit);

      return {
        data: paginatedMemories,
        pagination: {
          page: pagination.page,
          limit: pagination.limit,
          total,
          pages,
        },
      };
    } catch (error) {
      logger.error('Failed to find memories', { filters, pagination, error });
      throw error;
    }
  }

  async search(
    query: string,
    filters: MemoryFilters = {},
    pagination: PaginationOptions = { page: 1, limit: 20 }
  ): Promise<PaginatedResult<Memory>> {
    try {
      const searchTerms = query.toLowerCase().split(' ').filter(term => term.length > 0);
      
      // Apply text search and filters
      let filteredMemories = this.memories.filter(memory => {
        // Text search
        const searchText = `${memory.original_text} ${memory.translated_text}`.toLowerCase();
        const matchesSearch = searchTerms.some(term => searchText.includes(term));
        
        if (!matchesSearch) return false;
        
        // Apply other filters
        if (filters.theme && !memory.theme.includes(filters.theme)) {
          return false;
        }
        
        if (filters.country && memory.location.country !== filters.country) {
          return false;
        }
        
        if (filters.city && memory.location.city !== filters.city) {
          return false;
        }
        
        return true;
      });

      // Sort by relevance (number of matching terms), then by date
      filteredMemories.sort((a, b) => {
        const aText = `${a.original_text} ${a.translated_text}`.toLowerCase();
        const bText = `${b.original_text} ${b.translated_text}`.toLowerCase();
        
        const aMatches = searchTerms.filter(term => aText.includes(term)).length;
        const bMatches = searchTerms.filter(term => bText.includes(term)).length;
        
        if (aMatches !== bMatches) {
          return bMatches - aMatches; // Higher matches first
        }
        
        // Then sort by date
        if (a.date === 'Unknown' && b.date === 'Unknown') {
          return b.created_at.getTime() - a.created_at.getTime();
        }
        if (a.date === 'Unknown') return 1;
        if (b.date === 'Unknown') return -1;
        
        return b.date.localeCompare(a.date);
      });

      // Apply pagination
      const total = filteredMemories.length;
      const skip = (pagination.page - 1) * pagination.limit;
      const paginatedMemories = filteredMemories.slice(skip, skip + pagination.limit);
      const pages = Math.ceil(total / pagination.limit);

      return {
        data: paginatedMemories,
        pagination: {
          page: pagination.page,
          limit: pagination.limit,
          total,
          pages,
        },
      };
    } catch (error) {
      logger.error('Failed to search memories', { query, filters, pagination, error });
      throw error;
    }
  }

  async update(id: string, updates: Partial<Memory>): Promise<Memory | null> {
    const index = this.memories.findIndex(m => m.id === id);
    if (index === -1) return null;

    this.memories[index] = {
      ...this.memories[index],
      ...updates,
      updated_at: new Date(),
    };

    return this.memories[index];
  }

  async delete(id: string): Promise<boolean> {
    const index = this.memories.findIndex(m => m.id === id);
    if (index === -1) return false;

    this.memories.splice(index, 1);
    return true;
  }

  // Helper method to get all memories (for debugging)
  getAllMemories(): Memory[] {
    return [...this.memories];
  }

  // Helper method to clear all memories (for testing)
  clear(): void {
    this.memories = [];
  }
}
