import { describe, it, expect } from 'vitest';
import { validateRequestSize, validateContentType, validateMethod } from '../lib/security/requestValidator';

describe('Request Validator', () => {
  describe('validateRequestSize', () => {
    it('should accept normal requests', () => {
      const request = new Request('http://localhost/api/test', {
        method: 'GET',
      });
      expect(validateRequestSize(request).valid).toBe(true);
    });

    it('should reject long URLs', () => {
      const longUrl = 'http://localhost/api/test?param=' + 'x'.repeat(3000);
      const request = new Request(longUrl);
      expect(validateRequestSize(request).valid).toBe(false);
    });
  });

  describe('validateContentType', () => {
    it('should accept valid content type', () => {
      const request = new Request('http://localhost/api/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      expect(validateContentType(request, ['application/json']).valid).toBe(true);
    });

    it('should reject invalid content type', () => {
      const request = new Request('http://localhost/api/test', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
      });
      expect(validateContentType(request, ['application/json']).valid).toBe(false);
    });

    it('should reject missing content type', () => {
      const request = new Request('http://localhost/api/test', { method: 'POST' });
      expect(validateContentType(request, ['application/json']).valid).toBe(false);
    });
  });

  describe('validateMethod', () => {
    it('should accept allowed methods', () => {
      expect(validateMethod('GET', ['GET', 'POST']).valid).toBe(true);
    });

    it('should reject disallowed methods', () => {
      expect(validateMethod('DELETE', ['GET', 'POST']).valid).toBe(false);
    });
  });
});
