import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createGetRequest, createPatchRequest, createDeleteRequest } from '@/tests/helpers/int-utils';
import User from '@/lib/models/User';
import { GET, PATCH, DELETE } from '../[id]/route';

describe('Staff [id] — tenant and role isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let staffBId: string;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    await insertDocuments('users', [adminA]);

    const staffB = seedTeacher(schoolB._id, { email: 'staff-b@test.edu', firstName: 'Bob' });
    await insertDocuments('users', [staffB]);
    staffBId = staffB._id.toString();

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('GET returns 404 for another school staff', async () => {
    const res = await GET(createGetRequest(`http://localhost/api/staff/${staffBId}`), { params: Promise.resolve({ id: staffBId }) });
    expect(res.status).toBe(404);
  });

  it('PATCH will not update another school staff', async () => {
    const res = await PATCH(createPatchRequest(`http://localhost/api/staff/${staffBId}`, { firstName: 'Hijacked' }), { params: Promise.resolve({ id: staffBId }) });
    expect(res.status).toBe(404);
    const stored = await User.findOne({ _id: staffBId }).lean();
    expect((stored as { firstName: string }).firstName).toBe('Bob');
  });

  it('DELETE will not deactivate another school staff', async () => {
    const res = await DELETE(createDeleteRequest(`http://localhost/api/staff/${staffBId}`), { params: Promise.resolve({ id: staffBId }) });
    expect(res.status).toBe(404);
    const stored = await User.findOne({ _id: staffBId }).lean();
    expect((stored as { isActive: boolean }).isActive).toBe(true);
  });

  it('forbids teacher from updating/deleting staff', async () => {
    const staffA = seedTeacher(schoolA._id, { email: 'staff-a@test.edu', firstName: 'Alice' });
    await insertDocuments('users', [staffA]);
    const id = staffA._id.toString();
    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));

    const patch = await PATCH(createPatchRequest(`http://localhost/api/staff/${id}`, { firstName: 'Changed' }), { params: Promise.resolve({ id }) });
    const del = await DELETE(createDeleteRequest(`http://localhost/api/staff/${id}`), { params: Promise.resolve({ id }) });
    expect(patch.status).toBe(403);
    expect(del.status).toBe(403);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest(`http://localhost/api/staff/${staffBId}`), { params: Promise.resolve({ id: staffBId }) });
    expect(res.status).toBe(401);
  });
});