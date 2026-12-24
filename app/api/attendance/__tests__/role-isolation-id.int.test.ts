import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, seedClass, seedStudent, seedAttendance, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createPatchRequest } from '@/tests/helpers/int-utils';
import Attendance from '@/lib/models/Attendance';
import { PATCH } from '../[id]/route';

describe('Attendance [id] — role and tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let recBId: string;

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
    const recB = seedAttendance(schoolB._id, studentB._id, classB._id, adminA._id, { status: 'PRESENT' });
    await insertDocuments('attendances', [recB]);
    recBId = recB._id.toString();

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('will not update another school attendance record', async () => {
    const res = await PATCH(createPatchRequest(`http://localhost/api/attendance/${recBId}`, { status: 'ABSENT' }), { params: Promise.resolve({ id: recBId }) });
    expect(res.status).toBe(404);
    const stored = await Attendance.findOne({ _id: recBId }).lean();
    expect((stored as { status: string }).status).toBe('PRESENT');
  });

  it('forbids teacher not assigned to class', async () => {
    const classA = seedClass(schoolA._id, { name: 'Class A' });
    await insertDocuments('classes', [classA]);
    const studentA = seedStudent(schoolA._id, classA._id, { firstName: 'Alice' });
    await insertDocuments('students', [studentA]);
    const recA = seedAttendance(schoolA._id, studentA._id, classA._id, adminA._id, { status: 'PRESENT' });
    await insertDocuments('attendances', [recA]);
    const id = recA._id.toString();

    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu', assignedClassIds: [] });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));

    const res = await PATCH(createPatchRequest(`http://localhost/api/attendance/${id}`, { status: 'ABSENT' }), { params: Promise.resolve({ id }) });
    expect(res.status).toBe(403);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await PATCH(createPatchRequest(`http://localhost/api/attendance/${recBId}`, { status: 'ABSENT' }), { params: Promise.resolve({ id: recBId }) });
    expect(res.status).toBe(401);
  });
});