import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, seedClass, seedStudent, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createGetRequest } from '@/tests/helpers/int-utils';
import Student from '@/lib/models/Student';
import Class from '@/lib/models/Class';
import School from '@/lib/models/School';
import User from '@/lib/models/User';
import { GET } from '../[id]/id-card/route';

void Student; void Class; void School; void User;

describe('Student id-card — tenant and role isolation', () => {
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

  it('returns 404 for another school student', async () => {
    const res = await GET(createGetRequest(`http://localhost/api/students/${studentBId}/id-card`), { params: Promise.resolve({ id: studentBId }) });
    expect(res.status).toBe(404);
  });

  it('forbids teacher not assigned to class', async () => {
    const classA = seedClass(schoolA._id, { name: 'Class A' });
    await insertDocuments('classes', [classA]);
    const studentA = seedStudent(schoolA._id, classA._id, { firstName: 'Alice' });
    await insertDocuments('students', [studentA]);
    const id = studentA._id.toString();

    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu', assignedClassIds: [] });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));

    const res = await GET(createGetRequest(`http://localhost/api/students/${id}/id-card`), { params: Promise.resolve({ id }) });
    expect(res.status).toBe(403);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest(`http://localhost/api/students/${studentBId}/id-card`), { params: Promise.resolve({ id: studentBId }) });
    expect(res.status).toBe(401);
  });
});