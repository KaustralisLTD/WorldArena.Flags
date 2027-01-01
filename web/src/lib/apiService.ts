import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { Country } from './gameStore';
import { getCountryTranslation } from './countryTranslations';

// API Configuration
const REST_COUNTRIES_BASE_URL = 'https://restcountries.com/v3.1';
const BACKEND_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

// Cache configuration
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours
const CACHE_KEY_PREFIX = 'flags-world-cache';

interface CacheItem<T> {
  data: T;
  timestamp: number;
  language: string;
}

interface RestCountryData {
  cca2: string;
  name: {
    common: string;
    official: string;
    nativeName?: Record<string, { official: string; common: string }>;
  };
  flags: {
    png: string;
    svg: string;
    alt?: string;
  };
  region: string;
  subregion?: string;
  capital?: string[];
  population: number;
  area: number;
  languages?: Record<string, string>;
  currencies?: Record<string, { name: string; symbol?: string }>;
  translations?: Record<string, { official: string; common: string }>;
}

class ApiService {
  private restCountriesApi: AxiosInstance;
  private backendApi: AxiosInstance;
  private cache: Map<string, CacheItem<any>> = new Map();

  constructor() {
    // REST Countries API client
    this.restCountriesApi = axios.create({
      baseURL: REST_COUNTRIES_BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Backend API client
    this.backendApi = axios.create({
      baseURL: BACKEND_BASE_URL,
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Setup interceptors
    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    // Request interceptor for backend API
    this.backendApi.interceptors.request.use(
      (config) => {
        const token = this.getAuthToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    const handleError = (error: any) => {
      if (error.response?.status === 401) {
        this.clearAuthToken();
        // Redirect to login if needed
      }
      
      if (error.code === 'NETWORK_ERROR' || !navigator.onLine) {
        console.warn('Network error, falling back to cache');
        throw new Error('NETWORK_ERROR');
      }
      
      return Promise.reject(error);
    };

    this.restCountriesApi.interceptors.response.use(
      (response) => response,
      handleError
    );

    this.backendApi.interceptors.response.use(
      (response) => response,
      handleError
    );
  }

  // Cache management
  private getCacheKey(key: string, language: string = 'en'): string {
    return `${CACHE_KEY_PREFIX}-${key}-${language}`;
  }

  private getFromCache<T>(key: string, language: string = 'en'): T | null {
    try {
      const cacheKey = this.getCacheKey(key, language);
      const cached = localStorage.getItem(cacheKey);
      
      if (!cached) return null;
      
      const item: CacheItem<T> = JSON.parse(cached);
      const now = Date.now();
      
      if (now - item.timestamp > CACHE_DURATION) {
        localStorage.removeItem(cacheKey);
        return null;
      }
      
      return item.data;
    } catch (error) {
      console.error('Cache read error:', error);
      return null;
    }
  }

  private setCache<T>(key: string, data: T, language: string = 'en'): void {
    try {
      const cacheKey = this.getCacheKey(key, language);
      const item: CacheItem<T> = {
        data,
        timestamp: Date.now(),
        language,
      };
      localStorage.setItem(cacheKey, JSON.stringify(item));
    } catch (error) {
      console.error('Cache write error:', error);
    }
  }

  // Auth token management
  private getAuthToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  private setAuthToken(token: string): void {
    localStorage.setItem('auth_token', token);
  }

  private clearAuthToken(): void {
    localStorage.removeItem('auth_token');
  }

  // Transform REST Countries data to our format
  private transformCountryData(data: RestCountryData, language: string = 'ru'): Country {
    const getTranslatedName = (country: RestCountryData, lang: string): string => {
      // Отладочная информация для украинского языка
      if (lang === 'uk') {
        console.log(`\n=== Ukrainian Translation Debug ===`);
        console.log(`Country: ${country.name.common}`);
        console.log(`Language: ${lang}`);
      }
      
      // Сначала пробуем получить ручной перевод для украинского и каталанского
      const manualTranslation = getCountryTranslation(country.name.common, lang);
      if (manualTranslation) {
        console.log(`Using manual translation for ${country.name.common} (${lang}): ${manualTranslation}`);
        return manualTranslation;
      }
      
      if (lang === 'uk') {
        console.log(`No manual translation found for ${country.name.common}`);
      }
      
      // Правильный маппинг языковых кодов для REST Countries API v3.1
      const langMapping: Record<string, string> = {
        'en': 'eng',  // English
        'es': 'spa',  // Spanish
        'uk': 'ukr',  // Ukrainian
        'ca': 'cat',  // Catalan
        'ru': 'rus',  // Russian
        'zh': 'zho'   // Chinese
      };
      
      const apiLangCode = langMapping[lang] || 'eng';
      
      if (lang === 'uk') {
        console.log(`API language code: ${apiLangCode}`);
        console.log(`Available translations:`, Object.keys(country.translations || {}));
        console.log(`Ukrainian translation from API:`, country.translations?.[apiLangCode]?.common);
        console.log(`=================================\n`);
      }
      
      // Отладочная информация
      if (country.cca2 === 'EG') {
        console.log(`Egypt translation for ${lang} (${apiLangCode}):`, 
          country.translations?.[apiLangCode]?.common || 'not found');
      }
      
      // Пробуем получить перевод из REST Countries API
      if (country.translations && country.translations[apiLangCode]) {
        return country.translations[apiLangCode].common;
      }
      
      // Fallback на английское название
      if (country.translations && country.translations['eng']) {
        return country.translations['eng'].common;
      }
      
      // Последний fallback на оригинальное название
      return country.name.common;
    };

    return {
      code: data.cca2.toLowerCase(),
      name: getTranslatedName(data, language),
      flag: data.flags.svg || data.flags.png,
      region: data.region,
      subregion: data.subregion,
      capital: data.cca2.toUpperCase() === 'GQ' ? ['Ciudad de la Paz'] : data.capital,
      population: data.population,
      area: data.area,
      languages: data.languages,
      currencies: data.currencies,
    };
  }

  // Public API methods
  async getAllCountries(language: string = 'ru'): Promise<Country[]> {
    const cacheKey = 'bundled-countries-v2';
    const cached = this.getFromCache<Country[]>(cacheKey, language);
    if (cached) return cached;
    const response = await fetch('/data/countries.json');
    if (!response.ok) throw new Error('Country catalog is unavailable');
    const data: Country[] = await response.json();
    const names = new Intl.DisplayNames([language], { type: 'region' });
    const countries = data.map(country => ({ ...country,
      name: names.of(country.code.toUpperCase()) || country.name
    })).sort((a, b) => a.name.localeCompare(b.name, language));
    this.setCache(cacheKey, countries, language);
    return countries;
  }

  async getCountriesByRegion(region: string, language: string = 'ru'): Promise<Country[]> {
    const cacheKey = `region-v2-${region}`;
    
    // Try cache first
    const cached = this.getFromCache<Country[]>(cacheKey, language);
    if (cached) {
      return cached;
    }

    try {
      const response: AxiosResponse<RestCountryData[]> = await this.restCountriesApi.get(
        `/region/${region}?fields=name,cca2,flags,translations,region,subregion,capital,population,area,languages,currencies`
      );

      const countries = response.data
        .map(country => this.transformCountryData(country, language))
        .filter(country => country.flag && country.name)
        .sort((a, b) => a.name.localeCompare(b.name));

      // Cache the result
      this.setCache(cacheKey, countries, language);
      
      return countries;
    } catch (error) {
      console.error(`Failed to fetch countries for region ${region}:`, error);
      
      // Fallback to all countries and filter
      const allCountries = await this.getAllCountries(language);
      return allCountries.filter(country => 
        country.region.toLowerCase() === region.toLowerCase()
      );
    }
  }

  async searchCountries(query: string, language: string = 'ru'): Promise<Country[]> {
    try {
      const response: AxiosResponse<RestCountryData[]> = await this.restCountriesApi.get(
        `/name/${encodeURIComponent(query)}?fields=name,cca2,flags,translations,region,subregion,capital,population,area,languages,currencies`
      );

      return response.data
        .map(country => this.transformCountryData(country, language))
        .filter(country => country.flag && country.name)
        .sort((a, b) => a.name.localeCompare(b.name));
    } catch (error) {
      console.error(`Failed to search countries for query ${query}:`, error);
      
      // Fallback to local search in cached data
      const allCountries = await this.getAllCountries(language);
      return allCountries.filter(country =>
        country.name.toLowerCase().includes(query.toLowerCase())
      );
    }
  }

  // Backend API methods (for user data, statistics, etc.)
  async login(email: string, password: string): Promise<{ token: string; user: any }> {
    try {
      const response = await this.backendApi.post('/auth/login', {
        email,
        password,
      });

      const { token, user } = response.data;
      this.setAuthToken(token);
      
      return { token, user };
    } catch (error) {
      console.error('Login failed:', error);
      throw new Error('Login failed');
    }
  }

  async register(email: string, password: string, name: string): Promise<{ token: string; user: any }> {
    try {
      const response = await this.backendApi.post('/auth/register', {
        email,
        password,
        name,
      });

      const { token, user } = response.data;
      this.setAuthToken(token);
      
      return { token, user };
    } catch (error) {
      console.error('Registration failed:', error);
      throw new Error('Registration failed');
    }
  }

  async logout(): Promise<void> {
    this.clearAuthToken();
  }

  async saveGameResult(gameData: any): Promise<void> {
    try {
      await this.backendApi.post('/games', gameData);
    } catch (error) {
      console.error('Failed to save game result:', error);
      // Store locally for later sync
      this.storeOfflineGameResult(gameData);
    }
  }

  async getUserStatistics(): Promise<any> {
    try {
      const response = await this.backendApi.get('/statistics');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch user statistics:', error);
      return null;
    }
  }

  async syncOfflineData(): Promise<void> {
    try {
      const offlineData = this.getOfflineGameResults();
      if (offlineData.length > 0) {
        await this.backendApi.post('/games/sync', { games: offlineData });
        this.clearOfflineGameResults();
      }
    } catch (error) {
      console.error('Failed to sync offline data:', error);
    }
  }

  // Offline data management
  private storeOfflineGameResult(gameData: any): void {
    try {
      const key = 'offline-game-results';
      const existing = JSON.parse(localStorage.getItem(key) || '[]');
      existing.push({ ...gameData, timestamp: Date.now() });
      localStorage.setItem(key, JSON.stringify(existing));
    } catch (error) {
      console.error('Failed to store offline game result:', error);
    }
  }

  private getOfflineGameResults(): any[] {
    try {
      const key = 'offline-game-results';
      return JSON.parse(localStorage.getItem(key) || '[]');
    } catch (error) {
      console.error('Failed to get offline game results:', error);
      return [];
    }
  }

  private clearOfflineGameResults(): void {
    try {
      localStorage.removeItem('offline-game-results');
    } catch (error) {
      console.error('Failed to clear offline game results:', error);
    }
  }

  // Network status
  isOnline(): boolean {
    return navigator.onLine;
  }

  // Clear all cache
  clearCache(): void {
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith(CACHE_KEY_PREFIX)) {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.error('Failed to clear cache:', error);
    }
  }

  // Принудительное обновление стран для конкретного языка
  async forceRefreshCountries(language: string = 'ru'): Promise<Country[]> {
    const cacheKey = 'all-countries';
    
    // Удаляем из кэша данные для этого языка
    try {
      const specificCacheKey = this.getCacheKey(cacheKey, language);
      localStorage.removeItem(specificCacheKey);
      console.log(`Cleared cache for language: ${language}`);
    } catch (error) {
      console.error('Failed to clear specific cache:', error);
    }
    
    // Загружаем данные заново
    return this.getAllCountries(language);
  }
}

// Export singleton instance
export const apiService = new ApiService();
export default apiService; 