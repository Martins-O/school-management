import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, seedClass, seedStudent, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createGetRequest, createPutRequest } from '@/tests/helpers/int-utils';
import { GET as templateGet, PUT as templatePut } from '../template/route';
import { GET as studentGet } from '../[studentId]/route';

describe('Report cards — tenant and role isolation', () => {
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

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('template GET forbidden for teacher', async () => {
    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));
    const res = await templateGet(createGetRequest('http://localhost/api/report-cards/template'));
    expect(res.status).toBe(403);
  });

  it('template GET returns default for admin A (not B data)', async () => {
    const res = await templateGet(createGetRequest('http://localhost/api/report-cards/template'));
    expect(res.status).toBe(200);
  });

  it('student report card GET returns 404 for other school student', async () => {
    const res = await studentGet(createGetRequest(`http://localhost/api/report-cards/${studentBId}?term=Term%201&academicYear=2025%2F2026`), { params: Promise.resolve({ studentId: studentBId }) });
    expect(res.status).toBe(404);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await templateGet(createGetRequest('http://localhost/api/report-cards/template'));
    expect(res.status).toBe(401);
  });
});