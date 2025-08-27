import * as chrono from 'chrono-node';
import { preprocessingService } from './preprocessing';
import { logger } from '../utils/logger';

export interface TimeExtractionResult {
  date: string; // ISO date string or "Unknown"
  confidence: number;
  originalText?: string;
  parsedDate?: Date;
  isApproximate: boolean;
  granularity: 'year' | 'month' | 'day' | 'unknown';
}

export class TimeExtractionService {
  async initialize(): Promise<void> {
    // No initialization needed for time extraction service
    return Promise.resolve();
  }

  async extractTime(text: string, dateHint?: string): Promise<TimeExtractionResult> {
    try {
      const preparedText = preprocessingService.prepareForDateExtraction(text);
      
      // Try to parse date hint first if provided
      if (dateHint) {
        const hintResult = this.parseDate(dateHint);
        if (hintResult.confidence > 0.5) {
          logger.debug('Using date hint', { hint: dateHint, result: hintResult });
          return hintResult;
        }
      }

      // Parse dates from the main text
      const textResult = this.parseDate(preparedText);
      
      // If no good match found, try extracting year patterns
      if (textResult.confidence < 0.5) {
        const yearResult = this.extractYearPatterns(preparedText);
        if (yearResult.confidence > textResult.confidence) {
          return yearResult;
        }
      }

      logger.debug('Time extraction completed', {
        originalText: text,
        extractedDate: textResult.date,
        confidence: textResult.confidence
      });

      return textResult;
    } catch (error) {
      logger.error('Time extraction error', error);
      
      return {
        date: 'Unknown',
        confidence: 0.0,
        isApproximate: false,
        granularity: 'unknown'
      };
    }
  }

  private parseDate(text: string): TimeExtractionResult {
    // Use chrono-node to parse natural language dates
    const results = chrono.parse(text);
    
    if (results.length === 0) {
      return {
        date: 'Unknown',
        confidence: 0.0,
        isApproximate: false,
        granularity: 'unknown'
      };
    }

    // Get the first (most confident) result
    const result = results[0];
    const parsedDate = result.start.date();
    
    // Determine granularity and confidence based on what components were parsed
    const granularity = this.determineGranularity(result);
    const confidence = this.calculateConfidence(result, text);
    const isApproximate = this.isApproximateDate(result, text);

    // Format date based on granularity
    const formattedDate = this.formatDate(parsedDate, granularity, isApproximate);

    return {
      date: formattedDate,
      confidence,
      originalText: result.text,
      parsedDate,
      isApproximate,
      granularity
    };
  }

  private extractYearPatterns(text: string): TimeExtractionResult {
    // Look for 4-digit year patterns
    const yearPattern = /\b(19|20)\d{2}\b/g;
    const matches = text.match(yearPattern);
    
    if (!matches || matches.length === 0) {
      return {
        date: 'Unknown',
        confidence: 0.0,
        isApproximate: false,
        granularity: 'unknown'
      };
    }

    // Use the first year found
    const year = parseInt(matches[0], 10);
    
    // Validate year range (reasonable travel years)
    if (year < 1950 || year > new Date().getFullYear() + 1) {
      return {
        date: 'Unknown',
        confidence: 0.0,
        isApproximate: false,
        granularity: 'unknown'
      };
    }

    return {
      date: `${year}-01-01`,
      confidence: 0.7,
      originalText: matches[0],
      parsedDate: new Date(year, 0, 1),
      isApproximate: true,
      granularity: 'year'
    };
  }

  private determineGranularity(result: any): 'year' | 'month' | 'day' | 'unknown' {
    const knownValues = result.start.knownValues;
    
    if (knownValues.day !== undefined) {
      return 'day';
    } else if (knownValues.month !== undefined) {
      return 'month';
    } else if (knownValues.year !== undefined) {
      return 'year';
    }
    
    return 'unknown';
  }

  private calculateConfidence(result: any, originalText: string): number {
    let confidence = 0.8; // Base confidence for chrono-node parsing
    
    // Reduce confidence for very short matches
    if (result.text.length < 4) {
      confidence -= 0.2;
    }
    
    // Increase confidence for explicit date formats
    if (/\d{4}-\d{2}-\d{2}/.test(result.text)) {
      confidence = 0.95;
    } else if (/\d{1,2}\/\d{1,2}\/\d{4}/.test(result.text)) {
      confidence = 0.9;
    }
    
    // Reduce confidence for ambiguous patterns
    if (/\b(last|next|this)\s+(year|month|week)\b/i.test(result.text)) {
      confidence -= 0.3;
    }
    
    // Increase confidence for specific months/seasons
    if (/\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/i.test(result.text)) {
      confidence += 0.1;
    }
    
    return Math.max(0.0, Math.min(1.0, confidence));
  }

  private isApproximateDate(result: any, originalText: string): boolean {
    const approximatePatterns = [
      /\b(around|about|circa|approximately|roughly)\b/i,
      /\b(early|late|mid)\s+(19|20)\d{2}\b/i,
      /\b(spring|summer|autumn|fall|winter)\s+(19|20)\d{2}\b/i,
      /\b(last|this|next)\s+(year|month|week)\b/i
    ];
    
    return approximatePatterns.some(pattern => pattern.test(originalText)) ||
           this.determineGranularity(result) === 'year';
  }

  private formatDate(date: Date, granularity: string, isApproximate: boolean): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    switch (granularity) {
      case 'day':
        return `${year}-${month}-${day}`;
      case 'month':
        return `${year}-${month}-01`;
      case 'year':
        return `${year}-01-01`;
      default:
        return 'Unknown';
    }
  }

  // Helper method to parse season/year combinations
  private parseSeasonYear(text: string): TimeExtractionResult | null {
    const seasonPattern = /\b(spring|summer|autumn|fall|winter)\s+(19|20)\d{2}\b/i;
    const match = text.match(seasonPattern);
    
    if (!match) return null;
    
    const season = match[1].toLowerCase();
    const year = parseInt(match[2] + match[3], 10);
    
    // Map seasons to approximate months
    const seasonMonths: Record<string, number> = {
      'spring': 3,
      'summer': 6,
      'autumn': 9,
      'fall': 9,
      'winter': 12
    };
    
    const month = seasonMonths[season] || 1;
    const date = new Date(year, month - 1, 1);
    
    return {
      date: `${year}-${String(month).padStart(2, '0')}-01`,
      confidence: 0.75,
      originalText: match[0],
      parsedDate: date,
      isApproximate: true,
      granularity: 'month'
    };
  }

  // Helper method to handle relative dates
  private parseRelativeDate(text: string): TimeExtractionResult | null {
    const now = new Date();
    const currentYear = now.getFullYear();
    
    // Handle "last year", "this year", "next year"
    if (/\blast\s+year\b/i.test(text)) {
      return {
        date: `${currentYear - 1}-01-01`,
        confidence: 0.6,
        originalText: 'last year',
        parsedDate: new Date(currentYear - 1, 0, 1),
        isApproximate: true,
        granularity: 'year'
      };
    }
    
    if (/\bthis\s+year\b/i.test(text)) {
      return {
        date: `${currentYear}-01-01`,
        confidence: 0.6,
        originalText: 'this year',
        parsedDate: new Date(currentYear, 0, 1),
        isApproximate: true,
        granularity: 'year'
      };
    }
    
    return null;
  }
}

export const timeExtractionService = new TimeExtractionService();
