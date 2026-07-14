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
import { seedSchool, seedStudent, seedClass, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest, createPostRequest } from '@/tests/helpers/int-utils';
import { GET } from '../route';
import { POST } from '../bulk/route';

const SCHOOL_ID = '000000000000000000000001';

describe('Attendance CRUD', () => {
  beforeAll(async () => {
    await startMemoryServer();
    await connectTestDb();
  });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    vi.mocked(getServerSession).mockResolvedValue(adminSession(SCHOOL_ID));
  });

  async function seedData() {
    const school = seedSchool({ _id: new mongoose.Types.ObjectId(SCHOOL_ID), slug: 'test' });
    await insertDocuments('schools', [school]);
    const cls = seedClass(school._id);
    await insertDocuments('classes', [cls]);
    const students = [
      seedStudent(school._id, cls._id, { firstName: 'Alice' }),
      seedStudent(school._id, cls._id, { firstName: 'Bob' }),
    ];
    await insertDocuments('students', students);
    return { school, cls, students };
  }

  it('GET /api/attendance — returns empty list initially', async () => {
    await seedData();
    const res = await GET(createGetRequest('http://localhost/api/attendance'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.attendance).toEqual([]);
  });

  it('POST /api/attendance/bulk — records attendance', async () => {
    const { cls, students } = await seedData();
    const res = await POST(createPostRequest('http://localhost/api/attendance/bulk', {
      classId: cls._id.toString(),
      date: '2025-09-15',
      records: [
        { studentId: students[0]._id.toString(), status: 'PRESENT' },
        { studentId: students[1]._id.toString(), status: 'ABSENT' },
      ],
    }));
    const body = await res.json();
    expect(res.status).toBe(201);
    expect(body.data.count).toBe(2);
    expect(body.data.attendance).toHaveLength(2);
  });

  it('GET /api/attendance — returns recorded attendance', async () => {
    const { cls, students } = await seedData();
    await POST(createPostRequest('http://localhost/api/attendance/bulk', {
      classId: cls._id.toString(),
      date: '2025-09-15',
      records: [
        { studentId: students[0]._id.toString(), status: 'PRESENT' },
      ],
    }));
    const res = await GET(createGetRequest(`http://localhost/api/attendance?classId=${cls._id.toString()}`));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.attendance).toHaveLength(1);
    expect(body.data.attendance[0].status).toBe('PRESENT');
  });

  it('POST /api/attendance/bulk — rejects invalid studentId', async () => {
    const { cls } = await seedData();
    const res = await POST(createPostRequest('http://localhost/api/attendance/bulk', {
      classId: cls._id.toString(),
      date: '2025-09-15',
      records: [{ studentId: 'invalid', status: 'PRESENT' }],
    }));
    expect(res.status).toBe(400);
  });
});
