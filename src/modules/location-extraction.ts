import Fuse from 'fuse.js';
import { dataLoader, Country, City } from '../utils/data-loaders';
import { preprocessingService } from './preprocessing';
import { logger } from '../utils/logger';
import { Location } from '../models/memory';

export interface LocationExtractionResult {
  location: Location;
  confidence: number;
  matches: {
    country?: {
      name: string;
      confidence: number;
    };
    city?: {
      name: string;
      confidence: number;
    };
  };
}

export class LocationExtractionService {
  private countryFuse: Fuse<Country> | null = null;
  private cityFuse: Fuse<City> | null = null;
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      await dataLoader.loadGazetteer();
      const gazetteer = dataLoader.getGazetteer();

      // Initialize fuzzy search for countries
      this.countryFuse = new Fuse(gazetteer.countries, {
        keys: [
          { name: 'name', weight: 1.0 },
          { name: 'aliases', weight: 0.8 }
        ],
        threshold: 0.5, // More lenient for partial matches
        includeScore: true,
        minMatchCharLength: 2
      });

      // Initialize fuzzy search for cities
      this.cityFuse = new Fuse(gazetteer.cities, {
        keys: [
          { name: 'name', weight: 1.0 },
          { name: 'aliases', weight: 0.8 },
          { name: 'country', weight: 0.3 }
        ],
        threshold: 0.5, // More lenient for partial matches
        includeScore: true,
        minMatchCharLength: 2
      });

      this.initialized = true;
      logger.info('Location extraction service initialized');
    } catch (error) {
      logger.error('Failed to initialize location extraction service', error);
      throw error;
    }
  }

  async extractLocation(text: string): Promise<LocationExtractionResult> {
    await this.initialize();

    try {
      const preparedText = preprocessingService.prepareForLocationExtraction(text);

      // Extract potential location mentions
      const locationMentions = this.extractLocationMentions(preparedText);



      // Find best country match
      const countryMatch = this.findBestCountryMatch(locationMentions);

      // Find best city match (with country context if available)
      const cityMatch = this.findBestCityMatch(locationMentions, countryMatch?.name);

      // Determine final location
      const location = this.determineLocation(countryMatch, cityMatch);
      
      // Calculate overall confidence
      const confidence = this.calculateConfidence(countryMatch, cityMatch);

      const result: LocationExtractionResult = {
        location,
        confidence,
        matches: {
          country: countryMatch ? {
            name: countryMatch.name,
            confidence: countryMatch.confidence
          } : undefined,
          city: cityMatch ? {
            name: cityMatch.name,
            confidence: cityMatch.confidence
          } : undefined
        }
      };

      logger.debug('Location extraction completed', {
        originalText: text,
        extractedLocation: location,
        confidence
      });

      return result;
    } catch (error) {
      logger.error('Location extraction error', error);
      
      // Return unknown location on error
      return {
        location: { country: 'Unknown' },
        confidence: 0.0,
        matches: {}
      };
    }
  }

  private extractLocationMentions(text: string): string[] {
    // Extract potential location names using various patterns
    const mentions: string[] = [];

    // Split text into potential location phrases
    const words = text.split(/\s+/);

    // Single words (potential city/country names) - include non-Latin scripts
    // Filter out common English words that are not locations
    const commonWords = new Set(['is', 'an', 'a', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'city', 'town', 'place', 'country', 'state']);
    mentions.push(...words.filter(word =>
      word.length >= 2 &&
      (/^[A-Za-z]/.test(word) || /[\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff]/.test(word)) && // Latin or CJK characters
      !/^\d/.test(word) && // Not a number
      !commonWords.has(word.toLowerCase()) // Not a common word
    ));

    // Two-word combinations (e.g., "New York", "San Francisco")
    for (let i = 0; i < words.length - 1; i++) {
      const phrase = `${words[i]} ${words[i + 1]}`;
      if (phrase.length >= 4 && (/^[A-Za-z]/.test(phrase) || /[\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff]/.test(phrase))) {
        mentions.push(phrase);
      }
    }

    // Three-word combinations (e.g., "New York City")
    for (let i = 0; i < words.length - 2; i++) {
      const phrase = `${words[i]} ${words[i + 1]} ${words[i + 2]}`;
      if (phrase.length >= 6 && (/^[A-Za-z]/.test(phrase) || /[\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff]/.test(phrase))) {
        mentions.push(phrase);
      }
    }

    // Add partial word matching for location names within longer words
    const partialMentions = this.extractPartialLocationMentions(text);
    mentions.push(...partialMentions);

    return [...new Set(mentions)]; // Remove duplicates
  }

  private extractPartialLocationMentions(text: string): string[] {
    const mentions: string[] = [];
    const words = text.split(/\s+/);

    // Common location names to check for within longer words (but avoid short ambiguous ones)
    const commonLocations = ['Paris', 'London', 'Tokyo', 'Madrid', 'Rome', 'Berlin'];

    for (const word of words) {
      // Skip if word is too short or is likely an abbreviation/alias
      if (word.length <= 4) continue;

      for (const location of commonLocations) {
        if (word.toLowerCase().includes(location.toLowerCase()) &&
            word.length > location.length &&
            word.toLowerCase() !== location.toLowerCase()) {
          mentions.push(location);
        }
      }
    }

    return mentions;
  }

  private findBestCountryMatch(mentions: string[]): { name: string; confidence: number } | null {
    if (!this.countryFuse) return null;

    let bestMatch: { name: string; confidence: number } | null = null;

    for (const mention of mentions) {
      const results = this.countryFuse.search(mention);
      
      if (results.length > 0 && results[0].score !== undefined) {
        const confidence = 1 - results[0].score; // Convert Fuse score to confidence
        
        if (!bestMatch || confidence > bestMatch.confidence) {
          bestMatch = {
            name: results[0].item.name,
            confidence
          };
        }
      }
    }

    // Only return matches with reasonable confidence (more lenient for partial matches)
    return bestMatch && bestMatch.confidence >= 0.5 ? bestMatch : null;
  }

  private findBestCityMatch(mentions: string[], countryHint?: string): { name: string; country: string; confidence: number } | null {
    if (!this.cityFuse) return null;

    let bestMatch: { name: string; country: string; confidence: number } | null = null;

    for (const mention of mentions) {
      const results = this.cityFuse.search(mention);



      for (const result of results) {
        if (result.score === undefined) continue;

        let confidence = 1 - result.score;

        // Prioritize exact alias matches
        if (result.item.aliases.includes(mention)) {
          confidence = 1.0; // Perfect match for alias
        }

        // Boost confidence if city matches the detected country (but not for exact matches)
        if (countryHint && result.item.country === countryHint && confidence < 1.0) {
          confidence += 0.1; // Reduced boost to avoid overriding exact matches
        }

        if (!bestMatch || confidence > bestMatch.confidence) {
          bestMatch = {
            name: result.item.name,
            country: result.item.country,
            confidence: Math.min(confidence, 1.0)
          };
        }
      }
    }

    // Only return matches with reasonable confidence (more lenient for partial matches)
    return bestMatch && bestMatch.confidence >= 0.5 ? bestMatch : null;
  }

  private determineLocation(
    countryMatch: { name: string; confidence: number } | null,
    cityMatch: { name: string; country: string; confidence: number } | null
  ): Location {
    // If we have a city match, use its country (more specific)
    if (cityMatch) {
      return {
        country: cityMatch.country,
        city: cityMatch.name
      };
    }

    // If we only have a country match, use it
    if (countryMatch) {
      return {
        country: countryMatch.name
      };
    }

    // No matches found
    return {
      country: 'Unknown'
    };
  }

  private calculateConfidence(
    countryMatch: { name: string; confidence: number } | null,
    cityMatch: { name: string; country: string; confidence: number } | null
  ): number {
    // If we have both city and country, use the higher confidence
    if (cityMatch && countryMatch) {
      return Math.max(cityMatch.confidence, countryMatch.confidence);
    }

    // If we have only city, use its confidence
    if (cityMatch) {
      return cityMatch.confidence;
    }

    // If we have only country, use its confidence
    if (countryMatch) {
      return countryMatch.confidence;
    }

    // No matches
    return 0.0;
  }

  // Method to handle ambiguous locations (e.g., Springfield)
  private resolveAmbiguousLocation(matches: any[], context: string): any | null {
    if (matches.length <= 1) {
      return matches[0] || null;
    }

    // For now, return the first match
    // In a more sophisticated implementation, we could use additional context
    logger.warn('Ambiguous location detected, using first match', {
      context,
      matchCount: matches.length
    });

    return matches[0];
  }
}

export const locationExtractionService = new LocationExtractionService();
