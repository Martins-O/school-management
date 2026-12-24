import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, seedClass, seedSubject, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createPatchRequest, createDeleteRequest } from '@/tests/helpers/int-utils';
import Timetable from '@/lib/models/Timetable';
import { PATCH, DELETE } from '../[id]/route';

describe('Timetable [id] — role and tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let entryBId: string;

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
    const subjectB = seedSubject(schoolB._id, { name: 'Maths B', code: 'MB' });
    await insertDocuments('classes', [classB]);
    await insertDocuments('subjects', [subjectB]);
    const entryB = {
      schoolId: schoolB._id,
      classId: classB._id,
      subjectId: subjectB._id,
      teacherId: null,
      dayOfWeek: 1,
      startTime: '09:00',
      endTime: '10:00',
      term: 'Term 1',
      academicYear: '2025/2026',
    };
    await insertDocuments('timetables', [entryB]);
    entryBId = (entryB as unknown as { _id?: string })._id
      ? String((entryB as unknown as { _id: unknown })._id)
      : '';
    // fetch id
    const stored = await Timetable.findOne({ schoolId: schoolB._id.toString() }).lean();
    entryBId = (stored as { _id: { toString(): string } })._id.toString();

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('will not update another school timetable entry', async () => {
    const res = await PATCH(createPatchRequest(`http://localhost/api/academic/timetable/${entryBId}`, { startTime: '11:00', endTime: '12:00' }), { params: Promise.resolve({ id: entryBId }) });
    expect(res.status).toBe(404);
  });

  it('will not delete another school timetable entry', async () => {
    const res = await DELETE(createDeleteRequest(`http://localhost/api/academic/timetable/${entryBId}`), { params: Promise.resolve({ id: entryBId }) });
    expect(res.status).toBe(404);
    expect(await Timetable.countDocuments({ _id: entryBId })).toBe(1);
  });

  it('forbids teacher from updating/deleting', async () => {
    const classA = seedClass(schoolA._id, { name: 'Class A' });
    const subjectA = seedSubject(schoolA._id, { name: 'Eng A', code: 'EA' });
    await insertDocuments('classes', [classA]);
    await insertDocuments('subjects', [subjectA]);
    const entryA = new (await import('mongoose')).default.Types.ObjectId();
    await insertDocuments('timetables', [{ schoolId: schoolA._id, classId: classA._id, subjectId: subjectA._id, teacherId: null, dayOfWeek: 2, startTime: '09:00', endTime: '10:00', term: 'Term 1', academicYear: '2025/2026' }]);
    const storedA = await Timetable.findOne({ schoolId: schoolA._id.toString() }).lean();
    const id = (storedA as { _id: { toString(): string } })._id.toString();

    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));

    const patch = await PATCH(createPatchRequest(`http://localhost/api/academic/timetable/${id}`, { startTime: '11:00', endTime: '12:00' }), { params: Promise.resolve({ id }) });
    const del = await DELETE(createDeleteRequest(`http://localhost/api/academic/timetable/${id}`), { params: Promise.resolve({ id }) });
    expect(patch.status).toBe(403);
    expect(del.status).toBe(403);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await PATCH(createPatchRequest(`http://localhost/api/academic/timetable/${entryBId}`, { startTime: '11:00', endTime: '12:00' }), { params: Promise.resolve({ id: entryBId }) });
    expect(res.status).toBe(401);
  });
});