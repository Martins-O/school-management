import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createPostRequest } from '@/tests/helpers/int-utils';
import User from '@/lib/models/User';
import { POST } from '../[id]/reset-password/route';

describe('Staff reset-password — tenant and role isolation', () => {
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

  it('returns 404 for another school staff', async () => {
    const res = await POST(createPostRequest(`http://localhost/api/staff/${staffBId}/reset-password`, {}), { params: Promise.resolve({ id: staffBId }) });
    expect(res.status).toBe(404);
  });

  it('forbids teacher', async () => {
    const staffA = seedTeacher(schoolA._id, { email: 'staff-a@test.edu' });
    await insertDocuments('users', [staffA]);
    const id = staffA._id.toString();
    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));
    const res = await POST(createPostRequest(`http://localhost/api/staff/${id}/reset-password`, {}), { params: Promise.resolve({ id }) });
    expect(res.status).toBe(403);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await POST(createPostRequest(`http://localhost/api/staff/${staffBId}/reset-password`, {}), { params: Promise.resolve({ id: staffBId }) });
    expect(res.status).toBe(401);
  });
});