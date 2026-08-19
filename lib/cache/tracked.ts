export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  totalEntries: number;
  memoryUsage: number;
  evictions: number;
}

const stats = {
  hits: 0,
  misses: 0,
  evictions: 0,
};

export function recordCacheHit(): void {
  stats.hits++;
}

export function recordCacheMiss(): void {
  stats.misses++;
}

export function recordEviction(): void {
  stats.evictions++;
}

export function getCacheStats(): CacheStats {
  const total = stats.hits + stats.misses;
  return {
    hits: stats.hits,
    misses: stats.misses,
    hitRate: total > 0 ? stats.hits / total : 0,
    totalEntries: 0,
    memoryUsage: process.memoryUsage().heapUsed,
    evictions: stats.evictions,
  };
}

export function resetCacheStats(): void {
  stats.hits = 0;
  stats.misses = 0;
  stats.evictions = 0;
}

export class TrackedCache<T = unknown> {
  private store = new Map<string, { value: T; expiresAt: number }>();
  private defaultTtl: number;

  constructor(defaultTtlMs: number = 60_000) {
    this.defaultTtl = defaultTtlMs;
  }

  get(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) {
      recordCacheMiss();
      return null;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      recordCacheMiss();
      return null;
    }
    recordCacheHit();
    return entry.value;
  }

  set(key: string, value: T, ttlMs?: number): void {
    if (this.store.size > 10000) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
      recordEviction();
    }
    this.store.set(key, { value, expiresAt: Date.now() + (ttlMs || this.defaultTtl) });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  size(): number {
    return this.store.size;
  }

  getStats(): CacheStats {
    return {
      ...getCacheStats(),
      totalEntries: this.size(),
    };
  }

  getOrSet(key: string, factory: () => T, ttlMs?: number): T {
    const cached = this.get(key);
    if (cached !== null) return cached;
    const value = factory();
    this.set(key, value, ttlMs);
    return value;
  }
}
