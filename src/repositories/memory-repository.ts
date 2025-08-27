import { Collection, ObjectId, Filter, FindOptions } from 'mongodb';
import { Memory, Location } from '../models/memory';
import { database } from '../utils/database';
import { logger } from '../utils/logger';

export interface MemoryDocument {
  _id?: ObjectId;
  id: string;
  original_text: string;
  translated_text: string;
  location: Location;
  date: string;
  theme: string[];
  language: string;
  created_at: Date;
  updated_at: Date;
}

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

export class MemoryRepository {
  private get collection(): Collection<MemoryDocument> {
    return database.getDb().collection<MemoryDocument>('memories');
  }

  async create(memory: Omit<Memory, 'created_at' | 'updated_at'>): Promise<Memory> {
    const now = new Date();
    const document: MemoryDocument = {
      ...memory,
      created_at: now,
      updated_at: now,
    };

    try {
      const result = await this.collection.insertOne(document);
      logger.debug('Memory created', { id: memory.id });
      
      return {
        ...document,
        created_at: now,
        updated_at: now,
      };
    } catch (error) {
      logger.error('Failed to create memory', { id: memory.id, error });
      throw error;
    }
  }

  async findById(id: string): Promise<Memory | null> {
    try {
      const document = await this.collection.findOne({ id });
      return document ? this.documentToMemory(document) : null;
    } catch (error) {
      logger.error('Failed to find memory by id', { id, error });
      throw error;
    }
  }

  async findMany(
    filters: MemoryFilters = {},
    pagination: PaginationOptions = { page: 1, limit: 20 }
  ): Promise<PaginatedResult<Memory>> {
    try {
      const mongoFilter = this.buildMongoFilter(filters);
      const skip = (pagination.page - 1) * pagination.limit;

      const [data, total] = await Promise.all([
        this.collection
          .find(mongoFilter)
          .sort({ date: -1, created_at: -1 })
          .skip(skip)
          .limit(pagination.limit)
          .toArray(),
        this.collection.countDocuments(mongoFilter),
      ]);

      const memories = data.map(doc => this.documentToMemory(doc));
      const pages = Math.ceil(total / pagination.limit);

      return {
        data: memories,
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
      const mongoFilter = this.buildMongoFilter(filters);
      
      // Add text search to filter
      const searchFilter: Filter<MemoryDocument> = {
        ...mongoFilter,
        $text: { $search: query },
      };

      const skip = (pagination.page - 1) * pagination.limit;

      const [data, total] = await Promise.all([
        this.collection
          .find(searchFilter)
          .sort({ score: { $meta: 'textScore' }, date: -1 })
          .skip(skip)
          .limit(pagination.limit)
          .toArray(),
        this.collection.countDocuments(searchFilter),
      ]);

      const memories = data.map(doc => this.documentToMemory(doc));
      const pages = Math.ceil(total / pagination.limit);

      return {
        data: memories,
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
    try {
      const updateDoc = {
        ...updates,
        updated_at: new Date(),
      };

      const result = await this.collection.findOneAndUpdate(
        { id },
        { $set: updateDoc },
        { returnDocument: 'after' }
      );

      return result ? this.documentToMemory(result) : null;
    } catch (error) {
      logger.error('Failed to update memory', { id, error });
      throw error;
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      const result = await this.collection.deleteOne({ id });
      return result.deletedCount > 0;
    } catch (error) {
      logger.error('Failed to delete memory', { id, error });
      throw error;
    }
  }

  private buildMongoFilter(filters: MemoryFilters): Filter<MemoryDocument> {
    const mongoFilter: Filter<MemoryDocument> = {};

    if (filters.theme) {
      mongoFilter.theme = filters.theme;
    }

    if (filters.country) {
      mongoFilter['location.country'] = filters.country;
    }

    if (filters.city) {
      mongoFilter['location.city'] = filters.city;
    }

    if (filters.date_from || filters.date_to) {
      mongoFilter.date = {};
      
      if (filters.date_from) {
        mongoFilter.date.$gte = filters.date_from;
      }
      
      if (filters.date_to) {
        mongoFilter.date.$lte = filters.date_to;
      }
    }

    return mongoFilter;
  }

  private documentToMemory(document: MemoryDocument): Memory {
    return {
      id: document.id,
      original_text: document.original_text,
      translated_text: document.translated_text,
      location: document.location,
      date: document.date,
      theme: document.theme,
      language: document.language,
      created_at: document.created_at,
      updated_at: document.updated_at,
    };
  }
}
