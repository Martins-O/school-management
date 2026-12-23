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

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));

import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import {
  seedSchool,
  seedAdmin,
  seedClass,
  seedStudent,
  seedAttendance,
  insertDocuments,
} from '@/tests/helpers/seed';
import { createGetRequest } from '@/tests/helpers/int-utils';
import Notification from '@/lib/models/Notification';
import { GET } from '../route';

const CRON_SECRET = 'test-cron-secret';

describe('Tenant Isolation — Attendance cron student and class lookups', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let classA: ReturnType<typeof seedClass>;
  let classB: ReturnType<typeof seedClass>;

  beforeAll(async () => {
    process.env.CRON_SECRET = CRON_SECRET;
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
    await insertDocuments('users', [adminA]);

    classA = seedClass(schoolA._id, { name: 'Class A1' });
    classB = seedClass(schoolB._id, { name: 'Class B1' });
    await insertDocuments('classes', [classA, classB]);
  });

  function cronRequest() {
    return createGetRequest('http://localhost/api/cron/attendance-check', {
      Authorization: `Bearer ${CRON_SECRET}`,
    });
  }

  it('ignores attendance rows that point at a student from another school', async () => {
    const studentB = seedStudent(schoolB._id, classB._id, { firstName: 'Bob' });
    await insertDocuments('students', [studentB]);

    // School A attendance record pointing at School B's student. The scoped
    // student lookup must return null, so no alert is raised.
    await insertDocuments('attendances', [
      seedAttendance(schoolA._id, studentB._id, classB._id, adminA._id, {
        date: new Date(),
        status: 'ABSENT',
      }),
    ]);

    const res = await GET(cronRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.alerts).toBe(0);
    expect(await Notification.countDocuments({ type: 'LOW_ATTENDANCE' })).toBe(0);
  });

  it('does not use a class from another school when naming the alert', async () => {
    // School A student whose classId points at School B's class.
    const studentA = seedStudent(schoolA._id, classB._id, { firstName: 'Alice' });
    await insertDocuments('students', [studentA]);

    await insertDocuments('attendances', [
      seedAttendance(schoolA._id, studentA._id, classB._id, adminA._id, {
        date: new Date(),
        status: 'ABSENT',
      }),
    ]);

    const res = await GET(cronRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.alerts).toBe(1);

    const notification = await Notification.findOne({ type: 'LOW_ATTENDANCE' }).lean();
    expect(notification).not.toBeNull();
    const message = (notification as unknown as { message: string }).message;
    expect(message).toContain('(Unknown)');
    expect(message).not.toContain('Class B1');
  });
});
