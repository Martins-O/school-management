import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, seedClass, seedStudent, seedFeeStructure, seedFee, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createPostRequest } from '@/tests/helpers/int-utils';
import Fee from '@/lib/models/Fee';
import { POST } from '../[id]/receipt/route';

describe('Fee receipt — tenant and role isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let feeBId: string;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    await insertDocuments('users', [adminA]);

    const classB = seedClass(schoolB._id, { name: 'Class B' });
    await insertDocuments('classes', [classB]);
    const studentB = seedStudent(schoolB._id, classB._id, { firstName: 'Bob' });
    await insertDocuments('students', [studentB]);
    const fsB = seedFeeStructure(schoolB._id, { name: 'Tuition B' });
    await insertDocuments('feestructures', [fsB as unknown as Record<string, unknown>]);
    const feeB = seedFee(schoolB._id, studentB._id, fsB._id, adminA._id, { amount: 5000 });
    await insertDocuments('fees', [feeB as unknown as Record<string, unknown>]);
    feeBId = feeB._id.toString();

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('returns 404 for another school fee', async () => {
    const res = await POST(createPostRequest(`http://localhost/api/finance/fees/${feeBId}/receipt`, {}), { params: Promise.resolve({ id: feeBId }) });
    expect(res.status).toBe(404);
  });

  it('forbids teacher', async () => {
    const feeA = null;
    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));
    const res = await POST(createPostRequest(`http://localhost/api/finance/fees/${feeBId}/receipt`, {}), { params: Promise.resolve({ id: feeBId }) });
    expect(res.status).toBe(403);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await POST(createPostRequest(`http://localhost/api/finance/fees/${feeBId}/receipt`, {}), { params: Promise.resolve({ id: feeBId }) });
    expect(res.status).toBe(401);
  });
});