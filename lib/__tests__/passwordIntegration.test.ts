import { describe, it, expect, vi, beforeEach } from 'vitest';
import { hashPassword, verifyPassword, validatePasswordStrength, generateRandomPassword } from '../lib/security/password';

describe('Integration: Password Security', () => {
  it('should hash and verify through full lifecycle', async () => {
    const password = 'SecureP@ssw0rd!';
    const hash = await hashPassword(password);

    expect(hash).toContain(':');
    expect(await verifyPassword(password, hash)).toBe(true);
    expect(await verifyPassword('wrongpassword', hash)).toBe(false);
  });

  it('should generate and validate random passwords', () => {
    for (let i = 0; i < 10; i++) {
      const password = generateRandomPassword(16);
      const validation = validatePasswordStrength(password);
      expect(validation.isValid).toBe(true);
      expect(password).toHaveLength(16);
    }
  });

  it('should reject weak passwords consistently', () => {
    const weakPasswords = [
      'short',
      'nouppercase1!',
      'NOLOWERCASE1!',
      'NoNumbers!',
      'NoSpecial1',
    ];

    for (const password of weakPasswords) {
      const validation = validatePasswordStrength(password);
      expect(validation.isValid).toBe(false);
    }
  });
});
