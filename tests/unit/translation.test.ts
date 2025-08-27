import { translationService } from '../../src/modules/translation';

// Mock axios to avoid actual API calls
jest.mock('axios', () => ({
  create: jest.fn(() => ({
    post: jest.fn()
  }))
}));

describe('Translation Module', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('translateToEnglish', () => {
    it('should return original text when language is already English', async () => {
      const englishText = 'I love traveling to Paris';
      
      const result = await translationService.translateToEnglish(englishText);
      
      expect(result.translatedText).toBe(englishText);
      expect(result.detectedLanguage).toBe('en');
      expect(result.confidence).toBe(1.0);
    });

    it('should handle Spanish text with mock translation', async () => {
      const spanishText = 'Me gusta viajar a París';
      
      const result = await translationService.translateToEnglish(spanishText);
      
      expect(result.translatedText).toBe(spanishText); // Mock returns original
      expect(result.detectedLanguage).toBe('es');
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should handle French text with mock translation', async () => {
      const frenchText = 'J\'aime voyager à Paris';
      
      const result = await translationService.translateToEnglish(frenchText);
      
      expect(result.translatedText).toBe(frenchText); // Mock returns original
      expect(result.detectedLanguage).toBe('fr');
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should handle German text with mock translation', async () => {
      const germanText = 'Ich liebe es, nach Paris zu reisen';
      
      const result = await translationService.translateToEnglish(germanText);
      
      expect(result.translatedText).toBe(germanText); // Mock returns original
      expect(result.detectedLanguage).toBe('de');
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should handle Chinese text with mock translation', async () => {
      const chineseText = '我喜欢去巴黎旅行';
      
      const result = await translationService.translateToEnglish(chineseText);
      
      expect(result.translatedText).toBe(chineseText); // Mock returns original
      expect(result.detectedLanguage).toBe('zh');
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should handle Japanese text with mock translation', async () => {
      const japaneseText = 'パリに旅行するのが好きです';
      
      const result = await translationService.translateToEnglish(japaneseText);
      
      expect(result.translatedText).toBe(japaneseText); // Mock returns original
      expect(result.detectedLanguage).toBe('ja');
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should handle empty text gracefully', async () => {
      const result = await translationService.translateToEnglish('');
      
      expect(result.translatedText).toBe('');
      expect(result.detectedLanguage).toBe('en'); // Default to English for empty text
      expect(result.confidence).toBe(1.0);
    });

    it('should handle very short text', async () => {
      const shortText = 'Hi';
      
      const result = await translationService.translateToEnglish(shortText);
      
      expect(result.translatedText).toBe(shortText);
      expect(result.detectedLanguage).toBe('en');
      expect(result.confidence).toBe(1.0);
    });

    it('should return fallback result on translation error', async () => {
      // This test would be more meaningful with actual API mocking
      // For now, we test that the service handles errors gracefully
      const problematicText = 'Some text that might cause issues';
      
      const result = await translationService.translateToEnglish(problematicText);
      
      // Should not throw and should return some result
      expect(result).toBeDefined();
      expect(result.translatedText).toBeDefined();
      expect(result.detectedLanguage).toBeDefined();
      expect(result.confidence).toBeGreaterThanOrEqual(0);
    });
  });

  describe('detectLanguage', () => {
    it('should detect English correctly', async () => {
      const englishText = 'This is a beautiful day in London';
      
      const language = await translationService.detectLanguage(englishText);
      
      expect(language).toBe('en');
    });

    it('should detect Spanish correctly', async () => {
      const spanishText = 'Este es un hermoso día en Madrid';
      
      const language = await translationService.detectLanguage(spanishText);
      
      expect(language).toBe('es');
    });

    it('should detect French correctly', async () => {
      const frenchText = 'C\'est une belle journée à Paris';
      
      const language = await translationService.detectLanguage(frenchText);
      
      expect(language).toBe('fr');
    });

    it('should detect Chinese correctly', async () => {
      const chineseText = '今天是北京美好的一天';
      
      const language = await translationService.detectLanguage(chineseText);
      
      expect(language).toBe('zh');
    });

    it('should default to English for ambiguous text', async () => {
      const ambiguousText = '123 456';
      
      const language = await translationService.detectLanguage(ambiguousText);
      
      expect(language).toBe('en');
    });

    it('should handle empty text gracefully', async () => {
      const language = await translationService.detectLanguage('');
      
      expect(language).toBe('en'); // Default to English
    });
  });
});
