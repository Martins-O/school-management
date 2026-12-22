import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

const { cookieSet } = vi.hoisted(() => ({ cookieSet: vi.fn() }));

vi.mock('next/server', () => ({
  NextRequest: class MockNextRequest {
    readonly nextUrl: URL;
    readonly headers: Headers;
    readonly url: string;
    readonly method: string;
    readonly cookies: { get: (name: string) => undefined };
    private _body: string | null;
    constructor(input: string | URL, init?: RequestInit & { headers?: HeadersInit }) {
      this.url = typeof input === 'string' ? input : input.href;
      this.nextUrl = new URL(this.url);
      this.method = init?.method ?? 'GET';
      this.headers = new Headers(init?.headers);
      this.cookies = { get: () => undefined };
      this._body = (init?.body as string | null) ?? null;
    }
    async json<T = unknown>(): Promise<T> {
      return this._body ? JSON.parse(this._body) : ({} as T);
    }
    async formData(): Promise<FormData> {
      return new FormData();
    }
    text(): string {
      return this._body ?? '';
    }
  },
  NextResponse: {
    json: (data: unknown, init?: ResponseInit & { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => data,
      headers: new Headers(init?.headers as HeadersInit),
      cookies: { set: cookieSet },
    }),
  },
}));

vi.mock('next-auth/jwt', () => ({
  encode: vi.fn().mockResolvedValue('signed-jwt'),
}));

import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, insertDocuments } from '@/tests/helpers/seed';
import { createPostRequest } from '@/tests/helpers/int-utils';
import { hashToken } from '@/lib/auth/refreshToken';
import RefreshToken from '@/lib/models/RefreshToken';
import { POST } from '../route';

describe('Tenant Isolation — Refresh route user lookup', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let adminB: ReturnType<typeof seedAdmin>;

  beforeAll(async () => {
    process.env.NEXTAUTH_SECRET = 'test-nextauth-secret';
    await startMemoryServer();
    await connectTestDb();
  });

  afterAll(async () => {
    await stopMemoryServer();
  });

  beforeEach(async () => {
    await clearTestDb();
    cookieSet.mockClear();

    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    adminB = seedAdmin(schoolB._id, { email: 'admin-b@test.edu' });
    await insertDocuments('users', [adminA, adminB]);
  });

  it('rejects a token whose user belongs to another school', async () => {
    const rawToken = 'refresh-token-cross-tenant';
    await insertDocuments('refreshtokens', [
      {
        schoolId: schoolA._id,
        userId: adminB._id,
        token: hashToken(rawToken),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        rememberMe: false,
        isRevoked: false,
      },
    ]);

    const res = await POST(
      createPostRequest('http://localhost/api/auth/refresh', { refreshToken: rawToken })
    );
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(body.error).toContain('inactive or not found');
    expect(cookieSet).not.toHaveBeenCalled();
    // The stored token must not be revoked or replaced.
    expect(await RefreshToken.countDocuments({})).toBe(1);
    const stored = await RefreshToken.findOne({}).lean();
    expect((stored as unknown as { isRevoked: boolean }).isRevoked).toBe(false);
  });

  it('accepts a token whose user belongs to the token school', async () => {
    const rawToken = 'refresh-token-same-tenant';
    await insertDocuments('refreshtokens', [
      {
        schoolId: schoolA._id,
        userId: adminA._id,
        token: hashToken(rawToken),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        rememberMe: false,
        isRevoked: false,
      },
    ]);

    const res = await POST(
      createPostRequest('http://localhost/api/auth/refresh', { refreshToken: rawToken })
    );

    expect(res.status).toBe(200);
    expect(cookieSet).toHaveBeenCalled();
    expect(await RefreshToken.countDocuments({})).toBe(2);
  });
});
