import { describe, it, expect, afterEach, vi } from 'vitest';
import { TrackedCache, resetCacheStats } from '../cache/tracked';

describe('Tracked Cache', () => {
  it('should track hits and misses', () => {
    resetCacheStats();
    const cache = new TrackedCache<string>(60000);

    cache.set('key1', 'value1');
    cache.get('key1');
    cache.get('missing');

    const stats = cache.getStats();
    expect(stats.hits).toBe(1);
    expect(stats.misses).toBe(1);
    expect(stats.totalEntries).toBe(1);
  });

  it('should track evictions when cache is full', () => {
    resetCacheStats();
    const cache = new TrackedCache<string>(60000);

    for (let i = 0; i < 10002; i++) {
      cache.set(`key${i}`, `value${i}`);
    }

    const stats = cache.getStats();
    expect(stats.evictions).toBeGreaterThanOrEqual(1);
  });

  it('should expire entries', async () => {
    const cache = new TrackedCache<string>(50);
    cache.set('key1', 'value1');
    expect(cache.get('key1')).toBe('value1');

    // Deterministic: the cache reads Date.now(), so advance the clock instead
    // of sleeping for real.
    vi.useFakeTimers();
    vi.advanceTimersByTime(60);
    expect(cache.get('key1')).toBeNull();
    vi.useRealTimers();
  });

  it('should implement getOrSet with tracking', () => {
    resetCacheStats();
    const cache = new TrackedCache<number>(60000);

    const val1 = cache.getOrSet('counter', () => 42);
    expect(val1).toBe(42);

    const val2 = cache.getOrSet('counter', () => 99);
    expect(val2).toBe(42);

    const stats = cache.getStats();
    expect(stats.hits).toBe(1);
    expect(stats.misses).toBe(1);
  });

  it('should return correct cache stats', () => {
    resetCacheStats();
    const cache = new TrackedCache(60000);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.get('a');
    cache.get('c');

    const stats = cache.getStats();
    expect(stats.totalEntries).toBe(2);
    expect(stats.hitRate).toBeCloseTo(0.5, 1);
  });
});

afterEach(() => {
  vi.useRealTimers();
});
