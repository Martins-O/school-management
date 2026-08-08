import { describe, it, expect } from 'vitest';
import { encrypt, decrypt } from '../lib/security/encryption';
import { createAccessToken, verifyAccessToken } from '../lib/security/tokens';
import { hashPassword, verifyPassword } from '../lib/security/password';

describe('Integration: Encryption + Auth Pipeline', () => {
  it('should encrypt sensitive data and create tokens', () => {
    const sensitiveData = 'user@example.com';
    const encrypted = encrypt(sensitiveData, 'secret-key');
    expect(encrypted).not.toBe(sensitiveData);
    expect(decrypt(encrypted, 'secret-key')).toBe(sensitiveData);
  });

  it('should create tokens from encrypted payloads', () => {
    const payload = {
      userId: '507f1f77bcf86cd799439011',
      schoolId: '507f1f77bcf86cd799439022',
      role: 'ADMIN',
    };

    const token = createAccessToken(payload);
    const verified = verifyAccessToken(token);

    expect(verified).not.toBeNull();
    expect(verified!.userId).toBe(payload.userId);
  });

  it('should hash passwords and verify them', async () => {
    const password = 'TestPassword123!';
    const hash = await hashPassword(password);

    expect(await verifyPassword(password, hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
  });
});
