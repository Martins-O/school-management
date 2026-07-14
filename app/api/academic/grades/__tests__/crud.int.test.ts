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
import { seedSchool, seedAdmin, seedStudent, seedClass, seedSubject, seedGrade, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest, createPostRequest } from '@/tests/helpers/int-utils';
import { GET, POST } from '../route';

const SCHOOL_ID = '000000000000000000000001';

describe('Grades CRUD', () => {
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
    const subject = seedSubject(school._id);
    await insertDocuments('subjects', [subject]);
    const students = [
      seedStudent(school._id, cls._id, { firstName: 'Alice' }),
      seedStudent(school._id, cls._id, { firstName: 'Bob' }),
    ];
    await insertDocuments('students', students);
    return { school, cls, subject, students };
  }

  it('GET /api/academic/grades — returns empty list initially', async () => {
    await seedData();
    const res = await GET(createGetRequest('http://localhost/api/academic/grades'));
    const body = await res.json();
    expect(res.status).toBe(200);
  });

  it('POST /api/academic/grades — creates a grade', async () => {
    const { cls, subject, students } = await seedData();
    const res = await POST(createPostRequest('http://localhost/api/academic/grades', {
      subjectId: subject._id.toString(),
      classId: cls._id.toString(),
      term: 'Term 1',
      academicYear: '2025/2026',
      records: [{ studentId: students[0]._id.toString(), score: 85, maxScore: 100 }],
    }));
    const body = await res.json();
    expect(res.status).toBe(201);
    expect(body.data.grades).toHaveLength(1);
    expect(body.data.grades[0].score).toBe(85);
  });

  it('GET /api/academic/grades — returns created grade', async () => {
    const { cls, subject, school, students } = await seedData();
    const admin = seedAdmin(school._id);
    await insertDocuments('users', [admin]);
    await insertDocuments('grades', [seedGrade(school._id, students[0]._id, subject._id, cls._id, admin._id)]);

    const res = await GET(createGetRequest(
      `http://localhost/api/academic/grades?classId=${cls._id.toString()}&subjectId=${subject._id.toString()}&term=Term%201&academicYear=2025%2f2026`
    ));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.grades).toHaveLength(1);
    expect(body.data.grades[0].score).toBe(85);
  });
});
