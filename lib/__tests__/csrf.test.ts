import { describe, it, expect } from 'vitest';
import { generateCsrfToken, hashCsrfToken, validateCsrfToken } from '../lib/security/csrf';

describe('CSRF Protection', () => {
  it('should generate a CSRF token', () => {
    const token = generateCsrfToken();
    expect(token).toBeTruthy();
    expect(token.length).toBe(64);
  });

  it('should hash CSRF token consistently', () => {
    const token = 'test-token-123';
    const hash1 = hashCsrfToken(token);
    const hash2 = hashCsrfToken(token);
    expect(hash1).toBe(hash2);
  });

  it('should validate correct CSRF token', () => {
    const token = generateCsrfToken();
    const hash = hashCsrfToken(token);
    expect(validateCsrfToken(token, hash)).toBe(true);
  });

  it('should reject incorrect CSRF token', () => {
    const hash = hashCsrfToken('correct-token');
    expect(validateCsrfToken('wrong-token', hash)).toBe(false);
  });

  it('should generate unique tokens', () => {
    const tokens = new Set<string>();
    for (let i = 0; i < 100; i++) {
      tokens.add(generateCsrfToken());
    }
    expect(tokens.size).toBe(100);
  });
});
