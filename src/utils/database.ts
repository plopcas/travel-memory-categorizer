import { MongoClient, Db } from 'mongodb';
import config from '../config';
import { logger } from './logger';

class DatabaseConnection {
  private client: MongoClient | null = null;
  private db: Db | null = null;

  async connect(): Promise<void> {
    try {
      this.client = new MongoClient(config.mongodb.uri);
      await this.client.connect();
      this.db = this.client.db(config.mongodb.database);
      
      logger.info('Connected to MongoDB', { 
        database: config.mongodb.database 
      });

      // Create indexes
      await this.createIndexes();
    } catch (error) {
      logger.error('Failed to connect to MongoDB', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this.db = null;
      logger.info('Disconnected from MongoDB');
    }
  }

  getDb(): Db {
    if (!this.db) {
      throw new Error('Database not connected. Call connect() first.');
    }
    return this.db;
  }

  private async createIndexes(): Promise<void> {
    if (!this.db) return;

    const memoriesCollection = this.db.collection('memories');

    try {
      // Text index for search functionality
      await memoriesCollection.createIndex(
        { translated_text: 'text', original_text: 'text' },
        { name: 'text_search_index' }
      );

      // Compound indexes for filtering
      await memoriesCollection.createIndex(
        { 'location.country': 1, date: -1 },
        { name: 'location_country_date_index' }
      );

      await memoriesCollection.createIndex(
        { 'location.city': 1, date: -1 },
        { name: 'location_city_date_index' }
      );

      await memoriesCollection.createIndex(
        { theme: 1, date: -1 },
        { name: 'theme_date_index' }
      );

      await memoriesCollection.createIndex(
        { date: -1 },
        { name: 'date_index' }
      );

      await memoriesCollection.createIndex(
        { created_at: -1 },
        { name: 'created_at_index' }
      );

      logger.info('Database indexes created successfully');
    } catch (error) {
      logger.error('Failed to create database indexes', error);
      throw error;
    }
  }
}

export const database = new DatabaseConnection();
