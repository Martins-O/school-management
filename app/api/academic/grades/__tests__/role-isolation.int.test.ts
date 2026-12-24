import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, seedClass, seedStudent, seedSubject, seedGrade, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createPatchRequest, createDeleteRequest } from '@/tests/helpers/int-utils';
import Grade from '@/lib/models/Grade';
import { PATCH, DELETE } from '../[id]/route';

describe('Grades [id] — role and tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let teacherA: ReturnType<typeof seedTeacher>;
  let classB: ReturnType<typeof seedClass>;
  let studentB: ReturnType<typeof seedStudent>;
  let subjectB: ReturnType<typeof seedSubject>;
  let gradeBId: string;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu', assignedSubjectIds: [] });
    await insertDocuments('users', [adminA, teacherA]);

    classB = seedClass(schoolB._id, { name: 'Class B' });
    await insertDocuments('classes', [classB]);
    studentB = seedStudent(schoolB._id, classB._id, { firstName: 'Bob' });
    await insertDocuments('students', [studentB]);
    subjectB = seedSubject(schoolB._id, { name: 'Maths B', code: 'MB' });
    await insertDocuments('subjects', [subjectB]);
    const gradeB = seedGrade(schoolB._id, studentB._id, subjectB._id, classB._id, adminA._id, { score: 80 });
    await insertDocuments('grades', [gradeB]);
    gradeBId = gradeB._id.toString();

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('will not update another school grade', async () => {
    const patch = await PATCH(
      createPatchRequest(`http://localhost/api/academic/grades/${gradeBId}`, { score: 10 }),
      { params: Promise.resolve({ id: gradeBId }) }
    );
    expect(patch.status).toBe(404);
    const stored = await Grade.findOne({ _id: gradeBId }).lean();
    expect((stored as { score: number }).score).toBe(80);
  });

  it('will not delete another school grade', async () => {
    const del = await DELETE(
      createDeleteRequest(`http://localhost/api/academic/grades/${gradeBId}`),
      { params: Promise.resolve({ id: gradeBId }) }
    );
    expect(del.status).toBe(404);
    expect(await Grade.countDocuments({ _id: gradeBId })).toBe(1);
  });

  it('forbids teacher from updating/deleting a grade for unassigned subject', async () => {
    const classA = seedClass(schoolA._id, { name: 'Class A' });
    await insertDocuments('classes', [classA]);
    const studentA = seedStudent(schoolA._id, classA._id, { firstName: 'Alice' });
    await insertDocuments('students', [studentA]);
    const subjectA = seedSubject(schoolA._id, { name: 'Eng A', code: 'EA' });
    await insertDocuments('subjects', [subjectA]);
    const gradeA = seedGrade(schoolA._id, studentA._id, subjectA._id, classA._id, adminA._id, { score: 70 });
    await insertDocuments('grades', [gradeA]);
    const id = gradeA._id.toString();

    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));

    const patch = await PATCH(createPatchRequest(`http://localhost/api/academic/grades/${id}`, { score: 90 }), { params: Promise.resolve({ id }) });
    const del = await DELETE(createDeleteRequest(`http://localhost/api/academic/grades/${id}`), { params: Promise.resolve({ id }) });
    expect(patch.status).toBe(403);
    expect(del.status).toBe(403);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await PATCH(createPatchRequest(`http://localhost/api/academic/grades/${gradeBId}`, { score: 10 }), { params: Promise.resolve({ id: gradeBId }) });
    expect(res.status).toBe(401);
  });
});