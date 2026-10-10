import { describe, it, expect, afterEach, vi } from 'vitest';
import { MemoryCache, cacheKey } from '../cache/memory';

describe('Integration: Cache Operations', () => {
  it('should store, retrieve, and expire in sequence', async () => {
    const cache = new MemoryCache(50);

    cache.set('user:1', { name: 'John', role: 'ADMIN' });
    expect(cache.get('user:1')).toEqual({ name: 'John', role: 'ADMIN' });

    cache.set('user:2', { name: 'Jane', role: 'TEACHER' });
    expect(cache.size()).toBe(2);

    cache.delete('user:1');
    expect(cache.get('user:1')).toBeNull();
    expect(cache.get('user:2')).toEqual({ name: 'Jane', role: 'TEACHER' });

    // Fake timers: the cache expires on Date.now(), so a real 60ms sleep was a
    // load-bearing assumption that could flake on a saturated CI runner.
    vi.useFakeTimers();
    vi.advanceTimersByTime(60);
    expect(cache.get('user:2')).toBeNull();
    vi.useRealTimers();
  });

  it('should use cacheKey for consistent key generation', () => {
    const key = cacheKey('students', 'class', '607f1f77bcf86cd799439011', 'page', 1);
    expect(key).toBe('students:class:607f1f77bcf86cd799439011:page:1');
  });

  it('should implement getOrSet pattern', () => {
    const cache = new MemoryCache();
    let callCount = 0;

    const result = cache.getOrSet('expensive-query', () => {
      callCount++;
      return { data: [1, 2, 3] };
    });

    expect(result).toEqual({ data: [1, 2, 3] });
    expect(callCount).toBe(1);

    const cached = cache.getOrSet('expensive-query', () => {
      callCount++;
      return { data: [4, 5, 6] };
    });

    expect(cached).toEqual({ data: [1, 2, 3] });
    expect(callCount).toBe(1);
  });
});

afterEach(() => {
  vi.useRealTimers();
});
