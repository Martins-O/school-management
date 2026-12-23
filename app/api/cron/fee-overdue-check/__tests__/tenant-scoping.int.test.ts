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

import mongoose from 'mongoose';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import {
  seedSchool,
  seedAdmin,
  seedClass,
  seedStudent,
  seedFee,
  insertDocuments,
} from '@/tests/helpers/seed';
import { createGetRequest } from '@/tests/helpers/int-utils';
import Notification from '@/lib/models/Notification';
import EmailQueue from '@/lib/models/EmailQueue';
import { GET } from '../route';

const CRON_SECRET = 'test-cron-secret';

describe('Tenant Isolation — Fee overdue cron student lookup', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let studentA: ReturnType<typeof seedStudent>;
  let studentB: ReturnType<typeof seedStudent>;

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

    const classA = seedClass(schoolA._id, { name: 'Class A1' });
    const classB = seedClass(schoolB._id, { name: 'Class B1' });
    await insertDocuments('classes', [classA, classB]);

    studentA = seedStudent(schoolA._id, classA._id, { firstName: 'Alice' });
    studentB = seedStudent(schoolB._id, classB._id, { firstName: 'Bob' });
    await insertDocuments('students', [studentA, studentB]);
  });

  function cronRequest() {
    return createGetRequest('http://localhost/api/cron/fee-overdue-check', {
      Authorization: `Bearer ${CRON_SECRET}`,
    });
  }

  function overdueFee(studentId: mongoose.Types.ObjectId) {
    const dueDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return seedFee(schoolA._id, studentId, new mongoose.Types.ObjectId(), adminA._id, {
      dueDate,
    });
  }

  it('ignores a student from another school when sending overdue alerts', async () => {
    await insertDocuments('fees', [overdueFee(studentB._id) as unknown as Record<string, unknown>]);

    const res = await GET(cronRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data).toMatchObject({ overdue: 1, notified: 0 });
    expect(await Notification.countDocuments({})).toBe(0);
    expect(await EmailQueue.countDocuments({})).toBe(0);
  });

  it('notifies admins and guardians for an overdue fee of a same-school student', async () => {
    await insertDocuments('fees', [overdueFee(studentA._id) as unknown as Record<string, unknown>]);

    const res = await GET(cronRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data).toMatchObject({ overdue: 1, notified: 1 });
    expect(await Notification.countDocuments({ schoolId: schoolA._id.toString(), type: 'FEE_OVERDUE' })).toBe(1);
    expect(await EmailQueue.countDocuments({ schoolId: schoolA._id.toString() })).toBe(1);
  });
});
