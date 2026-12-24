import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import {
  seedSchool,
  seedAdmin,
  seedTeacher,
  seedClass,
  seedStudent,
  seedFeeStructure,
  insertDocuments,
} from '@/tests/helpers/seed';
import { adminSession, teacherSession, createPostRequest } from '@/tests/helpers/int-utils';
import Fee from '@/lib/models/Fee';
import { POST } from '../route';

describe('Fee generation — role and tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let teacherA: ReturnType<typeof seedTeacher>;
  let studentA: ReturnType<typeof seedStudent>;
  let structureA: ReturnType<typeof seedFeeStructure>;
  let structureB: ReturnType<typeof seedFeeStructure>;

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
    await insertDocuments('users', [adminA, teacherA]);

    const classA = seedClass(schoolA._id, { name: 'Class A1' });
    const classB = seedClass(schoolB._id, { name: 'Class B1' });
    await insertDocuments('classes', [classA, classB]);

    studentA = seedStudent(schoolA._id, classA._id, { firstName: 'Alice' });
    const studentB = seedStudent(schoolB._id, classB._id, { firstName: 'Bob' });
    await insertDocuments('students', [studentA, studentB]);

    structureA = seedFeeStructure(schoolA._id, { name: 'A Tuition' });
    structureB = seedFeeStructure(schoolB._id, { name: 'B Tuition' });
    await insertDocuments('feestructures', [
      structureA as unknown as Record<string, unknown>,
      structureB as unknown as Record<string, unknown>,
    ]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  function generate(feeStructureIds: string[]) {
    return POST(
      createPostRequest('http://localhost/api/finance/fees/generate', {
        term: 'Term 1',
        academicYear: '2025/2026',
        feeStructureIds,
        dueDate: '2025-10-01',
      })
    );
  }

  it('forbids a teacher from generating invoices', async () => {
    vi.mocked(getServerSession).mockResolvedValue(
      teacherSession(schoolA._id.toString(), teacherA._id.toString())
    );

    const res = await generate([structureA._id.toString()]);

    expect(res.status).toBe(403);
    expect(await Fee.countDocuments({})).toBe(0);
  });

  it('generates invoices only for the admin\'s own school', async () => {
    const res = await generate([structureA._id.toString()]);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data).toMatchObject({ created: 1, skipped: 0 });
    const fees = await Fee.find({}).lean();
    expect(fees).toHaveLength(1);
    expect(fees[0].schoolId.toString()).toBe(schoolA._id.toString());
    expect(fees[0].studentId.toString()).toBe(studentA._id.toString());
  });

  it('rejects fee structure ids that belong to another school', async () => {
    const res = await generate([structureB._id.toString()]);
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toContain('No active fee structures');
    expect(await Fee.countDocuments({})).toBe(0);
  });
});
