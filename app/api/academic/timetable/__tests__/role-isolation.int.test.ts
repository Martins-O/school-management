import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

vi.mock('next/server', () => ({
  NextRequest: class MockNextRequest {
    readonly nextUrl: URL;
    readonly headers: Headers;
    readonly url: string;
    readonly method: string;
    private _body: string | null;
    constructor(input: string | URL, init?: RequestInit & { headers?: HeadersInit }) {
      this.url = typeof input === 'string' ? input : input.href;
      this.nextUrl = new URL(this.url);
      this.method = init?.method ?? 'GET';
      this.headers = new Headers(init?.headers);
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
    }),
  },
}));

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import {
  seedSchool,
  seedAdmin,
  seedTeacher,
  seedClass,
  seedSubject,
  insertDocuments,
} from '@/tests/helpers/seed';
import {
  adminSession,
  teacherSession,
  createGetRequest,
  createPostRequest,
} from '@/tests/helpers/int-utils';
import Timetable from '@/lib/models/Timetable';
import { GET, POST } from '../route';

describe('Timetable — role and tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let teacherA: ReturnType<typeof seedTeacher>;
  let teacherA2: ReturnType<typeof seedTeacher>;
  let teacherB: ReturnType<typeof seedTeacher>;
  let classA: ReturnType<typeof seedClass>;
  let subjectA: ReturnType<typeof seedSubject>;

  beforeAll(async () => {
    await startMemoryServer();
    await connectTestDb();
  });

  afterAll(async () => {
    await stopMemoryServer();
  });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    teacherA2 = seedTeacher(schoolA._id, { email: 'teacher-a2@test.edu' });
    teacherB = seedTeacher(schoolB._id, { email: 'teacher-b@test.edu' });
    await insertDocuments('users', [adminA, teacherA, teacherA2, teacherB]);

    classA = seedClass(schoolA._id, { name: 'Class A1' });
    await insertDocuments('classes', [classA]);
    subjectA = seedSubject(schoolA._id, { name: 'Maths' });
    await insertDocuments('subjects', [subjectA]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  function entryBody(teacherId: string) {
    return {
      classId: classA._id.toString(),
      subjectId: subjectA._id.toString(),
      teacherId,
      dayOfWeek: 1,
      startTime: '09:00',
      endTime: '09:40',
      term: 'Term 1',
      academicYear: '2025/2026',
    };
  }

  it('forbids a teacher from creating a timetable entry', async () => {
    vi.mocked(getServerSession).mockResolvedValue(
      teacherSession(schoolA._id.toString(), teacherA._id.toString())
    );

    const res = await POST(
      createPostRequest('http://localhost/api/academic/timetable', entryBody(teacherA._id.toString()))
    );

    expect(res.status).toBe(403);
    expect(await Timetable.countDocuments({})).toBe(0);
  });

  it('rejects a teacher from another school when creating an entry', async () => {
    const res = await POST(
      createPostRequest('http://localhost/api/academic/timetable', entryBody(teacherB._id.toString()))
    );
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toContain('Teacher not found');
    expect(await Timetable.countDocuments({})).toBe(0);
  });

  it('rejects a clashing entry for the same teacher', async () => {
    await POST(
      createPostRequest('http://localhost/api/academic/timetable', entryBody(teacherA._id.toString()))
    );

    const res = await POST(
      createPostRequest('http://localhost/api/academic/timetable', entryBody(teacherA._id.toString()))
    );
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toContain('clash');
    expect(await Timetable.countDocuments({})).toBe(1);
  });

  it('creates an entry for a teacher in the same school and scopes it to the tenant', async () => {
    const res = await POST(
      createPostRequest('http://localhost/api/academic/timetable', entryBody(teacherA._id.toString()))
    );
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.data.entry.schoolId.toString()).toBe(schoolA._id.toString());
    expect(await Timetable.countDocuments({ schoolId: schoolA._id.toString() })).toBe(1);
  });

  it('shows a teacher only their own timetable entries', async () => {
    const base = {
      schoolId: schoolA._id,
      classId: classA._id,
      subjectId: subjectA._id,
      dayOfWeek: 1,
      startTime: '09:00',
      endTime: '09:40',
      term: 'Term 1',
      academicYear: '2025/2026',
    };
    await insertDocuments('timetables', [
      { ...base, teacherId: teacherA._id },
      { ...base, teacherId: teacherA2._id },
    ]);

    vi.mocked(getServerSession).mockResolvedValue(
      teacherSession(schoolA._id.toString(), teacherA._id.toString())
    );
    const res = await GET(createGetRequest('http://localhost/api/academic/timetable'));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.entries).toHaveLength(1);
    const populatedTeacher = body.data.entries[0].teacherId;
    expect((populatedTeacher._id ?? populatedTeacher).toString()).toBe(teacherA._id.toString());
  });
});
