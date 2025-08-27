import { dataLoader } from '../utils/data-loaders';
import { preprocessingService } from './preprocessing';
import { logger } from '../utils/logger';

export interface ThemeMatch {
  theme: string;
  confidence: number;
  matchedKeywords: string[];
}

export interface ThemeClassificationResult {
  themes: string[];
  matches: ThemeMatch[];
  confidence: number;
}

export class ThemeClassificationService {
  private initialized = false;
  private themeKeywords: Map<string, string[]> = new Map();

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      await dataLoader.loadThemes();
      const themeData = dataLoader.getThemes();

      // Build keyword map for efficient lookup
      for (const [theme, data] of Object.entries(themeData.themes)) {
        this.themeKeywords.set(theme, data.keywords.map(k => k.toLowerCase()));
      }

      this.initialized = true;
      logger.info('Theme classification service initialized', {
        themeCount: this.themeKeywords.size
      });
    } catch (error) {
      logger.error('Failed to initialize theme classification service', error);
      throw error;
    }
  }

  async classifyThemes(
    text: string, 
    userDefinedCategories?: string[]
  ): Promise<ThemeClassificationResult> {
    await this.initialize();

    try {
      // Preprocess text for theme classification
      const processedText = preprocessingService.prepareForThemeClassification(text);
      const tokens = preprocessingService.tokenize(processedText);
      
      // Find theme matches
      const matches = this.findThemeMatches(tokens, processedText);
      
      // Add user-defined categories if provided
      if (userDefinedCategories && userDefinedCategories.length > 0) {
        const userMatches = this.matchUserDefinedCategories(
          tokens, 
          processedText, 
          userDefinedCategories
        );
        matches.push(...userMatches);
      }

      // Sort matches by confidence
      matches.sort((a, b) => b.confidence - a.confidence);

      // Determine final themes
      const themes = this.selectFinalThemes(matches);
      
      // Calculate overall confidence
      const confidence = this.calculateOverallConfidence(matches);

      const result: ThemeClassificationResult = {
        themes,
        matches,
        confidence
      };

      logger.debug('Theme classification completed', {
        originalText: text,
        themes,
        confidence
      });

      return result;
    } catch (error) {
      logger.error('Theme classification error', error);
      
      return {
        themes: ['Miscellaneous'],
        matches: [],
        confidence: 0.0
      };
    }
  }

  private findThemeMatches(tokens: string[], fullText: string): ThemeMatch[] {
    const matches: ThemeMatch[] = [];

    for (const [theme, keywords] of this.themeKeywords.entries()) {
      const matchedKeywords: string[] = [];
      let totalMatches = 0;
      let weightedScore = 0;

      // Check for keyword matches in tokens
      for (const keyword of keywords) {
        const keywordTokens = keyword.toLowerCase().split(' ');
        
        if (keywordTokens.length === 1) {
          // Single word keyword
          if (tokens.includes(keyword)) {
            matchedKeywords.push(keyword);
            totalMatches++;
            weightedScore += this.getKeywordWeight(keyword);
          }
        } else {
          // Multi-word keyword - check in full text
          if (fullText.toLowerCase().includes(keyword)) {
            matchedKeywords.push(keyword);
            totalMatches++;
            weightedScore += this.getKeywordWeight(keyword) * 1.5; // Boost multi-word matches
          }
        }
      }

      if (totalMatches > 0) {
        // Calculate confidence based on matches and keyword relevance
        const confidence = Math.min(
          (weightedScore / keywords.length) * (totalMatches / Math.max(tokens.length, 1)),
          1.0
        );

        matches.push({
          theme,
          confidence,
          matchedKeywords
        });
      }
    }

    return matches;
  }

  private matchUserDefinedCategories(
    tokens: string[], 
    fullText: string, 
    categories: string[]
  ): ThemeMatch[] {
    const matches: ThemeMatch[] = [];

    for (const category of categories) {
      const categoryLower = category.toLowerCase();
      const categoryTokens = categoryLower.split(' ');
      
      let matchFound = false;
      let confidence = 0.0;

      // Check if category appears in text
      if (fullText.toLowerCase().includes(categoryLower)) {
        matchFound = true;
        confidence = 0.9; // High confidence for exact matches
      } else {
        // Check for partial matches
        const matchingTokens = categoryTokens.filter(token => tokens.includes(token));
        if (matchingTokens.length > 0) {
          matchFound = true;
          confidence = (matchingTokens.length / categoryTokens.length) * 0.7;
        }
      }

      if (matchFound) {
        matches.push({
          theme: category,
          confidence,
          matchedKeywords: [category]
        });
      }
    }

    return matches;
  }

  private getKeywordWeight(keyword: string): number {
    // Assign weights based on keyword specificity and importance
    const highValueKeywords = [
      'museum', 'restaurant', 'hotel', 'beach', 'mountain', 'temple', 'castle',
      'hiking', 'diving', 'skiing', 'surfing', 'concert', 'festival'
    ];
    
    const mediumValueKeywords = [
      'food', 'culture', 'nature', 'shopping', 'music', 'art', 'history'
    ];

    if (highValueKeywords.includes(keyword)) {
      return 2.0;
    } else if (mediumValueKeywords.includes(keyword)) {
      return 1.5;
    } else if (keyword.length > 6) {
      return 1.2; // Longer keywords are often more specific
    }
    
    return 1.0;
  }

  private selectFinalThemes(matches: ThemeMatch[]): string[] {
    if (matches.length === 0) {
      return ['Miscellaneous'];
    }

    // Filter matches by minimum confidence threshold
    const significantMatches = matches.filter(match => match.confidence >= 0.1);
    
    if (significantMatches.length === 0) {
      return ['Miscellaneous'];
    }

    // Select top themes, but limit to reasonable number
    const maxThemes = 3;
    const selectedThemes = significantMatches
      .slice(0, maxThemes)
      .map(match => match.theme);

    // Ensure we don't have both general and specific themes
    return this.deduplicateThemes(selectedThemes);
  }

  private deduplicateThemes(themes: string[]): string[] {
    // Remove redundant themes (e.g., if we have both "Food" and "Culture", keep both)
    // This is a simple implementation - could be more sophisticated
    const uniqueThemes = [...new Set(themes)];
    
    // If we have "Miscellaneous" and other themes, remove "Miscellaneous"
    if (uniqueThemes.length > 1 && uniqueThemes.includes('Miscellaneous')) {
      return uniqueThemes.filter(theme => theme !== 'Miscellaneous');
    }
    
    return uniqueThemes;
  }

  private calculateOverallConfidence(matches: ThemeMatch[]): number {
    if (matches.length === 0) {
      return 0.0;
    }

    // Use the highest confidence as the overall confidence
    const maxConfidence = Math.max(...matches.map(m => m.confidence));
    
    // Boost confidence if we have multiple theme matches
    const confidenceBoost = Math.min(matches.length * 0.1, 0.3);
    
    return Math.min(maxConfidence + confidenceBoost, 1.0);
  }

  // Helper method to get available themes
  getAvailableThemes(): string[] {
    return Array.from(this.themeKeywords.keys());
  }

  // Helper method to add custom theme keywords at runtime
  addCustomTheme(theme: string, keywords: string[]): void {
    this.themeKeywords.set(theme, keywords.map(k => k.toLowerCase()));
    logger.info('Custom theme added', { theme, keywordCount: keywords.length });
  }

  // Helper method to get keywords for a specific theme
  getThemeKeywords(theme: string): string[] {
    return this.themeKeywords.get(theme) || [];
  }
}

export const themeClassificationService = new ThemeClassificationService();
