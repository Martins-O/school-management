import { describe, it, expect } from 'vitest';
import { sanitizeInput, sanitizeObject, detectXSS, detectSqlInjection, detectMaliciousInput, escapeHtml, sanitizeFilename } from '../lib/security/sanitizer';

describe('Sanitizer', () => {
  describe('sanitizeInput', () => {
    it('should remove script tags', () => {
      const input = '<script>alert("xss")</script>Hello';
      expect(sanitizeInput(input)).not.toContain('<script>');
    });

    it('should escape HTML entities', () => {
      const input = '<div class="test">Hello</div>';
      const sanitized = sanitizeInput(input);
      expect(sanitized).not.toContain('<div');
    });

    it('should handle normal text', () => {
      expect(sanitizeInput('Hello World')).toBe('Hello World');
    });

    it('should trim whitespace', () => {
      expect(sanitizeInput('  Hello  ')).toBe('Hello');
    });
  });

  describe('sanitizeObject', () => {
    it('should sanitize all string values', () => {
      const obj = { name: '<script>xss</script>John', age: 25 };
      const sanitized = sanitizeObject(obj);
      expect(sanitized.name).not.toContain('<script>');
      expect(sanitized.age).toBe(25);
    });
  });

  describe('detectXSS', () => {
    it('should detect XSS patterns', () => {
      expect(detectXSS('<script>alert(1)</script>')).toBe(true);
      expect(detectXSS('onclick=alert(1)')).toBe(true);
      expect(detectXSS('javascript:alert(1)')).toBe(true);
    });

    it('should not flag normal text', () => {
      expect(detectXSS('Hello World')).toBe(false);
    });
  });

  describe('detectSqlInjection', () => {
    it('should detect SQL injection', () => {
      expect(detectSqlInjection('SELECT * FROM users')).toBe(true);
      expect(detectSqlInjection("1' OR '1'='1")).toBe(true);
    });

    it('should not flag normal text', () => {
      expect(detectSqlInjection('Hello World')).toBe(false);
    });
  });

  describe('detectMaliciousInput', () => {
    it('should identify multiple threat types', () => {
      const result = detectMaliciousInput('SELECT * FROM users --');
      expect(result.isMalicious).toBe(true);
    });

    it('should report clean for safe input', () => {
      const result = detectMaliciousInput('Hello World');
      expect(result.isMalicious).toBe(false);
      expect(result.type).toHaveLength(0);
    });
  });

  describe('escapeHtml', () => {
    it('should escape all dangerous characters', () => {
      expect(escapeHtml('<>&"\'/')).toBe('&lt;&gt;&amp;&quot;&#x27;&#x2F;');
    });
  });

  describe('sanitizeFilename', () => {
    it('should remove dangerous characters from filenames', () => {
      expect(sanitizeFilename('../etc/passwd')).toBe('_etc_passwd');
      expect(sanitizeFilename('file name.txt')).toBe('file_name.txt');
      expect(sanitizeFilename('__test__')).toBe('test');
    });
  });
});
