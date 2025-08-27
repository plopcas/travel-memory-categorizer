import * as fs from 'fs';
import * as path from 'path';
import { logger } from './logger';

export interface Country {
  name: string;
  code: string;
  aliases: string[];
}

export interface City {
  name: string;
  country: string;
  aliases: string[];
}

export interface GazetteerData {
  countries: Country[];
  cities: City[];
}

export interface ThemeData {
  themes: Record<string, {
    keywords: string[];
  }>;
}

class DataLoader {
  private gazetteerData: GazetteerData | null = null;
  private themeData: ThemeData | null = null;

  async loadGazetteer(): Promise<GazetteerData> {
    if (this.gazetteerData) {
      return this.gazetteerData;
    }

    try {
      const filePath = path.join(process.cwd(), 'data', 'gazetteer', 'places.json');
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      this.gazetteerData = JSON.parse(fileContent) as GazetteerData;
      
      logger.info('Gazetteer data loaded', {
        countries: this.gazetteerData.countries.length,
        cities: this.gazetteerData.cities.length
      });

      return this.gazetteerData;
    } catch (error) {
      logger.error('Failed to load gazetteer data', error);
      throw new Error('Failed to load gazetteer data');
    }
  }

  async loadThemes(): Promise<ThemeData> {
    if (this.themeData) {
      return this.themeData;
    }

    try {
      const filePath = path.join(process.cwd(), 'data', 'themes', 'themes.json');
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      this.themeData = JSON.parse(fileContent) as ThemeData;
      
      const themeCount = Object.keys(this.themeData.themes).length;
      const totalKeywords = Object.values(this.themeData.themes)
        .reduce((sum, theme) => sum + theme.keywords.length, 0);

      logger.info('Theme data loaded', {
        themes: themeCount,
        totalKeywords
      });

      return this.themeData;
    } catch (error) {
      logger.error('Failed to load theme data', error);
      throw new Error('Failed to load theme data');
    }
  }

  getGazetteer(): GazetteerData {
    if (!this.gazetteerData) {
      throw new Error('Gazetteer data not loaded. Call loadGazetteer() first.');
    }
    return this.gazetteerData;
  }

  getThemes(): ThemeData {
    if (!this.themeData) {
      throw new Error('Theme data not loaded. Call loadThemes() first.');
    }
    return this.themeData;
  }

  // Utility methods for searching
  findCountryByName(name: string): Country | null {
    const gazetteer = this.getGazetteer();
    const normalizedName = name.toLowerCase().trim();

    return gazetteer.countries.find(country => {
      const countryName = country.name.toLowerCase();
      const aliases = country.aliases.map(alias => alias.toLowerCase());
      
      return countryName === normalizedName || 
             aliases.includes(normalizedName) ||
             countryName.includes(normalizedName) ||
             aliases.some(alias => alias.includes(normalizedName));
    }) || null;
  }

  findCityByName(name: string, countryHint?: string): City | null {
    const gazetteer = this.getGazetteer();
    const normalizedName = name.toLowerCase().trim();
    const normalizedCountryHint = countryHint?.toLowerCase().trim();

    const matchingCities = gazetteer.cities.filter(city => {
      const cityName = city.name.toLowerCase();
      const aliases = city.aliases.map(alias => alias.toLowerCase());
      
      const nameMatches = cityName === normalizedName || 
                         aliases.includes(normalizedName) ||
                         cityName.includes(normalizedName) ||
                         aliases.some(alias => alias.includes(normalizedName));

      if (!nameMatches) return false;

      // If country hint provided, prefer cities in that country
      if (normalizedCountryHint) {
        const cityCountry = city.country.toLowerCase();
        return cityCountry.includes(normalizedCountryHint);
      }

      return true;
    });

    // Return the first match, or null if no matches
    return matchingCities[0] || null;
  }

  getThemeKeywords(theme: string): string[] {
    const themes = this.getThemes();
    return themes.themes[theme]?.keywords || [];
  }

  getAllThemeNames(): string[] {
    const themes = this.getThemes();
    return Object.keys(themes.themes);
  }
}

export const dataLoader = new DataLoader();
