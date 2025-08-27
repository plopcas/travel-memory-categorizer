import { memoryCategorizerService } from '../../src/services/memory-categorizer';

// Mock all the modules
jest.mock('../../src/modules/translation');
jest.mock('../../src/modules/location-extraction');
jest.mock('../../src/modules/time-extraction');
jest.mock('../../src/modules/theme-classification');
jest.mock('../../src/utils/data-loaders');

// Mock implementations
const mockTranslationService = {
  translateToEnglish: jest.fn()
};

const mockLocationExtractionService = {
  initialize: jest.fn(),
  extractLocation: jest.fn()
};

const mockTimeExtractionService = {
  initialize: jest.fn(),
  extractTime: jest.fn()
};

const mockThemeClassificationService = {
  initialize: jest.fn(),
  classifyThemes: jest.fn()
};

// Set up mocks
require('../../src/modules/translation').translationService = mockTranslationService;
require('../../src/modules/location-extraction').locationExtractionService = mockLocationExtractionService;
require('../../src/modules/time-extraction').timeExtractionService = mockTimeExtractionService;
require('../../src/modules/theme-classification').themeClassificationService = mockThemeClassificationService;

describe('Pipeline Orchestrator', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Set up default mock implementations
    mockLocationExtractionService.initialize.mockResolvedValue(undefined);
    mockTimeExtractionService.initialize.mockResolvedValue(undefined);
    mockThemeClassificationService.initialize.mockResolvedValue(undefined);
    
    mockTranslationService.translateToEnglish.mockResolvedValue({
      translatedText: 'coffee in Paris with Anna, 2019',
      detectedLanguage: 'en',
      confidence: 1.0
    });
    
    mockLocationExtractionService.extractLocation.mockResolvedValue({
      location: { country: 'France', city: 'Paris' },
      confidence: 0.9,
      matches: {
        city: { name: 'Paris', confidence: 0.9 },
        country: { name: 'France', confidence: 0.8 }
      }
    });
    
    mockTimeExtractionService.extractTime.mockResolvedValue({
      date: '2019-01-01',
      confidence: 0.8,
      isApproximate: true,
      granularity: 'year'
    });
    
    mockThemeClassificationService.classifyThemes.mockResolvedValue({
      themes: ['Food'],
      matches: [{ theme: 'Food', confidence: 0.7, matchedKeywords: ['coffee'] }],
      confidence: 0.7
    });
  });

  describe('categorizeMemory', () => {
    it('should process a complete memory successfully', async () => {
      const input = {
        text: 'coffee in Paris with Anna, 2019'
      };
      
      const result = await memoryCategorizerService.categorizeMemory(input);
      
      // Verify the memory object structure
      expect(result.memory).toBeDefined();
      expect(result.memory.id).toBeDefined();
      expect(result.memory.original_text).toBe(input.text);
      expect(result.memory.translated_text).toBe('coffee in Paris with Anna, 2019');
      expect(result.memory.location).toEqual({ country: 'France', city: 'Paris' });
      expect(result.memory.date).toBe('2019-01-01');
      expect(result.memory.theme).toEqual(['Food']);
      expect(result.memory.language).toBe('en');
      expect(result.memory.created_at).toBeInstanceOf(Date);
      expect(result.memory.updated_at).toBeInstanceOf(Date);
      
      // Verify processing details
      expect(result.processingDetails).toBeDefined();
      expect(result.processingDetails.translationConfidence).toBe(1.0);
      expect(result.processingDetails.locationConfidence).toBe(0.9);
      expect(result.processingDetails.timeConfidence).toBe(0.8);
      expect(result.processingDetails.themeConfidence).toBe(0.7);
      expect(result.processingDetails.errors).toEqual([]);
    });

    it('should handle memory with metadata hints', async () => {
      const input = {
        text: 'great food experience',
        metadata: {
          date: '2020-08-15',
          location: 'Tokyo',
          tags: ['restaurant', 'sushi']
        }
      };
      
      const result = await memoryCategorizerService.categorizeMemory(input);
      
      expect(result.memory).toBeDefined();
      expect(result.memory.original_text).toBe(input.text);
      
      // Verify that modules were called with metadata
      expect(mockTimeExtractionService.extractTime).toHaveBeenCalledWith(
        expect.any(String),
        '2020-08-15'
      );
      expect(mockThemeClassificationService.classifyThemes).toHaveBeenCalledWith(
        expect.any(String),
        ['restaurant', 'sushi']
      );
    });

    it('should apply defaults when extraction fails', async () => {
      // Mock failed extractions
      mockLocationExtractionService.extractLocation.mockResolvedValue({
        location: { country: 'Unknown' },
        confidence: 0.0,
        matches: {}
      });
      
      mockTimeExtractionService.extractTime.mockResolvedValue({
        date: 'Unknown',
        confidence: 0.0,
        isApproximate: false,
        granularity: 'unknown'
      });
      
      mockThemeClassificationService.classifyThemes.mockResolvedValue({
        themes: ['Miscellaneous'],
        matches: [],
        confidence: 0.0
      });
      
      const input = {
        text: 'some vague travel memory'
      };
      
      const result = await memoryCategorizerService.categorizeMemory(input);
      
      expect(result.memory.location).toEqual({ country: 'Unknown' });
      expect(result.memory.date).toBe('Unknown');
      expect(result.memory.theme).toEqual(['Miscellaneous']);
    });

    it('should handle translation to non-English', async () => {
      mockTranslationService.translateToEnglish.mockResolvedValue({
        translatedText: 'coffee in Paris with Anna, 2019',
        detectedLanguage: 'es',
        confidence: 0.9
      });
      
      const input = {
        text: 'café en París con Anna, 2019'
      };
      
      const result = await memoryCategorizerService.categorizeMemory(input);
      
      expect(result.memory.original_text).toBe('café en París con Anna, 2019');
      expect(result.memory.translated_text).toBe('coffee in Paris with Anna, 2019');
      expect(result.memory.language).toBe('es');
    });

    it('should handle module errors gracefully', async () => {
      // Mock translation error
      mockTranslationService.translateToEnglish.mockRejectedValue(
        new Error('Translation service unavailable')
      );
      
      const input = {
        text: 'some travel memory'
      };
      
      const result = await memoryCategorizerService.categorizeMemory(input);
      
      // Should still return a valid memory object with fallback values
      expect(result.memory).toBeDefined();
      expect(result.memory.original_text).toBe(input.text);
      expect(result.memory.translated_text).toBe(input.text); // Fallback to original
      expect(result.processingDetails.errors.length).toBeGreaterThan(0);
    });

    it('should handle complete pipeline failure', async () => {
      // Mock all services to fail
      mockTranslationService.translateToEnglish.mockRejectedValue(new Error('Translation failed'));
      mockLocationExtractionService.extractLocation.mockRejectedValue(new Error('Location failed'));
      mockTimeExtractionService.extractTime.mockRejectedValue(new Error('Time failed'));
      mockThemeClassificationService.classifyThemes.mockRejectedValue(new Error('Theme failed'));
      
      const input = {
        text: 'some travel memory'
      };
      
      const result = await memoryCategorizerService.categorizeMemory(input);
      
      // Should return fallback memory
      expect(result.memory).toBeDefined();
      expect(result.memory.location).toEqual({ country: 'Unknown' });
      expect(result.memory.date).toBe('Unknown');
      expect(result.memory.theme).toEqual(['Miscellaneous']);
      expect(result.memory.language).toBe('unknown');
      expect(result.processingDetails.errors.length).toBeGreaterThan(0);
    });

    it('should validate memory object before returning', async () => {
      const input = {
        text: 'valid travel memory'
      };
      
      const result = await memoryCategorizerService.categorizeMemory(input);
      
      // Verify all required fields are present
      expect(result.memory.id).toBeDefined();
      expect(typeof result.memory.id).toBe('string');
      expect(result.memory.original_text).toBeDefined();
      expect(result.memory.translated_text).toBeDefined();
      expect(result.memory.location).toBeDefined();
      expect(result.memory.date).toBeDefined();
      expect(result.memory.theme).toBeDefined();
      expect(Array.isArray(result.memory.theme)).toBe(true);
      expect(result.memory.language).toBeDefined();
      expect(result.memory.created_at).toBeInstanceOf(Date);
      expect(result.memory.updated_at).toBeInstanceOf(Date);
    });

    it('should handle empty text input', async () => {
      const input = {
        text: ''
      };
      
      const result = await memoryCategorizerService.categorizeMemory(input);
      
      expect(result.memory).toBeDefined();
      expect(result.memory.original_text).toBe('');
    });

    it('should generate unique IDs for different memories', async () => {
      const input1 = { text: 'first memory' };
      const input2 = { text: 'second memory' };
      
      const result1 = await memoryCategorizerService.categorizeMemory(input1);
      const result2 = await memoryCategorizerService.categorizeMemory(input2);
      
      expect(result1.memory.id).not.toBe(result2.memory.id);
    });
  });
});
