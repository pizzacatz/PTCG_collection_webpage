import type { PokemonCard } from '../models/card';

const BASE_URL = 'https://api.pokemontcg.io/v2/cards';

export interface SearchParams {
  query: string;
  format: 'standard' | 'standard_current' | 'expanded' | 'all';
  supertype?: 'all' | 'Pokémon' | 'Trainer' | 'Energy';
}

class PokemonApiService {
  // In-memory cache for queries in the current session
  private searchCache = new Map<string, PokemonCard[]>();

  /**
   * Retrieves the locally saved user API key from localStorage.
   */
  public getApiKey(): string {
    return localStorage.getItem('ptcg_api_key') || '';
  }

  /**
   * Saves the user API key in localStorage.
   */
  public setApiKey(key: string): void {
    if (!key) {
      localStorage.removeItem('ptcg_api_key');
    } else {
      localStorage.setItem('ptcg_api_key', key.trim());
    }
  }

  /**
   * Clears the in-memory search cache.
   */
  public clearCache(): void {
    this.searchCache.clear();
  }

  /**
   * Searches for cards matching the name and format filter.
   */
  public async searchCards(params: SearchParams): Promise<PokemonCard[]> {
    const trimmedQuery = params.query.trim();
    if (trimmedQuery.length < 3) {
      return [];
    }

    // Generate unique cache key
    // Generate unique cache key
    const cacheKey = `${trimmedQuery.toLowerCase()}_${params.format}_${params.supertype || 'all'}`;
    if (this.searchCache.has(cacheKey)) {
      return this.searchCache.get(cacheKey) || [];
    }

    // Build Lucene query for Pokémon TCG API v2
    // Search is case-insensitive by default in the API, using wildcard for flexible matching
    let queryParts = `name:"*${trimmedQuery}*"`;

    if (params.format === 'standard' || params.format === 'standard_current') {
      queryParts += ' legalities.standard:Legal';
    } else if (params.format === 'expanded') {
      queryParts += ' legalities.expanded:Legal';
    }

    if (params.supertype && params.supertype !== 'all') {
      // Map 'Pokémon' accent and ensure correct case-insensitive API value
      const apiSupertype = params.supertype === 'Pokémon' ? 'pokemon' : params.supertype.toLowerCase();
      queryParts += ` supertype:${apiSupertype}`;
    }

    // Build query URL
    const url = new URL(BASE_URL);
    url.searchParams.append('q', queryParts);
    url.searchParams.append('pageSize', '150'); // Safe page size for responsive search results
    url.searchParams.append('orderBy', '-set.releaseDate,name');

    // Build headers (attach API key if available)
    const headers: HeadersInit = {};
    const apiKey = this.getApiKey();
    if (apiKey) {
      headers['X-Api-Key'] = apiKey;
    }

    try {
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('You have hit the Pokémon TCG API rate limit. Please try again in a minute or add an API key in Settings.');
        }
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      const json = await response.json();
      const cards: PokemonCard[] = json.data || [];

      // Save to cache
      this.searchCache.set(cacheKey, cards);

      return cards;
    } catch (error) {
      console.error('Failed fetching cards from API:', error);
      throw error;
    }
  }
}

export const pokemonApi = new PokemonApiService();
export default pokemonApi;
