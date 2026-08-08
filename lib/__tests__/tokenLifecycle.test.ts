import { describe, it, expect } from 'vitest';
import { createAccessToken, verifyAccessToken } from '../lib/security/tokens';

describe('Integration: Token Lifecycle', () => {
  it('should create and verify token with full payload', () => {
    const payload = {
      userId: '507f1f77bcf86cd799439011',
      schoolId: '507f1f77bcf86cd799439022',
      role: 'ADMIN',
    };

    const token = createAccessToken(payload);
    const verified = verifyAccessToken(token);

    expect(verified).not.toBeNull();
    expect(verified!.userId).toBe(payload.userId);
    expect(verified!.schoolId).toBe(payload.schoolId);
    expect(verified!.role).toBe(payload.role);
  });

  it('should reject tampered token', () => {
    const token = createAccessToken({
      userId: 'user123',
      schoolId: 'school456',
      role: 'TEACHER',
    });

    const tampered = token.slice(0, -10) + 'xxxxxxxxxx';
    const verified = verifyAccessToken(tampered);
    expect(verified).toBeNull();
  });
});
