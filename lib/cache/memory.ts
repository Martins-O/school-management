interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class MemoryCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private defaultTtl = 60_000;

  constructor(defaultTtlMs?: number) {
    if (defaultTtlMs) this.defaultTtl = defaultTtlMs;
  }

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs?: number): void {
    const ttl = ttlMs || this.defaultTtl;
    this.store.set(key, { value, expiresAt: Date.now() + ttl });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }

  clear(): void {
    this.store.clear();
  }

  size(): number {
    this.cleanup();
    return this.store.size;
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of Array.from(this.store.entries())) {
      if (now > entry.expiresAt) this.store.delete(key);
    }
  }

  getOrSet<T>(key: string, factory: () => T | Promise<T>, ttlMs?: number): T | Promise<T> {
    const cached = this.get<T>(key);
    if (cached !== null) return cached;

    const value = factory();
    if (value instanceof Promise) {
      return value.then((v) => {
        this.set(key, v, ttlMs);
        return v;
      });
    }

    this.set(key, value, ttlMs);
    return value;
  }
}

export const globalCache = new MemoryCache(60_000);

export function cacheKey(...parts: (string | number)[]): string {
  return parts.join(':');
}
