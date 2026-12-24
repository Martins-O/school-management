import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedClass, seedStudent, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import TermRemark from '@/lib/models/TermRemark';
import { GET } from '../[studentId]/route';

describe('Term remarks [studentId] — tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let studentBId: string;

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
    studentBId = studentB._id.toString();
    await insertDocuments('termremarks', [{ schoolId: schoolB._id, studentId: studentB._id, classId: classB._id, term: 'Term 1', academicYear: '2025/2026', remarks: 'B remark', createdBy: adminA._id }]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('returns null (not B data) for cross-tenant student', async () => {
    const res = await GET(createGetRequest(`http://localhost/api/term-remarks/${studentBId}?term=Term%201&academicYear=2025%2F2026`), { params: Promise.resolve({ studentId: studentBId }) });
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.remark).toBeNull();
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest(`http://localhost/api/term-remarks/${studentBId}?term=Term%201&academicYear=2025%2F2026`), { params: Promise.resolve({ studentId: studentBId }) });
    expect(res.status).toBe(401);
  });
});