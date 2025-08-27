import { logger } from '../utils/logger';

export interface PreprocessingResult {
  normalizedText: string;
  tokens: string[];
  originalLength: number;
  processedLength: number;
}

export class PreprocessingService {
  /**
   * Normalize text by cleaning up punctuation, whitespace, and converting to lowercase
   */
  normalizeText(text: string): string {
    if (!text || typeof text !== 'string') {
      return '';
    }

    let normalized = text;

    // Remove excessive whitespace and normalize line breaks
    normalized = normalized.replace(/\s+/g, ' ');
    normalized = normalized.replace(/[\r\n]+/g, ' ');

    // Clean up punctuation but preserve meaningful separators
    normalized = normalized.replace(/[""'']/g, '"'); // Normalize quotes
    normalized = normalized.replace(/[–—]/g, '-'); // Normalize dashes
    normalized = normalized.replace(/…/g, '...'); // Normalize ellipsis

    // Remove excessive punctuation (multiple consecutive punctuation marks)
    normalized = normalized.replace(/[.]{3,}/g, '...'); // Keep ellipsis
    normalized = normalized.replace(/[!]{2,}/g, '!'); // Single exclamation
    normalized = normalized.replace(/[?]{2,}/g, '?'); // Single question mark
    normalized = normalized.replace(/[,]{2,}/g, ','); // Single comma

    // Trim whitespace
    normalized = normalized.trim();

    return normalized;
  }

  /**
   * Convert text to lowercase while preserving certain patterns
   */
  toLowerCase(text: string): string {
    if (!text || typeof text !== 'string') {
      return '';
    }

    // Convert to lowercase but preserve some patterns like URLs, emails
    return text.toLowerCase();
  }

  /**
   * Tokenize text into words, removing punctuation and empty tokens
   */
  tokenize(text: string): string[] {
    if (!text || typeof text !== 'string') {
      return [];
    }

    // Split on whitespace and punctuation, but keep alphanumeric characters
    const tokens = text
      .toLowerCase()
      .split(/[\s\p{P}]+/u) // Split on whitespace and punctuation (Unicode-aware)
      .filter(token => token.length > 0) // Remove empty tokens
      .filter(token => /\w/.test(token)); // Keep tokens with word characters

    return tokens;
  }

  /**
   * Extract meaningful phrases (2-3 word combinations)
   */
  extractPhrases(tokens: string[], minLength: number = 2, maxLength: number = 3): string[] {
    if (!tokens || tokens.length < minLength) {
      return [];
    }

    const phrases: string[] = [];

    for (let length = minLength; length <= Math.min(maxLength, tokens.length); length++) {
      for (let i = 0; i <= tokens.length - length; i++) {
        const phrase = tokens.slice(i, i + length).join(' ');
        phrases.push(phrase);
      }
    }

    return phrases;
  }

  /**
   * Remove common stop words (basic set for English)
   */
  removeStopWords(tokens: string[]): string[] {
    const stopWords = new Set([
      'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
      'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
      'to', 'was', 'will', 'with', 'i', 'me', 'my', 'we', 'our', 'you',
      'your', 'they', 'them', 'their', 'this', 'these', 'those', 'but',
      'or', 'so', 'if', 'when', 'where', 'why', 'how', 'what', 'who',
      'which', 'can', 'could', 'would', 'should', 'may', 'might', 'must',
      'shall', 'do', 'does', 'did', 'have', 'had', 'been', 'being',
      'am', 'were', 'get', 'got', 'go', 'went', 'come', 'came'
    ]);

    return tokens.filter(token => !stopWords.has(token.toLowerCase()));
  }

  /**
   * Clean and prepare text for location extraction
   */
  prepareForLocationExtraction(text: string): string {
    let prepared = this.normalizeText(text);
    
    // Preserve location-relevant punctuation and capitalization
    prepared = text.replace(/\s+/g, ' ').trim();
    
    // Remove common travel-related noise words that might interfere with location detection
    const noisePatterns = [
      /\b(visited|went to|traveled to|trip to|vacation in|holiday in)\b/gi,
      /\b(beautiful|amazing|wonderful|great|nice|lovely)\b/gi
    ];

    noisePatterns.forEach(pattern => {
      prepared = prepared.replace(pattern, ' ');
    });

    return prepared.replace(/\s+/g, ' ').trim();
  }

  /**
   * Clean and prepare text for date extraction
   */
  prepareForDateExtraction(text: string): string {
    let prepared = this.normalizeText(text);
    
    // Preserve date-relevant patterns
    prepared = text.replace(/\s+/g, ' ').trim();
    
    return prepared;
  }

  /**
   * Clean and prepare text for theme classification
   */
  prepareForThemeClassification(text: string): string {
    const normalized = this.normalizeText(text);
    const tokens = this.tokenize(normalized);
    const withoutStopWords = this.removeStopWords(tokens);
    
    return withoutStopWords.join(' ');
  }

  /**
   * Full preprocessing pipeline
   */
  process(text: string): PreprocessingResult {
    try {
      const originalLength = text.length;
      
      // Normalize text
      const normalizedText = this.normalizeText(text);
      
      // Tokenize
      const tokens = this.tokenize(normalizedText);
      
      const result: PreprocessingResult = {
        normalizedText,
        tokens,
        originalLength,
        processedLength: normalizedText.length
      };

      logger.debug('Text preprocessing completed', {
        originalLength,
        processedLength: normalizedText.length,
        tokenCount: tokens.length
      });

      return result;
    } catch (error) {
      logger.error('Preprocessing error', error);
      
      // Return minimal result on error
      return {
        normalizedText: text,
        tokens: [],
        originalLength: text.length,
        processedLength: text.length
      };
    }
  }
}

export const preprocessingService = new PreprocessingService();
