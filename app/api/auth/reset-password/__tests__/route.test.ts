import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  mockTokenFind: vi.fn(),
  mockTokenFindByIdAndDelete: vi.fn(),
  mockUserUpdateOne: vi.fn(),
  mockBcryptCompare: vi.fn(),
  mockBcryptHash: vi.fn(),
  mockConnectDB: vi.fn(),
  mockLoggerError: vi.fn(),
}));

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/db/connect', () => ({ default: mocks.mockConnectDB }));
vi.mock('@/lib/models/PasswordResetToken', () => ({
  default: { find: mocks.mockTokenFind, findByIdAndDelete: mocks.mockTokenFindByIdAndDelete },
}));
vi.mock('@/lib/models/User', () => ({ default: { updateOne: mocks.mockUserUpdateOne } }));
vi.mock('bcryptjs', () => ({ default: { compare: mocks.mockBcryptCompare, hash: mocks.mockBcryptHash } }));
vi.mock('@/lib/logger', () => ({ logger: { error: mocks.mockLoggerError, warn: vi.fn(), info: vi.fn() } }));
vi.mock('@/lib/api/rateLimit', () => ({ rateLimit: vi.fn(() => null) }));

import { NextRequest } from 'next/server';
import { POST } from '../route';

const validBody = { token: 'raw-token', password: 'newpassword123' };

function chainLean(value: unknown) {
  return { lean: vi.fn().mockResolvedValue(value) };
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
  token: 'hashed-token',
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
    mocks.mockTokenFind.mockReturnValue(chainLean([mockTokenDoc]));
    mocks.mockBcryptCompare.mockResolvedValueOnce(false);

    const res = await post(validBody);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid or expired reset token');
  });

  it('returns 400 when no tokens exist', async () => {
    mocks.mockTokenFind.mockReturnValue(chainLean([]));

    const res = await post(validBody);
    expect(res.status).toBe(400);
  });

  it('resets password successfully', async () => {
    mocks.mockTokenFind.mockReturnValue(chainLean([mockTokenDoc]));
    mocks.mockBcryptCompare.mockResolvedValueOnce(true);
    mocks.mockBcryptHash.mockResolvedValueOnce('new-hashed-password');
    mocks.mockUserUpdateOne.mockResolvedValueOnce({ modifiedCount: 1 });
    mocks.mockTokenFindByIdAndDelete.mockResolvedValueOnce({});

    const res = await post(validBody);
    expect(res.status).toBe(200);
    expect((await res.json()).data.message).toBe('Password has been reset successfully.');

    expect(mocks.mockUserUpdateOne).toHaveBeenCalledWith(
      { email: 'admin@school.com', schoolId: 's1', isActive: true },
      { $set: { passwordHash: 'new-hashed-password' } }
    );
    expect(mocks.mockTokenFindByIdAndDelete).toHaveBeenCalledWith('tok1');
  });

  it('calls bcrypt.hash with SALT_ROUNDS=12', async () => {
    mocks.mockTokenFind.mockReturnValue(chainLean([mockTokenDoc]));
    mocks.mockBcryptCompare.mockResolvedValueOnce(true);
    mocks.mockBcryptHash.mockResolvedValueOnce('hash');

    await post(validBody);

    expect(mocks.mockBcryptHash).toHaveBeenCalledWith('newpassword123', 12);
  });

  it('returns 500 on unexpected error', async () => {
    mocks.mockTokenFind.mockRejectedValueOnce(new Error('DB error'));

    const res = await post(validBody);
    expect(res.status).toBe(500);
    expect(mocks.mockLoggerError).toHaveBeenCalled();
  });
});
