import { InMemoryRepository } from './in-memory-repository';

// Singleton instance to share across all routes
export const memoryRepository = new InMemoryRepository();
