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
import {
  startMemoryReplSet,
  stopMemoryReplSet,
  clearTestDb,
  connectTestDb,
} from '@/tests/helpers/db';
import {
  seedSchool,
  seedAdmin,
  seedTeacher,
  seedClass,
  seedStudent,
  insertDocuments,
} from '@/tests/helpers/seed';
import { adminSession, teacherSession, createPostRequest } from '@/tests/helpers/int-utils';
import Student from '@/lib/models/Student';
import Class from '@/lib/models/Class';
import { POST } from '../route';

describe('Students promote — transactions and tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let teacherA: ReturnType<typeof seedTeacher>;
  let fromClass: ReturnType<typeof seedClass>;
  let toClass: ReturnType<typeof seedClass>;
  let classB: ReturnType<typeof seedClass>;
  let active1: ReturnType<typeof seedStudent>;
  let active2: ReturnType<typeof seedStudent>;
  let withdrawn: ReturnType<typeof seedStudent>;
  let studentB: ReturnType<typeof seedStudent>;

  beforeAll(async () => {
    await startMemoryReplSet();
    await connectTestDb();
  });

  afterAll(async () => {
    await stopMemoryReplSet();
  });

  beforeEach(async () => {
    await clearTestDb();

    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    const adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    await insertDocuments('users', [adminA, teacherA]);

    fromClass = seedClass(schoolA._id, { name: 'Year 6A' });
    toClass = seedClass(schoolA._id, { name: 'Year 7A' });
    classB = seedClass(schoolB._id, { name: 'Year 6B' });

    active1 = seedStudent(schoolA._id, fromClass._id, { firstName: 'Ada' });
    active2 = seedStudent(schoolA._id, fromClass._id, { firstName: 'Ben' });
    withdrawn = seedStudent(schoolA._id, fromClass._id, { firstName: 'Chidi', status: 'WITHDRAWN' });
    studentB = seedStudent(schoolB._id, classB._id, { firstName: 'Dara' });

    fromClass.studentIds = [active1._id, active2._id, withdrawn._id];
    classB.studentIds = [studentB._id];
    await insertDocuments('classes', [fromClass, toClass, classB]);
    await insertDocuments('students', [active1, active2, withdrawn, studentB]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  function promoteBody(fromId: string, toId: string) {
    return { fromClassId: fromId, toClassId: toId };
  }

  it('promotes active students and updates both class rosters', async () => {
    const res = await POST(
      createPostRequest(
        'http://localhost/api/students/promote',
        promoteBody(fromClass._id.toString(), toClass._id.toString())
      )
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.promoted).toBe(2);

    const updatedActive1 = await Student.findOne({ _id: active1._id.toString(), schoolId: schoolA._id.toString() }).lean();
    const updatedWithdrawn = await Student.findOne({ _id: withdrawn._id.toString(), schoolId: schoolA._id.toString() }).lean();
    expect(updatedActive1?.classId.toString()).toBe(toClass._id.toString());
    expect(updatedWithdrawn?.classId.toString()).toBe(fromClass._id.toString());

    const updatedFrom = await Class.findOne({ _id: fromClass._id.toString(), schoolId: schoolA._id.toString() }).lean();
    const updatedTo = await Class.findOne({ _id: toClass._id.toString(), schoolId: schoolA._id.toString() }).lean();
    expect(updatedFrom?.studentIds.map((id) => id.toString())).toEqual([withdrawn._id.toString()]);
    expect(updatedTo?.studentIds.map((id) => id.toString()).sort()).toEqual(
      [active1._id.toString(), active2._id.toString()].sort()
    );

    const otherSchoolStudent = await Student.findOne({ _id: studentB._id.toString(), schoolId: schoolB._id.toString() }).lean();
    expect(otherSchoolStudent?.classId.toString()).toBe(classB._id.toString());
  });

  it('forbids a teacher from promoting students', async () => {
    vi.mocked(getServerSession).mockResolvedValue(
      teacherSession(schoolA._id.toString(), teacherA._id.toString())
    );

    const res = await POST(
      createPostRequest(
        'http://localhost/api/students/promote',
        promoteBody(fromClass._id.toString(), toClass._id.toString())
      )
    );

    expect(res.status).toBe(403);
    const student = await Student.findOne({ _id: active1._id.toString(), schoolId: schoolA._id.toString() }).lean();
    expect(student?.classId.toString()).toBe(fromClass._id.toString());
  });

  it('rejects a target class from another school', async () => {
    const res = await POST(
      createPostRequest(
        'http://localhost/api/students/promote',
        promoteBody(fromClass._id.toString(), classB._id.toString())
      )
    );
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toContain('Target class not found');
    const student = await Student.findOne({ _id: active1._id.toString(), schoolId: schoolA._id.toString() }).lean();
    expect(student?.classId.toString()).toBe(fromClass._id.toString());
  });

  it('rejects a source class from another school', async () => {
    const res = await POST(
      createPostRequest(
        'http://localhost/api/students/promote',
        promoteBody(classB._id.toString(), toClass._id.toString())
      )
    );
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toContain('Source class not found');
  });

  it('rejects the same source and target class', async () => {
    const res = await POST(
      createPostRequest(
        'http://localhost/api/students/promote',
        promoteBody(fromClass._id.toString(), fromClass._id.toString())
      )
    );

    expect(res.status).toBe(400);
  });

  it('rolls back student changes when a class roster update fails', async () => {
    const spy = vi
      .spyOn(Class, 'updateOne')
      .mockRejectedValue(new Error('simulated failure') as never);

    try {
      const res = await POST(
        createPostRequest(
          'http://localhost/api/students/promote',
          promoteBody(fromClass._id.toString(), toClass._id.toString())
        )
      );

      expect(res.status).toBe(500);
    } finally {
      spy.mockRestore();
    }

    const student = await Student.findOne({ _id: active1._id.toString(), schoolId: schoolA._id.toString() }).lean();
    expect(student?.classId.toString()).toBe(fromClass._id.toString());

    const unchangedFrom = await Class.findOne({ _id: fromClass._id.toString(), schoolId: schoolA._id.toString() }).lean();
    expect(unchangedFrom?.studentIds.map((id) => id.toString()).sort()).toEqual(
      [active1._id, active2._id, withdrawn._id].map((id) => id.toString()).sort()
    );
  });
});
