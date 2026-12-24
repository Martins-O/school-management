import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import '@/lib/models/Student';
import '@/lib/models/FeeStructure';
import { GET } from '../route';

describe('Finance fees — tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);
    const fsA = new mongoose.Types.ObjectId();
    const fsB = new mongoose.Types.ObjectId();
    const stuA = new mongoose.Types.ObjectId();
    const stuB = new mongoose.Types.ObjectId();
    await insertDocuments('fees', [
      { schoolId: schoolA._id, studentId: stuA, feeStructureId: fsA, description: 'Fee A', amount: 100, currency: 'GBP', dueDate: new Date('2025-10-01'), status: 'UNPAID', term: 'Term 1', academicYear: '2025/2026', payments: [] },
      { schoolId: schoolB._id, studentId: stuB, feeStructureId: fsB, description: 'Fee B', amount: 200, currency: 'GBP', dueDate: new Date('2025-10-01'), status: 'UNPAID', term: 'Term 1', academicYear: '2025/2026', payments: [] },
    ]);
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('lists only the own school fees', async () => {
    const res = await GET(createGetRequest('http://localhost/api/finance/fees'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.fees).toHaveLength(1);
  });

  it('returns 401 without a session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest('http://localhost/api/finance/fees'));
    expect(res.status).toBe(401);
  });

  it('returns 403 for teacher role', async () => {
    const { teacherSession } = await import('@/tests/helpers/int-utils');
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString()));
    const res = await GET(createGetRequest('http://localhost/api/finance/fees'));
    expect(res.status).toBe(403);
  });
});