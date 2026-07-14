import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

vi.mock('next/server', () => ({
  NextRequest: class MockNextRequest {
    readonly nextUrl: URL; readonly headers: Headers; readonly url: string; readonly method: string;
    private _body: string | null;
    constructor(input: string | URL, init?: RequestInit & { headers?: HeadersInit }) {
      this.url = typeof input === 'string' ? input : input.href;
      this.nextUrl = new URL(this.url); this.method = init?.method ?? 'GET';
      this.headers = new Headers(init?.headers);
      this._body = init?.body as string | null ?? null;
    }
    async json<T = unknown>(): Promise<T> { return this._body ? JSON.parse(this._body) : {} as T; }
    async formData(): Promise<FormData> { return new FormData(); }
    text(): string { return this._body ?? ''; }
  },
  NextResponse: {
    json: (data: unknown, init?: ResponseInit & { status?: number }) => ({
      status: init?.status ?? 200, json: async () => data, headers: new Headers(init?.headers as HeadersInit),
    }),
  },
}));

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));

import mongoose from 'mongoose';
import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedClass, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest, createPostRequest } from '@/tests/helpers/int-utils';
import { GET, POST } from '../route';

const SCHOOL_ID = '000000000000000000000001';

describe('Classes CRUD', () => {
  beforeAll(async () => {
    await startMemoryServer();
    await connectTestDb();
  });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    vi.mocked(getServerSession).mockResolvedValue(adminSession(SCHOOL_ID));
  });

  it('GET /api/classes — returns empty list when no classes', async () => {
    await insertDocuments('schools', [seedSchool({ _id: new mongoose.Types.ObjectId(SCHOOL_ID), slug: 'test' })]);
    const res = await GET(createGetRequest('http://localhost/api/classes'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.classes).toEqual([]);
    expect(body.data.pagination.total).toBe(0);
  });

  it('POST /api/classes — creates a class', async () => {
    await insertDocuments('schools', [seedSchool({ _id: new mongoose.Types.ObjectId(SCHOOL_ID), slug: 'test' })]);
    const res = await POST(createPostRequest('http://localhost/api/classes', {
      name: 'Year 7A', level: 'PRIMARY', academicYear: '2025/2026',
    }));
    const body = await res.json();
    expect(res.status).toBe(201);
    expect(body.data.class.name).toBe('Year 7A');
    expect(body.data.class.level).toBe('PRIMARY');
    expect(body.data.class.academicYear).toBe('2025/2026');
    expect(body.data.class.studentIds).toEqual([]);
  });

  it('POST /api/classes — rejects duplicate name in same year', async () => {
    const school = seedSchool({ _id: new mongoose.Types.ObjectId(SCHOOL_ID), slug: 'test' });
    await insertDocuments('schools', [school]);
    await insertDocuments('classes', [seedClass(school._id, { name: 'Year 7A' })]);
    const res = await POST(createPostRequest('http://localhost/api/classes', {
      name: 'Year 7A', level: 'PRIMARY', academicYear: '2025/2026',
    }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('already exists');
  });

  it('GET /api/classes — returns created classes', async () => {
    const school = seedSchool({ _id: new mongoose.Types.ObjectId(SCHOOL_ID), slug: 'test' });
    await insertDocuments('schools', [school]);
    await insertDocuments('classes', [
      seedClass(school._id, { name: 'Class A' }),
      seedClass(school._id, { name: 'Class B' }),
    ]);
    const res = await GET(createGetRequest('http://localhost/api/classes'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.classes).toHaveLength(2);
  });
});
