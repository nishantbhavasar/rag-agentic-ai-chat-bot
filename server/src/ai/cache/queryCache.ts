import { RetrievedContext } from "../retriever/retriever.js";

const MAX_CACHE_SIZE = 100;
const CACHE_TTL_MS = 10 * 60 * 1000;

interface CacheEntry {
  value: RetrievedContext;
  expiresAt: number;
}

class QueryCache {
  private cache = new Map<string, CacheEntry>();

  get(query: string): RetrievedContext | null {
    const key = query.toLowerCase().trim();
    const entry = this.cache.get(key);

    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return entry.value;
  }

  set(query: string, value: RetrievedContext): void {
    const key = query.toLowerCase().trim();

    if (this.cache.size >= MAX_CACHE_SIZE) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) this.cache.delete(firstKey);
    }

    this.cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  }

  clear(): void {
    this.cache.clear();
  }
}

export const queryCache = new QueryCache();
