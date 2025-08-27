import axios from 'axios';
import config from '../config';
import { logger } from '../utils/logger';

export interface TranslationResult {
  translatedText: string;
  detectedLanguage: string;
  confidence?: number;
}

export interface TranslationProvider {
  translate(text: string, targetLanguage?: string): Promise<TranslationResult>;
  detectLanguage(text: string): Promise<string>;
}

// Simple language detection based on character patterns
class SimpleLanguageDetector {
  detectLanguage(text: string): string {
    const normalizedText = text.toLowerCase();
    
    // Check for common patterns
    if (/[一-龯]/.test(text)) return 'zh'; // Chinese characters
    if (/[ひらがなカタカナ]/.test(text)) return 'ja'; // Japanese hiragana/katakana
    if (/[가-힣]/.test(text)) return 'ko'; // Korean
    if (/[а-яё]/.test(normalizedText)) return 'ru'; // Cyrillic
    if (/[α-ωάέήίόύώ]/.test(normalizedText)) return 'el'; // Greek
    if (/[أ-ي]/.test(text)) return 'ar'; // Arabic
    if (/[ก-๙]/.test(text)) return 'th'; // Thai
    
    // European language patterns
    if (/\b(el|la|los|las|un|una|de|del|en|con|por|para|que|es|está|son|están)\b/.test(normalizedText)) return 'es';
    if (/\b(le|la|les|un|une|de|du|des|et|est|sont|avec|pour|que|dans|sur)\b/.test(normalizedText)) return 'fr';
    if (/\b(der|die|das|ein|eine|und|ist|sind|mit|für|von|zu|auf|in)\b/.test(normalizedText)) return 'de';
    if (/\b(il|la|le|un|una|di|del|della|e|è|sono|con|per|che|in|su)\b/.test(normalizedText)) return 'it';
    if (/\b(o|a|os|as|um|uma|de|do|da|dos|das|e|é|são|com|para|que|em|no|na)\b/.test(normalizedText)) return 'pt';
    
    // Default to English
    return 'en';
  }
}

class MockTranslationProvider implements TranslationProvider {
  private detector = new SimpleLanguageDetector();

  async translate(text: string, targetLanguage: string = 'en'): Promise<TranslationResult> {
    const detectedLanguage = this.detector.detectLanguage(text);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // If already in target language, return as-is
    if (detectedLanguage === targetLanguage) {
      return {
        translatedText: text,
        detectedLanguage,
        confidence: 0.95
      };
    }
    
    // Mock translation - in real implementation, this would call external API
    return {
      translatedText: text, // For mock, return original text
      detectedLanguage,
      confidence: 0.85
    };
  }

  async detectLanguage(text: string): Promise<string> {
    return this.detector.detectLanguage(text);
  }
}

class GoogleTranslationProvider implements TranslationProvider {
  private client: any;
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.client = axios.create({
      baseURL: 'https://translation.googleapis.com/language/translate/v2',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  async translate(text: string, targetLanguage: string = 'en'): Promise<TranslationResult> {
    try {
      const response = await this.client.post('', {
        q: text,
        target: targetLanguage,
        key: this.apiKey,
      });

      const translation = response.data.data.translations[0];
      
      return {
        translatedText: translation.translatedText,
        detectedLanguage: translation.detectedSourceLanguage || 'unknown',
        confidence: 0.9
      };
    } catch (error) {
      logger.error('Google Translation API error', error);
      throw new Error('Translation failed');
    }
  }

  async detectLanguage(text: string): Promise<string> {
    try {
      const response = await this.client.post('/detect', {
        q: text,
        key: this.apiKey,
      });

      const detection = response.data.data.detections[0][0];
      return detection.language;
    } catch (error) {
      logger.error('Google Language Detection API error', error);
      throw new Error('Language detection failed');
    }
  }
}

class DeepLTranslationProvider implements TranslationProvider {
  private client: any;
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.client = axios.create({
      baseURL: 'https://api-free.deepl.com/v2',
      timeout: 10000,
      headers: {
        'Authorization': `DeepL-Auth-Key ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });
  }

  async translate(text: string, targetLanguage: string = 'EN'): Promise<TranslationResult> {
    try {
      const response = await this.client.post('/translate', {
        text: [text],
        target_lang: targetLanguage.toUpperCase(),
      });

      const translation = response.data.translations[0];
      
      return {
        translatedText: translation.text,
        detectedLanguage: translation.detected_source_language?.toLowerCase() || 'unknown',
        confidence: 0.9
      };
    } catch (error) {
      logger.error('DeepL Translation API error', error);
      throw new Error('Translation failed');
    }
  }

  async detectLanguage(text: string): Promise<string> {
    // DeepL doesn't have a separate detection endpoint, so we use translate with auto-detect
    try {
      const result = await this.translate(text, 'EN');
      return result.detectedLanguage;
    } catch (error) {
      logger.error('DeepL Language Detection error', error);
      throw new Error('Language detection failed');
    }
  }
}

class TranslationService {
  private provider: TranslationProvider;

  constructor() {
    this.provider = this.createProvider();
  }

  private createProvider(): TranslationProvider {
    switch (config.translation.provider) {
      case 'google':
        if (!config.translation.apiKey) {
          throw new Error('Google Translation API key is required');
        }
        return new GoogleTranslationProvider(config.translation.apiKey);
      
      case 'deepl':
        if (!config.translation.apiKey) {
          throw new Error('DeepL API key is required');
        }
        return new DeepLTranslationProvider(config.translation.apiKey);
      
      case 'mock':
      default:
        return new MockTranslationProvider();
    }
  }

  async translateToEnglish(text: string): Promise<TranslationResult> {
    try {
      // First detect language
      const detectedLanguage = await this.provider.detectLanguage(text);
      
      // If already English, return as-is
      if (detectedLanguage === 'en') {
        return {
          translatedText: text,
          detectedLanguage: 'en',
          confidence: 1.0
        };
      }

      // Translate to English
      const result = await this.provider.translate(text, 'en');
      
      logger.debug('Translation completed', {
        originalLanguage: detectedLanguage,
        targetLanguage: 'en',
        confidence: result.confidence
      });

      return result;
    } catch (error) {
      logger.error('Translation service error', error);
      
      // Fallback: return original text
      return {
        translatedText: text,
        detectedLanguage: 'unknown',
        confidence: 0.0
      };
    }
  }

  async detectLanguage(text: string): Promise<string> {
    try {
      return await this.provider.detectLanguage(text);
    } catch (error) {
      logger.error('Language detection error', error);
      return 'unknown';
    }
  }
}

export const translationService = new TranslationService();
