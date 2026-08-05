import { describe, it, expect } from 'vitest';
import { MemoryCache, cacheKey, globalCache } from '../lib/cache/memory';

describe('MemoryCache', () => {
  it('should store and retrieve values', () => {
    const cache = new MemoryCache();
    cache.set('key1', 'value1');
    expect(cache.get('key1')).toBe('value1');
  });

  it('should return null for missing keys', () => {
    const cache = new MemoryCache();
    expect(cache.get('missing')).toBeNull();
  });

  it('should expire entries after TTL', () => {
    const cache = new MemoryCache(100);
    cache.set('key1', 'value1');
    expect(cache.get('key1')).toBe('value1');

    return new Promise((resolve) => {
      setTimeout(() => {
        expect(cache.get('key1')).toBeNull();
        resolve(undefined);
      }, 150);
    });
  });

  it('should delete entries', () => {
    const cache = new MemoryCache();
    cache.set('key1', 'value1');
    cache.delete('key1');
    expect(cache.get('key1')).toBeNull();
  });

  it('should check existence', () => {
    const cache = new MemoryCache();
    cache.set('key1', 'value1');
    expect(cache.has('key1')).toBe(true);
    expect(cache.has('key2')).toBe(false);
  });

  it('should clear all entries', () => {
    const cache = new MemoryCache();
    cache.set('key1', 'value1');
    cache.set('key2', 'value2');
    cache.clear();
    expect(cache.size()).toBe(0);
  });

  it('should implement getOrSet', () => {
    const cache = new MemoryCache();
    const value = cache.getOrSet('key1', () => 'computed');
    expect(value).toBe('computed');
    expect(cache.get('key1')).toBe('computed');
  });

  it('should return cached value on getOrSet', () => {
    const cache = new MemoryCache();
    cache.set('key1', 'cached');
    let called = false;
    cache.getOrSet('key1', () => { called = true; return 'new'; });
    expect(called).toBe(false);
  });
});

describe('cacheKey', () => {
  it('should join parts with colon', () => {
    expect(cacheKey('students', 'list', 'page1')).toBe('students:list:page1');
  });

  it('should handle numbers', () => {
    expect(cacheKey('page', 1)).toBe('page:1');
  });
});

describe('globalCache', () => {
  it('should be a singleton MemoryCache', () => {
    expect(globalCache).toBeInstanceOf(MemoryCache);
  });
});
