import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, seedClass, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createPatchRequest, createDeleteRequest } from '@/tests/helpers/int-utils';
import Class from '@/lib/models/Class';
import { PATCH, DELETE } from '../[id]/route';

describe('Classes [id] — role and tenant isolation', () => {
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

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('will not update another school class', async () => {
    const res = await PATCH(createPatchRequest(`http://localhost/api/classes/${classBId}`, { name: 'Hijacked' }), { params: Promise.resolve({ id: classBId }) });
    expect(res.status).toBe(404);
    const stored = await Class.findOne({ _id: classBId }).lean();
    expect((stored as { name: string }).name).toBe('Class B');
  });

  it('will not delete another school class', async () => {
    const res = await DELETE(createDeleteRequest(`http://localhost/api/classes/${classBId}`), { params: Promise.resolve({ id: classBId }) });
    expect(res.status).toBe(404);
    expect(await Class.countDocuments({ _id: classBId })).toBe(1);
  });

  it('forbids teacher from updating/deleting a class', async () => {
    const classA = seedClass(schoolA._id, { name: 'Class A' });
    await insertDocuments('classes', [classA]);
    const id = classA._id.toString();
    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));

    const patch = await PATCH(createPatchRequest(`http://localhost/api/classes/${id}`, { name: 'Changed' }), { params: Promise.resolve({ id }) });
    const del = await DELETE(createDeleteRequest(`http://localhost/api/classes/${id}`), { params: Promise.resolve({ id }) });
    expect(patch.status).toBe(403);
    expect(del.status).toBe(403);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await PATCH(createPatchRequest(`http://localhost/api/classes/${classBId}`, { name: 'X' }), { params: Promise.resolve({ id: classBId }) });
    expect(res.status).toBe(401);
  });
});