import { describe, it, expect } from 'vitest';
import { sanitizeInput, detectMaliciousInput, escapeHtml, sanitizeFilename } from '../lib/security/sanitizer';

describe('Integration: Security Pipeline', () => {
  it('should sanitize and validate user input end-to-end', () => {
    const maliciousInputs = [
      '<script>alert("xss")</script>',
      "1' OR '1'='1",
      '"><img src=x onerror=alert(1)>',
      'SELECT * FROM users WHERE id = 1',
      'javascript:void(0)',
    ];

    for (const input of maliciousInputs) {
      const sanitized = sanitizeInput(input);
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).not.toContain('SELECT');

      const detection = detectMaliciousInput(input);
      expect(detection.isMalicious).toBe(true);
    }
  });

  it('should handle safe inputs correctly', () => {
    const safeInputs = [
      'John Doe',
      'john.doe@school.com',
      '+1234567890',
      'Year 7A',
      'Mathematics',
    ];

    for (const input of safeInputs) {
      const sanitized = sanitizeInput(input);
      expect(sanitized).toBe(input.trim());

      const detection = detectMaliciousInput(input);
      expect(detection.isMalicious).toBe(false);
    }
  });

  it('should escape HTML and sanitize filenames', () => {
    expect(escapeHtml('<script>')).toBe('&lt;script&gt;');
    expect(sanitizeFilename('../../../etc/passwd')).toBe('_etc_passwd');
    expect(sanitizeFilename('My Report (1).pdf')).toBe('My_Report_1_.pdf');
  });
});
