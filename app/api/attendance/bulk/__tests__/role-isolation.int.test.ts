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
  seedStudent,
  insertDocuments,
} from '@/tests/helpers/seed';
import { adminSession, teacherSession, createPostRequest } from '@/tests/helpers/int-utils';
import Attendance from '@/lib/models/Attendance';
import { POST } from '../route';

describe('Bulk attendance — teacher role and tenant limits', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let teacherA: ReturnType<typeof seedTeacher>;
  let classA: ReturnType<typeof seedClass>;
  let classA2: ReturnType<typeof seedClass>;
  let studentA: ReturnType<typeof seedStudent>;
  let studentA2: ReturnType<typeof seedStudent>;
  let studentB: ReturnType<typeof seedStudent>;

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
    classA = seedClass(schoolA._id, { name: 'Class A1' });
    classA2 = seedClass(schoolA._id, { name: 'Class A2' });
    const classB = seedClass(schoolB._id, { name: 'Class B1' });
    await insertDocuments('classes', [classA, classA2, classB]);

    teacherA = seedTeacher(schoolA._id, {
      email: 'teacher-a@test.edu',
      assignedClassIds: [classA._id],
    });
    await insertDocuments('users', [adminA, teacherA]);

    studentA = seedStudent(schoolA._id, classA._id, { firstName: 'Alice' });
    studentA2 = seedStudent(schoolA._id, classA2._id, { firstName: 'Alex' });
    studentB = seedStudent(schoolB._id, classB._id, { firstName: 'Bob' });
    await insertDocuments('students', [studentA, studentA2, studentB]);
  });

  function mark(classId: ReturnType<typeof seedClass>['_id'], studentId: ReturnType<typeof seedStudent>['_id']) {
    return POST(
      createPostRequest('http://localhost/api/attendance/bulk', {
        classId: classId.toString(),
        date: '2025-10-01',
        records: [{ studentId: studentId.toString(), status: 'PRESENT' }],
      })
    );
  }

  it('forbids a teacher from recording attendance for a class they are not assigned to', async () => {
    vi.mocked(getServerSession).mockResolvedValue(
      teacherSession(schoolA._id.toString(), teacherA._id.toString())
    );

    const res = await mark(classA2._id, studentA2._id);

    expect(res.status).toBe(403);
    expect(await Attendance.countDocuments({})).toBe(0);
  });

  it('lets a teacher record attendance for their assigned class', async () => {
    vi.mocked(getServerSession).mockResolvedValue(
      teacherSession(schoolA._id.toString(), teacherA._id.toString())
    );

    const res = await mark(classA._id, studentA._id);

    expect(res.status).toBe(201);
    expect(await Attendance.countDocuments({ schoolId: schoolA._id.toString(), classId: classA._id.toString() })).toBe(1);
  });

  it('rejects a student who is not enrolled in the submitted class', async () => {
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));

    const res = await mark(classA._id, studentA2._id);
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toContain('not enrolled in this class');
    expect(await Attendance.countDocuments({})).toBe(0);
  });

  it('rejects a student from another school', async () => {
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));

    const res = await mark(classA._id, studentB._id);

    expect(res.status).toBe(400);
    expect(await Attendance.countDocuments({})).toBe(0);
  });
});
