import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  mockTokenFindOne: vi.fn(),
  mockTokenDeleteOne: vi.fn(),
  mockUserFindOneAndUpdate: vi.fn(),
  mockBcryptHash: vi.fn(),
  mockConnectDB: vi.fn(),
  mockLoggerError: vi.fn(),
  mockRevokeAllRefreshTokens: vi.fn(),
}));

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/db/connect', () => ({ default: mocks.mockConnectDB }));
vi.mock('@/lib/models/PasswordResetToken', () => ({
  default: { findOne: mocks.mockTokenFindOne, deleteOne: mocks.mockTokenDeleteOne },
}));
vi.mock('@/lib/models/User', () => ({
  default: { findOneAndUpdate: mocks.mockUserFindOneAndUpdate },
}));
vi.mock('bcryptjs', () => ({ default: { compare: vi.fn(), hash: mocks.mockBcryptHash } }));
vi.mock('@/lib/logger', () => ({ logger: { error: mocks.mockLoggerError, warn: vi.fn(), info: vi.fn() } }));
vi.mock('@/lib/api/rateLimit', () => ({ rateLimit: vi.fn(() => null) }));
vi.mock('@/lib/auth/refreshToken', () => ({
  hashToken: (token: string) => `sha256:${token}`,
  revokeAllRefreshTokens: mocks.mockRevokeAllRefreshTokens,
}));

import { NextRequest } from 'next/server';
import { POST } from '../route';

const validBody = { token: 'raw-token', password: 'newpassword123' };

function chainLean(value: unknown) {
  return { lean: vi.fn().mockResolvedValue(value) };
}

function chainSelectLean(value: unknown) {
  return { select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(value) }) };
}

async function post(body: unknown) {
  return POST(new NextRequest('http://localhost/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }));
}

const mockTokenDoc = {
  _id: 'tok1',
  email: 'admin@school.com',
  schoolId: 's1',
  token: 'sha256:raw-token',
  expiresAt: new Date(Date.now() + 3600_000),
};

describe('POST /api/auth/reset-password', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 for invalid JSON', async () => {
    const req = new NextRequest('http://localhost/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{broken',
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid JSON body');
  });

  it('returns 400 for missing token', async () => {
    const res = await post({ token: '', password: 'newpassword123' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for weak password', async () => {
    const res = await post({ token: 'abc', password: 'short' });
    expect(res.status).toBe(400);
  });

  it('returns 400 when no token matches', async () => {
    mocks.mockTokenFindOne.mockReturnValue(chainLean(null));

    const res = await post(validBody);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid or expired reset token');
  });

  it('returns 400 when the token is expired', async () => {
    mocks.mockTokenFindOne.mockReturnValue(chainLean(null));

    const res = await post(validBody);
    expect(res.status).toBe(400);
  });

  it('looks the token up by hash rather than scanning and comparing', async () => {
    mocks.mockTokenFindOne.mockReturnValue(chainLean(null));

    await post(validBody);

    // Single indexed query — no full-table scan, no bcrypt comparison loop.
    expect(mocks.mockTokenFindOne).toHaveBeenCalledTimes(1);
    expect(mocks.mockTokenFindOne).toHaveBeenCalledWith({
      token: 'sha256:raw-token',
      expiresAt: { $gt: expect.any(Date) },
    });
  });

  it('resets password successfully', async () => {
    mocks.mockTokenFindOne.mockReturnValue(chainLean(mockTokenDoc));
    mocks.mockBcryptHash.mockResolvedValueOnce('new-hashed-password');
    mocks.mockUserFindOneAndUpdate.mockReturnValue(chainSelectLean({ _id: 'user1' }));
    mocks.mockTokenDeleteOne.mockResolvedValueOnce({});

    const res = await post(validBody);
    expect(res.status).toBe(200);
    expect((await res.json()).data.message).toBe('Password has been reset successfully.');

    expect(mocks.mockUserFindOneAndUpdate).toHaveBeenCalledWith(
      { email: 'admin@school.com', schoolId: 's1', isActive: true },
      { $set: { passwordHash: 'new-hashed-password' } },
      { new: true }
    );
  });

  it('revokes outstanding refresh tokens on reset', async () => {
    mocks.mockTokenFindOne.mockReturnValue(chainLean(mockTokenDoc));
    mocks.mockBcryptHash.mockResolvedValueOnce('new-hashed-password');
    mocks.mockUserFindOneAndUpdate.mockReturnValue(chainSelectLean({ _id: 'user1' }));
    mocks.mockTokenDeleteOne.mockResolvedValueOnce({});

    await post(validBody);

    expect(mocks.mockRevokeAllRefreshTokens).toHaveBeenCalledWith('user1', 's1');
  });

  it('deletes the consumed token scoped to the tenant', async () => {
    mocks.mockTokenFindOne.mockReturnValue(chainLean(mockTokenDoc));
    mocks.mockBcryptHash.mockResolvedValueOnce('new-hashed-password');
    mocks.mockUserFindOneAndUpdate.mockReturnValue(chainSelectLean({ _id: 'user1' }));
    mocks.mockTokenDeleteOne.mockResolvedValueOnce({});

    await post(validBody);

    expect(mocks.mockTokenDeleteOne).toHaveBeenCalledWith({
      token: 'sha256:raw-token',
      schoolId: 's1',
    });
  });

  it('calls bcrypt.hash with SALT_ROUNDS=12', async () => {
    mocks.mockTokenFindOne.mockReturnValue(chainLean(mockTokenDoc));
    mocks.mockBcryptHash.mockResolvedValueOnce('hash');
    mocks.mockUserFindOneAndUpdate.mockReturnValue(chainSelectLean({ _id: 'user1' }));
    mocks.mockTokenDeleteOne.mockResolvedValueOnce({});

    await post(validBody);

    expect(mocks.mockBcryptHash).toHaveBeenCalledWith('newpassword123', 12);
  });

  it('returns 500 on unexpected error', async () => {
    mocks.mockTokenFindOne.mockRejectedValueOnce(new Error('DB error'));

    const res = await post(validBody);
    expect(res.status).toBe(500);
    expect(mocks.mockLoggerError).toHaveBeenCalled();
  });
});