import { preprocessingService } from '../../src/modules/preprocessing';

describe('Preprocessing Module', () => {
  describe('normalizeText', () => {
    it('should normalize excessive whitespace', () => {
      const input = 'This   has    too     much   whitespace';
      const result = preprocessingService.normalizeText(input);
      
      expect(result).toBe('This has too much whitespace');
    });

    it('should normalize line breaks', () => {
      const input = 'Line one\nLine two\r\nLine three';
      const result = preprocessingService.normalizeText(input);
      
      expect(result).toBe('Line one Line two Line three');
    });

    it('should normalize quotes', () => {
      const input = '"Smart quotes" and \'single quotes\'';
      const result = preprocessingService.normalizeText(input);

      expect(result).toBe('"Smart quotes" and "single quotes"');
    });

    it('should normalize dashes', () => {
      const input = 'En dash – and em dash — here';
      const result = preprocessingService.normalizeText(input);
      
      expect(result).toBe('En dash - and em dash - here');
    });

    it('should normalize ellipsis', () => {
      const input = 'Wait… for it';
      const result = preprocessingService.normalizeText(input);
      
      expect(result).toBe('Wait... for it');
    });

    it('should clean excessive punctuation', () => {
      const input = 'Amazing!!! Really??? Yes....... definitely!!!';
      const result = preprocessingService.normalizeText(input);
      
      expect(result).toBe('Amazing! Really? Yes... definitely!');
    });

    it('should trim whitespace', () => {
      const input = '   Leading and trailing spaces   ';
      const result = preprocessingService.normalizeText(input);
      
      expect(result).toBe('Leading and trailing spaces');
    });

    it('should handle empty input', () => {
      const result = preprocessingService.normalizeText('');
      expect(result).toBe('');
    });

    it('should handle multilingual text', () => {
      const input = 'Café  in  París,   España';
      const result = preprocessingService.normalizeText(input);
      
      expect(result).toBe('Café in París, España');
    });
  });

  describe('toLowerCase', () => {
    it('should convert text to lowercase', () => {
      const input = 'PARIS, France';
      const result = preprocessingService.toLowerCase(input);
      
      expect(result).toBe('paris, france');
    });

    it('should handle mixed case', () => {
      const input = 'CaFé In PaRiS';
      const result = preprocessingService.toLowerCase(input);
      
      expect(result).toBe('café in paris');
    });

    it('should handle empty input', () => {
      const result = preprocessingService.toLowerCase('');
      expect(result).toBe('');
    });
  });

  describe('tokenize', () => {
    it('should tokenize simple text', () => {
      const input = 'coffee in Paris with Anna';
      const result = preprocessingService.tokenize(input);
      
      expect(result).toEqual(['coffee', 'in', 'paris', 'with', 'anna']);
    });

    it('should handle punctuation', () => {
      const input = 'Great food, amazing views!';
      const result = preprocessingService.tokenize(input);
      
      expect(result).toEqual(['great', 'food', 'amazing', 'views']);
    });

    it('should handle numbers and letters', () => {
      const input = 'Trip to Paris in 2019';
      const result = preprocessingService.tokenize(input);
      
      expect(result).toEqual(['trip', 'to', 'paris', 'in', '2019']);
    });

    it('should filter out empty tokens', () => {
      const input = 'word1   word2,,,word3';
      const result = preprocessingService.tokenize(input);
      
      expect(result).toEqual(['word1', 'word2', 'word3']);
    });

    it('should handle multilingual text', () => {
      const input = 'Café París España';
      const result = preprocessingService.tokenize(input);
      
      expect(result).toEqual(['café', 'parís', 'españa']);
    });

    it('should handle empty input', () => {
      const result = preprocessingService.tokenize('');
      expect(result).toEqual([]);
    });
  });

  describe('extractPhrases', () => {
    it('should extract 2-word phrases', () => {
      const tokens = ['coffee', 'in', 'paris', 'with', 'anna'];
      const result = preprocessingService.extractPhrases(tokens, 2, 2);
      
      expect(result).toEqual([
        'coffee in',
        'in paris',
        'paris with',
        'with anna'
      ]);
    });

    it('should extract phrases of different lengths', () => {
      const tokens = ['great', 'food', 'in', 'paris'];
      const result = preprocessingService.extractPhrases(tokens, 2, 3);
      
      expect(result).toEqual([
        'great food',
        'food in',
        'in paris',
        'great food in',
        'food in paris'
      ]);
    });

    it('should handle insufficient tokens', () => {
      const tokens = ['paris'];
      const result = preprocessingService.extractPhrases(tokens, 2, 3);
      
      expect(result).toEqual([]);
    });

    it('should handle empty tokens', () => {
      const result = preprocessingService.extractPhrases([], 2, 3);
      expect(result).toEqual([]);
    });
  });

  describe('removeStopWords', () => {
    it('should remove common stop words', () => {
      const tokens = ['i', 'went', 'to', 'the', 'beautiful', 'paris'];
      const result = preprocessingService.removeStopWords(tokens);
      
      expect(result).toEqual(['went', 'beautiful', 'paris']);
    });

    it('should preserve important words', () => {
      const tokens = ['coffee', 'museum', 'hiking', 'restaurant'];
      const result = preprocessingService.removeStopWords(tokens);
      
      expect(result).toEqual(['coffee', 'museum', 'hiking', 'restaurant']);
    });

    it('should handle mixed case stop words', () => {
      const tokens = ['The', 'GREAT', 'and', 'BEAUTIFUL', 'Paris'];
      const result = preprocessingService.removeStopWords(tokens);
      
      expect(result).toEqual(['GREAT', 'BEAUTIFUL', 'Paris']);
    });

    it('should handle empty input', () => {
      const result = preprocessingService.removeStopWords([]);
      expect(result).toEqual([]);
    });
  });

  describe('process', () => {
    it('should perform complete preprocessing pipeline', () => {
      const input = '  Amazing   coffee in Paris!!! Really great...  ';
      const result = preprocessingService.process(input);
      
      expect(result.normalizedText).toBe('Amazing coffee in Paris! Really great...');
      expect(result.tokens).toEqual(['amazing', 'coffee', 'in', 'paris', 'really', 'great']);
      expect(result.originalLength).toBe(input.length);
      expect(result.processedLength).toBe(result.normalizedText.length);
    });

    it('should handle multilingual input', () => {
      const input = 'Café en París, España 2019';
      const result = preprocessingService.process(input);
      
      expect(result.normalizedText).toBe('Café en París, España 2019');
      expect(result.tokens).toEqual(['café', 'en', 'parís', 'españa', '2019']);
    });

    it('should handle empty input', () => {
      const result = preprocessingService.process('');
      
      expect(result.normalizedText).toBe('');
      expect(result.tokens).toEqual([]);
      expect(result.originalLength).toBe(0);
      expect(result.processedLength).toBe(0);
    });
  });

  describe('specialized preparation methods', () => {
    it('should prepare text for location extraction', () => {
      const input = 'I visited the beautiful Paris, France last year';
      const result = preprocessingService.prepareForLocationExtraction(input);
      
      // Should preserve capitalization for location names
      expect(result).toContain('Paris');
      expect(result).toContain('France');
    });

    it('should prepare text for theme classification', () => {
      const input = 'I went to the amazing restaurant and had great food';
      const result = preprocessingService.prepareForThemeClassification(input);
      
      // Should remove stop words and focus on meaningful terms
      expect(result).toContain('restaurant');
      expect(result).toContain('food');
      expect(result).not.toContain('the');
      expect(result).not.toContain('and');
    });
  });
});
