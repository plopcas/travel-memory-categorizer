import { v4 as uuidv4 } from 'uuid';
import { Memory } from '../models/memory';
import { translationService } from '../modules/translation';
import { preprocessingService } from '../modules/preprocessing';
import { locationExtractionService } from '../modules/location-extraction';
import { timeExtractionService } from '../modules/time-extraction';
import { themeClassificationService } from '../modules/theme-classification';
import { errorHandlingService, ProcessingError } from '../modules/error-handling';
import { logger } from '../utils/logger';

export interface CategorizationInput {
  text: string;
  metadata?: {
    date?: string;
    location?: string;
    tags?: string[];
  };
}

export interface CategorizationResult {
  memory: Memory;
  processingDetails: {
    translationConfidence: number;
    locationConfidence: number;
    timeConfidence: number;
    themeConfidence: number;
    errors: ProcessingError[];
  };
}

export class MemoryCategorizerService {
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // Initialize all modules
      await Promise.all([
        locationExtractionService.initialize(),
        timeExtractionService.initialize(),
        themeClassificationService.initialize()
      ]);

      this.initialized = true;
      logger.info('Memory categorizer service initialized');
    } catch (error) {
      logger.error('Failed to initialize memory categorizer service', error);
      throw error;
    }
  }

  async categorizeMemory(input: CategorizationInput): Promise<CategorizationResult> {
    await this.initialize();

    const errors: ProcessingError[] = [];
    const startTime = Date.now();
    
    logger.info('Starting memory categorization', {
      textLength: input.text.length,
      hasMetadata: !!input.metadata
    });

    try {
      // Step 1: Translation
      const translationResult = await this.performTranslation(input.text, errors);
      
      // Step 2: Preprocessing
      const preprocessingResult = await this.performPreprocessing(
        translationResult.translatedText, 
        errors
      );

      // Step 3: Parallel extraction (location, time, theme)
      const [locationResult, timeResult, themeResult] = await Promise.allSettled([
        this.performLocationExtraction(translationResult.translatedText, input.metadata?.location, errors),
        this.performTimeExtraction(translationResult.translatedText, input.metadata?.date, errors),
        this.performThemeClassification(translationResult.translatedText, input.metadata?.tags, errors)
      ]);

      // Step 4: Collect results and apply defaults
      const extractedData = this.collectExtractionResults(
        locationResult,
        timeResult,
        themeResult,
        errors
      );

      // Step 5: Create memory object
      const memory = this.createMemoryObject(
        input.text,
        translationResult.translatedText,
        translationResult.detectedLanguage,
        extractedData
      );

      // Step 6: Validate final result
      if (!errorHandlingService.validateMemoryObject(memory)) {
        throw new Error('Failed to create valid memory object');
      }

      const processingTime = Date.now() - startTime;
      
      logger.info('Memory categorization completed', {
        memoryId: memory.id,
        processingTime,
        errorCount: errors.length,
        location: memory.location,
        themes: memory.theme
      });

      return {
        memory,
        processingDetails: {
          translationConfidence: translationResult.confidence || 0,
          locationConfidence: this.getLocationConfidence(locationResult),
          timeConfidence: this.getTimeConfidence(timeResult),
          themeConfidence: this.getThemeConfidence(themeResult),
          errors
        }
      };

    } catch (error) {
      logger.error('Memory categorization failed', error);
      
      // Create fallback result
      const fallbackData = errorHandlingService.createFallbackResult(
        input.text,
        input.text // Use original text as translated text
      );

      const fallbackMemory = this.createMemoryObject(
        input.text,
        input.text,
        'unknown',
        fallbackData
      );

      errors.push(errorHandlingService.handleProcessingError(
        'orchestration',
        error as Error,
        input
      ));

      return {
        memory: fallbackMemory,
        processingDetails: {
          translationConfidence: 0,
          locationConfidence: 0,
          timeConfidence: 0,
          themeConfidence: 0,
          errors
        }
      };
    }
  }

  private async performTranslation(text: string, errors: ProcessingError[]) {
    try {
      return await translationService.translateToEnglish(text);
    } catch (error) {
      errors.push(errorHandlingService.handleProcessingError(
        'translation',
        error as Error,
        text
      ));
      
      return {
        translatedText: text,
        detectedLanguage: 'unknown',
        confidence: 0
      };
    }
  }

  private async performPreprocessing(text: string, errors: ProcessingError[]) {
    try {
      return preprocessingService.process(text);
    } catch (error) {
      errors.push(errorHandlingService.handleProcessingError(
        'preprocessing',
        error as Error,
        text
      ));
      
      return {
        normalizedText: text,
        tokens: [],
        originalLength: text.length,
        processedLength: text.length
      };
    }
  }

  private async performLocationExtraction(
    text: string, 
    locationHint: string | undefined, 
    errors: ProcessingError[]
  ) {
    try {
      return await locationExtractionService.extractLocation(text);
    } catch (error) {
      errors.push(errorHandlingService.handleProcessingError(
        'location',
        error as Error,
        { text, locationHint }
      ));
      
      return {
        location: { country: 'Unknown' },
        confidence: 0,
        matches: {}
      };
    }
  }

  private async performTimeExtraction(
    text: string, 
    dateHint: string | undefined, 
    errors: ProcessingError[]
  ) {
    try {
      return await timeExtractionService.extractTime(text, dateHint);
    } catch (error) {
      errors.push(errorHandlingService.handleProcessingError(
        'time',
        error as Error,
        { text, dateHint }
      ));
      
      return {
        date: 'Unknown',
        confidence: 0,
        isApproximate: false,
        granularity: 'unknown' as const
      };
    }
  }

  private async performThemeClassification(
    text: string, 
    userTags: string[] | undefined, 
    errors: ProcessingError[]
  ) {
    try {
      return await themeClassificationService.classifyThemes(text, userTags);
    } catch (error) {
      errors.push(errorHandlingService.handleProcessingError(
        'theme',
        error as Error,
        { text, userTags }
      ));
      
      return {
        themes: ['Miscellaneous'],
        matches: [],
        confidence: 0
      };
    }
  }

  private collectExtractionResults(
    locationResult: PromiseSettledResult<any>,
    timeResult: PromiseSettledResult<any>,
    themeResult: PromiseSettledResult<any>,
    errors: ProcessingError[]
  ) {
    const location = locationResult.status === 'fulfilled' 
      ? locationResult.value.location 
      : { country: 'Unknown' };

    const date = timeResult.status === 'fulfilled' 
      ? timeResult.value.date 
      : 'Unknown';

    const theme = themeResult.status === 'fulfilled' 
      ? themeResult.value.themes 
      : ['Miscellaneous'];

    // Apply validation and defaults
    return errorHandlingService.applyDefaults({
      location,
      date,
      theme,
      language: 'en' // Will be overridden by actual detected language
    });
  }

  private createMemoryObject(
    originalText: string,
    translatedText: string,
    detectedLanguage: string,
    extractedData: any
  ): Memory {
    const now = new Date();
    
    return {
      id: uuidv4(),
      original_text: originalText,
      translated_text: translatedText,
      location: extractedData.location,
      date: extractedData.date,
      theme: extractedData.theme,
      language: detectedLanguage,
      created_at: now,
      updated_at: now
    };
  }

  private getLocationConfidence(result: PromiseSettledResult<any>): number {
    return result.status === 'fulfilled' ? (result.value.confidence || 0) : 0;
  }

  private getTimeConfidence(result: PromiseSettledResult<any>): number {
    return result.status === 'fulfilled' ? (result.value.confidence || 0) : 0;
  }

  private getThemeConfidence(result: PromiseSettledResult<any>): number {
    return result.status === 'fulfilled' ? (result.value.confidence || 0) : 0;
  }
}

export const memoryCategorizerService = new MemoryCategorizerService();
