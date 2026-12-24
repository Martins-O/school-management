import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, seedClass, seedStudent, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createGetRequest } from '@/tests/helpers/int-utils';
import { GET } from '../[id]/students/route';

describe('Classes [id]/students — tenant and role isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let classBId: string;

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
    classBId = classB._id.toString();
    const studentB = seedStudent(schoolB._id, classB._id, { firstName: 'Bob' });
    await insertDocuments('students', [studentB]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('returns 404 for another school class', async () => {
    const res = await GET(createGetRequest(`http://localhost/api/classes/${classBId}/students`), { params: Promise.resolve({ id: classBId }) });
    expect(res.status).toBe(404);
  });

  it('forbids teacher not assigned to class', async () => {
    const classA = seedClass(schoolA._id, { name: 'Class A' });
    await insertDocuments('classes', [classA]);
    const id = classA._id.toString();
    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu', assignedClassIds: [] });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));

    const res = await GET(createGetRequest(`http://localhost/api/classes/${id}/students`), { params: Promise.resolve({ id }) });
    expect(res.status).toBe(403);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest(`http://localhost/api/classes/${classBId}/students`), { params: Promise.resolve({ id: classBId }) });
    expect(res.status).toBe(401);
  });
});