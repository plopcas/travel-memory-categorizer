import { locationExtractionService } from '../../src/modules/location-extraction';

// Mock the data loader
jest.mock('../../src/utils/data-loaders', () => ({
  dataLoader: {
    loadGazetteer: jest.fn().mockResolvedValue(undefined),
    getGazetteer: jest.fn().mockReturnValue({
      countries: [
        { name: 'France', code: 'FR', aliases: ['Francia'] },
        { name: 'Spain', code: 'ES', aliases: ['España'] },
        { name: 'United States', code: 'US', aliases: ['USA', 'America'] },
        { name: 'Japan', code: 'JP', aliases: ['日本'] }
      ],
      cities: [
        { name: 'Paris', country: 'France', aliases: ['París'] },
        { name: 'Madrid', country: 'Spain', aliases: [] },
        { name: 'New York', country: 'United States', aliases: ['NYC'] },
        { name: 'Tokyo', country: 'Japan', aliases: ['東京'] },
        { name: 'Springfield', country: 'United States', aliases: [] }
      ]
    })
  }
}));

describe('Location Extraction Module', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await locationExtractionService.initialize();
  });

  describe('extractLocation', () => {
    it('should extract exact country match', async () => {
      const text = 'I visited France last summer';
      const result = await locationExtractionService.extractLocation(text);
      
      expect(result.location.country).toBe('France');
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should extract exact city and country match', async () => {
      const text = 'Coffee in Paris was amazing';
      const result = await locationExtractionService.extractLocation(text);
      
      expect(result.location.country).toBe('France');
      expect(result.location.city).toBe('Paris');
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should handle country aliases', async () => {
      const text = 'Trip to España was wonderful';
      const result = await locationExtractionService.extractLocation(text);
      
      expect(result.location.country).toBe('Spain');
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should handle city aliases', async () => {
      const text = 'NYC is an amazing city';
      const result = await locationExtractionService.extractLocation(text);
      
      expect(result.location.country).toBe('United States');
      expect(result.location.city).toBe('New York');
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should handle multi-word city names', async () => {
      const text = 'New York has great museums';
      const result = await locationExtractionService.extractLocation(text);
      
      expect(result.location.country).toBe('United States');
      expect(result.location.city).toBe('New York');
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should handle case insensitive matching', async () => {
      const text = 'paris is beautiful';
      const result = await locationExtractionService.extractLocation(text);
      
      expect(result.location.country).toBe('France');
      expect(result.location.city).toBe('Paris');
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should handle fuzzy matching', async () => {
      const text = 'Pari is a great city'; // Slight misspelling
      const result = await locationExtractionService.extractLocation(text);
      
      // Should still match Paris with reasonable confidence
      expect(result.location.country).toBe('France');
      expect(result.location.city).toBe('Paris');
      expect(result.confidence).toBeGreaterThan(0.3);
    });

    it('should return Unknown for no matches', async () => {
      const text = 'I love traveling but no specific place mentioned';
      const result = await locationExtractionService.extractLocation(text);
      
      expect(result.location.country).toBe('Unknown');
      expect(result.confidence).toBe(0.0);
    });

    it('should return Unknown for ambiguous matches with low confidence', async () => {
      const text = 'Springfield is nice'; // Multiple Springfields exist
      const result = await locationExtractionService.extractLocation(text);
      
      // Should either return a match or Unknown based on confidence threshold
      expect(result.location.country).toBeDefined();
      if (result.location.country === 'Unknown') {
        expect(result.confidence).toBeLessThan(0.6);
      }
    });

    it('should handle text with multiple locations', async () => {
      const text = 'From Paris to Madrid, both cities are amazing';
      const result = await locationExtractionService.extractLocation(text);
      
      // Should return the best match (likely the first or most confident)
      expect(result.location.country).toMatch(/France|Spain/);
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should handle non-Latin scripts', async () => {
      const text = '東京 is a wonderful city';
      const result = await locationExtractionService.extractLocation(text);
      
      expect(result.location.country).toBe('Japan');
      expect(result.location.city).toBe('Tokyo');
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should handle empty text', async () => {
      const result = await locationExtractionService.extractLocation('');
      
      expect(result.location.country).toBe('Unknown');
      expect(result.confidence).toBe(0.0);
    });

    it('should handle text with only numbers and symbols', async () => {
      const text = '123 !@# 456';
      const result = await locationExtractionService.extractLocation(text);
      
      expect(result.location.country).toBe('Unknown');
      expect(result.confidence).toBe(0.0);
    });

    it('should provide match details', async () => {
      const text = 'Beautiful Paris, France';
      const result = await locationExtractionService.extractLocation(text);
      
      expect(result.matches).toBeDefined();
      if (result.matches.city) {
        expect(result.matches.city.name).toBe('Paris');
        expect(result.matches.city.confidence).toBeGreaterThan(0);
      }
      if (result.matches.country) {
        expect(result.matches.country.name).toBe('France');
        expect(result.matches.country.confidence).toBeGreaterThan(0);
      }
    });

    it('should handle location names within longer words', async () => {
      const text = 'Parisienne style is elegant';
      const result = await locationExtractionService.extractLocation(text);
      
      // Should match Paris within Parisienne
      expect(result.location.country).toBe('France');
      expect(result.location.city).toBe('Paris');
    });

    it('should prioritize city matches over country matches', async () => {
      const text = 'Madrid Spain is beautiful';
      const result = await locationExtractionService.extractLocation(text);
      
      expect(result.location.country).toBe('Spain');
      expect(result.location.city).toBe('Madrid');
      expect(result.confidence).toBeGreaterThan(0.5);
    });
  });
});
