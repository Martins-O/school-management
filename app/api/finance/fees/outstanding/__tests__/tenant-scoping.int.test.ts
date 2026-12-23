import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

vi.mock('next/server', () => ({
  NextRequest: class MockNextRequest {
    readonly nextUrl: URL;
    readonly headers: Headers;
    readonly url: string;
    readonly method: string;
    constructor(input: string | URL, init?: RequestInit & { headers?: HeadersInit }) {
      this.url = typeof input === 'string' ? input : input.href;
      this.nextUrl = new URL(this.url);
      this.method = init?.method ?? 'GET';
      this.headers = new Headers(init?.headers);
    }
    async json<T = unknown>(): Promise<T> {
      return {} as T;
    }
    text(): string {
      return '';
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

import mongoose from 'mongoose';
import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import {
  seedSchool,
  seedAdmin,
  seedClass,
  seedStudent,
  seedFee,
  insertDocuments,
} from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import { GET } from '../route';

describe('Tenant Isolation — Outstanding fees student lookup', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;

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

    const classB = seedClass(schoolB._id, { name: 'Class B1' });
    await insertDocuments('classes', [classB]);

    const studentB = seedStudent(schoolB._id, classB._id, {
      firstName: 'Bob',
      lastName: 'Smith',
    });
    await insertDocuments('students', [studentB]);

    // A School A fee whose studentId points at School B's student.
    const fee = seedFee(
      schoolA._id,
      studentB._id,
      new mongoose.Types.ObjectId(),
      adminA._id,
      { amount: 5000 }
    );
    await insertDocuments('fees', [fee as unknown as Record<string, unknown>]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('does not join student or class data from another school', async () => {
    const res = await GET(createGetRequest('http://localhost/api/finance/fees/outstanding'));
    const body = await res.json();
    const serialized = JSON.stringify(body);

    expect(res.status).toBe(200);
    expect(body.data.summaries).toHaveLength(1);
    expect(serialized).not.toContain('Bob');
    expect(serialized).not.toContain('Smith');
    expect(serialized).not.toContain('Class B1');
  });
});
