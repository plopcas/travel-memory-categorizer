import { logger } from '../utils/logger';
import { Location } from '../models/memory';

export interface ProcessingError {
  stage: 'translation' | 'preprocessing' | 'location' | 'time' | 'theme' | 'orchestration';
  error: Error;
  input?: any;
  timestamp: Date;
  recoverable: boolean;
}

export interface DefaultValues {
  location: Location;
  date: string;
  theme: string[];
  language: string;
}

export class ErrorHandlingService {
  private static readonly DEFAULT_VALUES: DefaultValues = {
    location: { country: 'Unknown' },
    date: 'Unknown',
    theme: ['Miscellaneous'],
    language: 'unknown'
  };

  /**
   * Apply default values when extraction fails
   */
  static applyDefaults(
    partialResult: Partial<{
      location: Location;
      date: string;
      theme: string[];
      language: string;
    }>
  ): DefaultValues {
    return {
      location: partialResult.location || this.DEFAULT_VALUES.location,
      date: partialResult.date || this.DEFAULT_VALUES.date,
      theme: partialResult.theme && partialResult.theme.length > 0 
        ? partialResult.theme 
        : this.DEFAULT_VALUES.theme,
      language: partialResult.language || this.DEFAULT_VALUES.language
    };
  }

  /**
   * Validate and sanitize location data
   */
  static validateLocation(location: any): Location {
    if (!location || typeof location !== 'object') {
      logger.warn('Invalid location data, applying default', { location });
      return this.DEFAULT_VALUES.location;
    }

    const sanitized: Location = {
      country: this.sanitizeString(location.country) || 'Unknown'
    };

    if (location.city && typeof location.city === 'string') {
      const sanitizedCity = this.sanitizeString(location.city);
      if (sanitizedCity) {
        sanitized.city = sanitizedCity;
      }
    }

    return sanitized;
  }

  /**
   * Validate and sanitize date data
   */
  static validateDate(date: any): string {
    if (!date || typeof date !== 'string') {
      logger.warn('Invalid date data, applying default', { date });
      return this.DEFAULT_VALUES.date;
    }

    // Check if it's a valid ISO date or "Unknown"
    if (date === 'Unknown') {
      return date;
    }

    // Validate ISO date format
    const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!isoDateRegex.test(date)) {
      logger.warn('Invalid date format, applying default', { date });
      return this.DEFAULT_VALUES.date;
    }

    // Validate date is parseable
    const parsedDate = new Date(date);
    if (isNaN(parsedDate.getTime())) {
      logger.warn('Unparseable date, applying default', { date });
      return this.DEFAULT_VALUES.date;
    }

    // Validate date is within reasonable range
    const year = parsedDate.getFullYear();
    if (year < 1900 || year > new Date().getFullYear() + 10) {
      logger.warn('Date out of reasonable range, applying default', { date, year });
      return this.DEFAULT_VALUES.date;
    }

    return date;
  }

  /**
   * Validate and sanitize theme data
   */
  static validateThemes(themes: any): string[] {
    if (!Array.isArray(themes)) {
      logger.warn('Invalid themes data, applying default', { themes });
      return this.DEFAULT_VALUES.theme;
    }

    const sanitizedThemes = themes
      .filter(theme => typeof theme === 'string')
      .map(theme => this.sanitizeString(theme))
      .filter(theme => theme && theme.length > 0);

    if (sanitizedThemes.length === 0) {
      logger.warn('No valid themes found, applying default', { originalThemes: themes });
      return this.DEFAULT_VALUES.theme;
    }

    return sanitizedThemes;
  }

  /**
   * Validate and sanitize language code
   */
  static validateLanguage(language: any): string {
    if (!language || typeof language !== 'string') {
      logger.warn('Invalid language data, applying default', { language });
      return this.DEFAULT_VALUES.language;
    }

    const sanitized = this.sanitizeString(language.toLowerCase());
    
    // Basic validation for language codes (2-3 characters)
    if (!sanitized || sanitized.length < 2 || sanitized.length > 3) {
      logger.warn('Invalid language code format, applying default', { language });
      return this.DEFAULT_VALUES.language;
    }

    return sanitized;
  }

  /**
   * Sanitize string input
   */
  private static sanitizeString(input: any): string {
    if (typeof input !== 'string') {
      return '';
    }

    return input
      .trim()
      .replace(/[<>]/g, '') // Remove potential HTML tags
      .substring(0, 100); // Limit length
  }

  /**
   * Handle and log processing errors
   */
  static handleProcessingError(
    stage: ProcessingError['stage'],
    error: Error,
    input?: any
  ): ProcessingError {
    const processingError: ProcessingError = {
      stage,
      error,
      input,
      timestamp: new Date(),
      recoverable: this.isRecoverableError(error)
    };

    logger.error(`Processing error in ${stage} stage`, {
      stage,
      error: error.message,
      stack: error.stack,
      input: input ? JSON.stringify(input).substring(0, 200) : undefined,
      recoverable: processingError.recoverable
    });

    return processingError;
  }

  /**
   * Determine if an error is recoverable
   */
  private static isRecoverableError(error: Error): boolean {
    const recoverablePatterns = [
      /timeout/i,
      /network/i,
      /connection/i,
      /rate limit/i,
      /quota/i,
      /temporary/i
    ];

    return recoverablePatterns.some(pattern => 
      pattern.test(error.message) || pattern.test(error.name)
    );
  }

  /**
   * Create a safe fallback result for the entire pipeline
   */
  static createFallbackResult(originalText: string, translatedText?: string): {
    location: Location;
    date: string;
    theme: string[];
    language: string;
  } {
    logger.warn('Creating fallback result due to processing failures', {
      originalText: originalText.substring(0, 100)
    });

    return {
      location: this.DEFAULT_VALUES.location,
      date: this.DEFAULT_VALUES.date,
      theme: this.DEFAULT_VALUES.theme,
      language: this.DEFAULT_VALUES.language
    };
  }

  /**
   * Validate complete memory object before saving
   */
  static validateMemoryObject(memory: any): boolean {
    const requiredFields = ['id', 'original_text', 'translated_text', 'location', 'date', 'theme', 'language'];
    
    for (const field of requiredFields) {
      if (!(field in memory)) {
        logger.error('Missing required field in memory object', { field, memory });
        return false;
      }
    }

    // Validate field types
    if (typeof memory.id !== 'string' || memory.id.length === 0) {
      logger.error('Invalid memory ID', { id: memory.id });
      return false;
    }

    if (typeof memory.original_text !== 'string' || memory.original_text.length === 0) {
      logger.error('Invalid original text', { original_text: memory.original_text });
      return false;
    }

    if (typeof memory.translated_text !== 'string' || memory.translated_text.length === 0) {
      logger.error('Invalid translated text', { translated_text: memory.translated_text });
      return false;
    }

    // Validate using existing validation methods
    memory.location = this.validateLocation(memory.location);
    memory.date = this.validateDate(memory.date);
    memory.theme = this.validateThemes(memory.theme);
    memory.language = this.validateLanguage(memory.language);

    return true;
  }

  /**
   * Get default values for reference
   */
  static getDefaults(): DefaultValues {
    return { ...this.DEFAULT_VALUES };
  }
}

export const errorHandlingService = ErrorHandlingService;
