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
import { adminSession, createPostRequest } from '@/tests/helpers/int-utils';
import Fee from '@/lib/models/Fee';
import Notification from '@/lib/models/Notification';
import EmailQueue from '@/lib/models/EmailQueue';
import { POST } from '../route';

const OLD_UPDATED_AT = new Date('2020-01-01T00:00:00.000Z');

describe('Tenant Isolation — Fee payment student lookup', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let classB: ReturnType<typeof seedClass>;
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
    await insertDocuments('users', [adminA]);

    classB = seedClass(schoolB._id, { name: 'Class B1' });
    await insertDocuments('classes', [classB]);

    studentB = seedStudent(schoolB._id, classB._id, {
      firstName: 'Bob',
      lastName: 'Smith',
      guardians: [
        {
          name: 'Guardian B',
          relationship: 'Father',
          phone: '+2348012345678',
          email: 'guardian-b@test.edu',
        },
      ],
    });
    await insertDocuments('students', [studentB]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  async function seedSameSchoolStudent(): Promise<ReturnType<typeof seedStudent>> {
    const classA = seedClass(schoolA._id, { name: 'Class A1' });
    await insertDocuments('classes', [classA]);
    const studentA = seedStudent(schoolA._id, classA._id, {
      firstName: 'Alice',
      lastName: 'Jones',
      guardians: [
        {
          name: 'Guardian A',
          relationship: 'Mother',
          phone: '+2348012345678',
          email: 'guardian-a@test.edu',
        },
      ],
    });
    await insertDocuments('students', [studentA]);
    return studentA;
  }

  async function seedFeeFor(
    studentId: mongoose.Types.ObjectId,
    overrides: Partial<ReturnType<typeof seedFee>> = {}
  ) {
    const fee = seedFee(
      schoolA._id,
      studentId,
      new mongoose.Types.ObjectId(),
      adminA._id,
      { amount: 5000, ...overrides }
    );
    (fee as unknown as Record<string, unknown>).updatedAt = OLD_UPDATED_AT;
    await insertDocuments('fees', [fee as unknown as Record<string, unknown>]);
    return fee;
  }

  function pay(feeId: string, amount: number) {
    return POST(
      createPostRequest(`http://localhost/api/finance/fees/${feeId}/payment`, {
        amount,
        paidAt: '2025-10-01',
      }),
      { params: Promise.resolve({ id: feeId }) }
    );
  }

  it('does not return a student from another school when sending the payment notification', async () => {
    const fee = await seedFeeFor(studentB._id);

    const res = await pay(fee._id.toString(), 1000);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.fee.status).toBe('PARTIAL');
    expect(await Notification.countDocuments({})).toBe(0);
    expect(await EmailQueue.countDocuments({})).toBe(0);
  });

  it('finds the student when it belongs to the same school', async () => {
    const studentA = await seedSameSchoolStudent();
    const fee = await seedFeeFor(studentA._id);

    const res = await pay(fee._id.toString(), 1000);

    expect(res.status).toBe(200);
    expect(await Notification.countDocuments({ type: 'PAYMENT_RECEIVED' })).toBe(1);
    expect(await EmailQueue.countDocuments({})).toBe(1);
  });

  it('allows only one of two concurrent payments that would together overpay', async () => {
    const studentA = await seedSameSchoolStudent();
    const fee = await seedFeeFor(studentA._id, { amount: 5000 });

    const [a, b] = await Promise.all([
      pay(fee._id.toString(), 3000),
      pay(fee._id.toString(), 3000),
    ]);

    expect([a.status, b.status].sort()).toEqual([200, 400]);

    const stored = await Fee.findOne({ _id: fee._id }).lean();
    expect(stored?.payments).toHaveLength(1);
    expect(stored?.payments[0].amount).toBe(3000);
    expect(stored?.status).toBe('PARTIAL');
    expect(await Notification.countDocuments({ type: 'PAYMENT_RECEIVED' })).toBe(1);
  });

  it('updates updatedAt when a payment succeeds', async () => {
    const studentA = await seedSameSchoolStudent();
    const fee = await seedFeeFor(studentA._id, { amount: 5000 });

    const res = await pay(fee._id.toString(), 1000);
    expect(res.status).toBe(200);

    const stored = (await Fee.findOne({ _id: fee._id }).lean()) as unknown as Record<string, unknown>;
    const updatedAt = stored.updatedAt as Date;
    expect(updatedAt).toBeInstanceOf(Date);
    expect(updatedAt.getTime()).toBeGreaterThan(OLD_UPDATED_AT.getTime());
  });

  it('rejects a payment that exceeds the outstanding balance', async () => {
    const studentA = await seedSameSchoolStudent();
    const fee = await seedFeeFor(studentA._id, { amount: 5000 });

    const res = await pay(fee._id.toString(), 6000);
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toContain('exceeds outstanding balance of 5000');

    const stored = (await Fee.findOne({ _id: fee._id }).lean()) as unknown as Record<string, unknown>;
    expect(stored.payments).toHaveLength(0);
    expect(stored.status).toBe('UNPAID');
    expect((stored.updatedAt as Date).getTime()).toBe(OLD_UPDATED_AT.getTime());
    expect(await Notification.countDocuments({})).toBe(0);
  });

  it('rejects a payment on an already paid fee', async () => {
    const studentA = await seedSameSchoolStudent();
    const fee = await seedFeeFor(studentA._id, {
      amount: 5000,
      status: 'PAID',
      payments: [{ amount: 5000, paidAt: new Date('2025-09-20'), recordedBy: adminA._id }],
    });

    const res = await pay(fee._id.toString(), 100);
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toContain('already fully paid');

    const stored = (await Fee.findOne({ _id: fee._id }).lean()) as unknown as Record<string, unknown>;
    expect(stored.payments).toHaveLength(1);
    expect((stored.updatedAt as Date).getTime()).toBe(OLD_UPDATED_AT.getTime());
    expect(await Notification.countDocuments({})).toBe(0);
  });
});
