import { describe, it, expect } from 'vitest';
import { ipRateLimit, getClientIp } from '../lib/api/ipRateLimit';

describe('IP Rate Limiting', () => {
  it('should allow requests within limit', () => {
    const result = ipRateLimit('test-ip-1', 5, 60000);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(4);
  });

  it('should deny requests over limit', () => {
    for (let i = 0; i < 5; i++) {
      ipRateLimit('test-ip-2', 5, 60000);
    }
    const result = ipRateLimit('test-ip-2', 5, 60000);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it('should reset after window expires', async () => {
    ipRateLimit('test-ip-3', 2, 50);
    ipRateLimit('test-ip-3', 2, 50);
    const denied = ipRateLimit('test-ip-3', 2, 50);
    expect(denied.allowed).toBe(false);

    await new Promise((r) => setTimeout(r, 60));
    const afterReset = ipRateLimit('test-ip-3', 2, 50);
    expect(afterReset.allowed).toBe(true);
  });
});
