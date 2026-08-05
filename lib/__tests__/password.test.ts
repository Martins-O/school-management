import { describe, it, expect, vi, beforeEach } from 'vitest';
import { hashPassword, verifyPassword, validatePasswordStrength, generateRandomPassword } from '../lib/security/password';

describe('Password Utility', () => {
  describe('hashPassword', () => {
    it('should hash a password', async () => {
      const hash = await hashPassword('TestPassword123!');
      expect(hash).toContain(':');
      expect(hash.length).toBeGreaterThan(20);
    });

    it('should produce different hashes for same password', async () => {
      const hash1 = await hashPassword('TestPassword123!');
      const hash2 = await hashPassword('TestPassword123!');
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('verifyPassword', () => {
    it('should verify correct password', async () => {
      const hash = await hashPassword('TestPassword123!');
      const result = await verifyPassword('TestPassword123!', hash);
      expect(result).toBe(true);
    });

    it('should reject wrong password', async () => {
      const hash = await hashPassword('TestPassword123!');
      const result = await verifyPassword('WrongPassword!', hash);
      expect(result).toBe(false);
    });
  });

  describe('validatePasswordStrength', () => {
    it('should accept strong password', () => {
      const result = validatePasswordStrength('StrongP@ss1');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject short password', () => {
      const result = validatePasswordStrength('Ab1!');
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('8 characters');
    });

    it('should require uppercase', () => {
      const result = validatePasswordStrength('lowercase1!');
      expect(result.isValid).toBe(false);
    });

    it('should require lowercase', () => {
      const result = validatePasswordStrength('UPPERCASE1!');
      expect(result.isValid).toBe(false);
    });

    it('should require number', () => {
      const result = validatePasswordStrength('NoNumbers!');
      expect(result.isValid).toBe(false);
    });

    it('should require special character', () => {
      const result = validatePasswordStrength('NoSpecial1');
      expect(result.isValid).toBe(false);
    });
  });

  describe('generateRandomPassword', () => {
    it('should generate password of specified length', () => {
      const password = generateRandomPassword(20);
      expect(password).toHaveLength(20);
    });

    it('should generate unique passwords', () => {
      const p1 = generateRandomPassword();
      const p2 = generateRandomPassword();
      expect(p1).not.toBe(p2);
    });

    it('should pass strength validation', () => {
      const password = generateRandomPassword();
      const { isValid } = validatePasswordStrength(password);
      expect(isValid).toBe(true);
    });
  });
});
