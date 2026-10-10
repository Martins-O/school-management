import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  mockSchoolFindOne: vi.fn(),
  mockUserFindOne: vi.fn(),
  mockPasswordResetTokenCreate: vi.fn(),
  mockQueueEmail: vi.fn(),
  mockLoggerWarn: vi.fn(),
  mockLoggerError: vi.fn(),
  mockConnectDB: vi.fn(),
}));

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/db/connect', () => ({ default: mocks.mockConnectDB }));
vi.mock('@/lib/models/School', () => ({ default: { findOne: mocks.mockSchoolFindOne } }));
vi.mock('@/lib/models/User', () => ({ default: { findOne: mocks.mockUserFindOne } }));
vi.mock('@/lib/models/PasswordResetToken', () => ({ default: { create: mocks.mockPasswordResetTokenCreate } }));
vi.mock('@/lib/email/sendEmail', () => ({ queueEmail: mocks.mockQueueEmail }));
vi.mock('@/lib/logger', () => ({ logger: { warn: mocks.mockLoggerWarn, error: mocks.mockLoggerError, info: vi.fn() } }));
vi.mock('@/lib/email/templates/resetLink', () => ({ buildResetLinkHtml: vi.fn(() => '<p>reset</p>') }));
vi.mock('@/lib/api/rateLimit', () => ({ rateLimit: vi.fn(() => null) }));
vi.mock('@/lib/auth/refreshToken', () => ({
  hashToken: (token: string) => `sha256:${token}`,
}));

import { NextRequest } from 'next/server';
import { POST } from '../route';

const validBody = { email: 'admin@school.com', slug: 'sunshine-academy' };

function chainResult(value: unknown) {
  return { select: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue(value) };
}

async function post(body: unknown) {
  return POST(new NextRequest('http://localhost/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }));
}

describe('POST /api/auth/forgot-password', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 for invalid JSON body', async () => {
    const req = new NextRequest('http://localhost/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'not-json',
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('Invalid JSON body');
  });

  it('returns 400 for invalid email', async () => {
    const res = await post({ email: 'bad', slug: 'test' });
    expect(res.status).toBe(400);
  });

  it('returns generic 200 when school not found', async () => {
    mocks.mockSchoolFindOne.mockReturnValue(chainResult(null));

    const res = await post(validBody);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.message).toContain('If an account exists');
    expect(mocks.mockPasswordResetTokenCreate).not.toHaveBeenCalled();
  });

  it('returns generic 200 when user not found', async () => {
    mocks.mockSchoolFindOne.mockReturnValue(chainResult({ _id: 's1', name: 'Sunshine Academy' }));
    mocks.mockUserFindOne.mockReturnValue(chainResult(null));

    const res = await post(validBody);
    expect(res.status).toBe(200);
    expect(mocks.mockPasswordResetTokenCreate).not.toHaveBeenCalled();
  });

  it('creates token and queues email on success', async () => {
    process.env.NEXT_PUBLIC_APP_DOMAIN = 'school.com';
    mocks.mockSchoolFindOne.mockReturnValue(chainResult({ _id: 's1', name: 'Sunshine Academy' }));
    mocks.mockUserFindOne.mockReturnValue(chainResult({ _id: 'u1', firstName: 'Admin', lastName: 'User', email: 'admin@school.com' }));
    mocks.mockPasswordResetTokenCreate.mockResolvedValueOnce({});

    const res = await post(validBody);
    expect(res.status).toBe(200);

    expect(mocks.mockPasswordResetTokenCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'admin@school.com',
        schoolId: 's1',
        token: expect.stringMatching(/^sha256:/),
      })
    );
    expect(mocks.mockQueueEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: ['admin@school.com'], subject: expect.stringContaining('Sunshine Academy') })
    );
  });

  it('sends the reset link over https, never plaintext http', async () => {
    process.env.NEXT_PUBLIC_APP_DOMAIN = 'school.com';
    mocks.mockSchoolFindOne.mockReturnValue(chainResult({ _id: 's1', name: 'Sunshine Academy' }));
    mocks.mockUserFindOne.mockReturnValue(chainResult({ _id: 'u1', firstName: 'Admin', lastName: 'User', email: 'admin@school.com' }));
    mocks.mockPasswordResetTokenCreate.mockResolvedValueOnce({});

    await post(validBody);

    const { buildResetLinkHtml } = await import('@/lib/email/templates/resetLink');
    const call = vi.mocked(buildResetLinkHtml).mock.calls[0][0] as { resetUrl: string };
    expect(call.resetUrl.startsWith('https://')).toBe(true);
  });

  it('fails closed when NEXT_PUBLIC_APP_DOMAIN is unset', async () => {
    const previous = process.env.NEXT_PUBLIC_APP_DOMAIN;
    delete process.env.NEXT_PUBLIC_APP_DOMAIN;
    mocks.mockSchoolFindOne.mockReturnValue(chainResult({ _id: 's1', name: 'Sunshine Academy' }));
    mocks.mockUserFindOne.mockReturnValue(chainResult({ _id: 'u1', firstName: 'Admin', lastName: 'User', email: 'admin@school.com' }));

    const res = await post(validBody);

    expect(res.status).toBe(500);
    // Must not have emailed a link pointing at localhost.
    expect(mocks.mockQueueEmail).not.toHaveBeenCalled();
    if (previous !== undefined) process.env.NEXT_PUBLIC_APP_DOMAIN = previous;
  });

  it('logs warning and returns 200 when email queue fails', async () => {
    process.env.NEXT_PUBLIC_APP_DOMAIN = 'school.com';
    mocks.mockSchoolFindOne.mockReturnValue(chainResult({ _id: 's1', name: 'Sunshine Academy' }));
    mocks.mockUserFindOne.mockReturnValue(chainResult({ _id: 'u1', firstName: 'Admin', lastName: 'User', email: 'admin@school.com' }));
    mocks.mockPasswordResetTokenCreate.mockResolvedValueOnce({});
    mocks.mockQueueEmail.mockRejectedValueOnce(new Error('SMTP down'));

    const res = await post(validBody);
    expect(res.status).toBe(200);
    expect(mocks.mockLoggerWarn).toHaveBeenCalledWith('forgot-password', 'Failed to queue reset email', expect.any(Error));
  });

  it('returns same generic message for missing school and missing user', async () => {
    mocks.mockSchoolFindOne.mockReturnValue(chainResult(null));
    const res1 = await post(validBody);
    const msg1 = (await res1.json()).data.message;

    mocks.mockSchoolFindOne.mockReturnValue(chainResult({ _id: 's1', name: 'Sunshine Academy' }));
    mocks.mockUserFindOne.mockReturnValue(chainResult(null));
    const res2 = await post(validBody);
    const msg2 = (await res2.json()).data.message;

    expect(msg1).toBe(msg2);
  });

  it('returns 500 on unexpected error', async () => {
    mocks.mockSchoolFindOne.mockRejectedValueOnce(new Error('DB crash'));

    const res = await post(validBody);
    expect(res.status).toBe(500);
    expect(mocks.mockLoggerError).toHaveBeenCalled();
  });
});
