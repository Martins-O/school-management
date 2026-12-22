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
import { seedSchool, seedAdmin, seedClass, seedStudent, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createPostRequest } from '@/tests/helpers/int-utils';
import Notification from '@/lib/models/Notification';
import { POST } from '../route';

describe('Tenant Isolation — Student withdraw class lookup', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let classB: ReturnType<typeof seedClass>;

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

    const adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    await insertDocuments('users', [adminA]);

    classB = seedClass(schoolB._id, { name: 'Class B1' });
    await insertDocuments('classes', [classB]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('does not look up a class from another school when notifying withdrawal', async () => {
    // School A student whose classId points at School B's class.
    const studentA = seedStudent(schoolA._id, classB._id, { firstName: 'Alice' });
    await insertDocuments('students', [studentA]);

    const res = await POST(
      createPostRequest(`http://localhost/api/students/${studentA._id.toString()}/withdraw`, {}),
      { params: Promise.resolve({ id: studentA._id.toString() }) }
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.student.status).toBe('WITHDRAWN');
    expect(await Notification.countDocuments({ type: 'STUDENT_WITHDRAWN' })).toBe(0);
  });
});
