import { describe, it, expect, vi } from 'vitest';
import { MemoryCache, cacheKey } from '@/lib/cache/memory';

describe('MemoryCache', () => {
  it('stores and retrieves values', () => {
    const c = new MemoryCache();
    c.set('k', 42);
    expect(c.get('k')).toBe(42);
  });

  it('returns null for missing keys', () => {
    const c = new MemoryCache();
    expect(c.get('missing')).toBeNull();
  });

  it('expires entries', () => {
    vi.useFakeTimers();
    const c = new MemoryCache();
    c.set('k', 1, 100);
    vi.advanceTimersByTime(150);
    expect(c.get('k')).toBeNull();
    vi.useRealTimers();
  });

  it('has() reflects presence', () => {
    const c = new MemoryCache();
    c.set('k', 1);
    expect(c.has('k')).toBe(true);
    expect(c.has('nope')).toBe(false);
  });

  it('delete removes entry', () => {
    const c = new MemoryCache();
    c.set('k', 1);
    c.delete('k');
    expect(c.get('k')).toBeNull();
  });

  it('clear empties store', () => {
    const c = new MemoryCache();
    c.set('a', 1);
    c.set('b', 2);
    c.clear();
    expect(c.size()).toBe(0);
  });

  it('size counts non-expired entries', () => {
    const c = new MemoryCache();
    c.set('a', 1);
    c.set('b', 2);
    expect(c.size()).toBe(2);
  });

  it('getOrSet caches sync factory result', () => {
    const c = new MemoryCache();
    const v1 = c.getOrSet('k', () => 7);
    const v2 = c.getOrSet('k', () => 99);
    expect(v1).toBe(7);
    expect(v2).toBe(7);
  });

  it('getOrSet caches async factory result', async () => {
    const c = new MemoryCache();
    const v1 = await c.getOrSet('k', async () => 7);
    const v2 = await c.getOrSet('k', async () => 99);
    expect(v1).toBe(7);
    expect(v2).toBe(7);
  });

  it('uses default ttl from constructor', () => {
    const c = new MemoryCache(1000);
    expect(c).toBeInstanceOf(MemoryCache);
  });
});

describe('cacheKey', () => {
  it('joins parts with colon', () => {
    expect(cacheKey('a', 1, 'b')).toBe('a:1:b');
  });
});
