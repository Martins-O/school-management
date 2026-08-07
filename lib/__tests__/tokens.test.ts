import { describe, it, expect } from 'vitest';
import { createAccessToken, verifyAccessToken, createPasswordResetToken, createEmailVerificationToken, hashToken } from '../../lib/security/tokens';

describe('Token Management', () => {
  describe('createAccessToken', () => {
    it('should create a valid token', () => {
      const token = createAccessToken({
        userId: 'user123',
        schoolId: 'school456',
        role: 'ADMIN',
      });
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(0);
    });
  });

  describe('verifyAccessToken', () => {
    it('should verify a valid token', () => {
      const token = createAccessToken({
        userId: 'user123',
        schoolId: 'school456',
        role: 'ADMIN',
      });
      const payload = verifyAccessToken(token);
      expect(payload).not.toBeNull();
      expect(payload!.userId).toBe('user123');
      expect(payload!.schoolId).toBe('school456');
      expect(payload!.role).toBe('ADMIN');
    });

    it('should reject invalid token', () => {
      const payload = verifyAccessToken('invalid-token');
      expect(payload).toBeNull();
    });
  });

  describe('createPasswordResetToken', () => {
    it('should create reset token with expiry', () => {
      const { token, hashedToken, expiresAt } = createPasswordResetToken();
      expect(token.length).toBe(64);
      expect(hashedToken.length).toBe(64);
      expect(expiresAt.getTime()).toBeGreaterThan(Date.now());
    });
  });

  describe('createEmailVerificationToken', () => {
    it('should create verification token with 7-day expiry', () => {
      const { token, hashedToken, expiresAt } = createEmailVerificationToken();
      expect(token.length).toBe(64);
      expect(hashedToken.length).toBe(64);
      const sevenDaysFromNow = Date.now() + 7 * 24 * 60 * 60 * 1000;
      expect(expiresAt.getTime()).toBeLessThanOrEqual(sevenDaysFromNow);
    });
  });

  describe('hashToken', () => {
    it('should hash token consistently', () => {
      const hash1 = hashToken('test-token');
      const hash2 = hashToken('test-token');
      expect(hash1).toBe(hash2);
    });

    it('should produce SHA-256 hash', () => {
      const hash = hashToken('test');
      expect(hash).toHaveLength(64);
      expect(/^[0-9a-f]+$/.test(hash)).toBe(true);
    });
  });
});
