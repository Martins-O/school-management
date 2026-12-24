import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, seedSubject, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createPatchRequest, createDeleteRequest } from '@/tests/helpers/int-utils';
import Subject from '@/lib/models/Subject';
import { PATCH, DELETE } from '../[id]/route';

describe('Subjects [id] — role and tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let subjectBId: string;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    await insertDocuments('users', [adminA]);

    const subjectB = seedSubject(schoolB._id, { name: 'Maths B', code: 'MB' });
    await insertDocuments('subjects', [subjectB]);
    subjectBId = subjectB._id.toString();

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('will not update another school subject', async () => {
    const res = await PATCH(createPatchRequest(`http://localhost/api/academic/subjects/${subjectBId}`, { name: 'Hijacked' }), { params: Promise.resolve({ id: subjectBId }) });
    expect(res.status).toBe(404);
    const stored = await Subject.findOne({ _id: subjectBId }).lean();
    expect((stored as { name: string }).name).toBe('Maths B');
  });

  it('will not delete (deactivate) another school subject', async () => {
    const res = await DELETE(createDeleteRequest(`http://localhost/api/academic/subjects/${subjectBId}`), { params: Promise.resolve({ id: subjectBId }) });
    expect(res.status).toBe(404);
    const stored = await Subject.findOne({ _id: subjectBId }).lean();
    expect((stored as { isActive: boolean }).isActive).toBe(true);
  });

  it('forbids teacher from updating/deleting a subject', async () => {
    const subjectA = seedSubject(schoolA._id, { name: 'Eng A', code: 'EA' });
    await insertDocuments('subjects', [subjectA]);
    const id = subjectA._id.toString();
    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));

    const patch = await PATCH(createPatchRequest(`http://localhost/api/academic/subjects/${id}`, { name: 'Changed' }), { params: Promise.resolve({ id }) });
    const del = await DELETE(createDeleteRequest(`http://localhost/api/academic/subjects/${id}`), { params: Promise.resolve({ id }) });
    expect(patch.status).toBe(403);
    expect(del.status).toBe(403);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await PATCH(createPatchRequest(`http://localhost/api/academic/subjects/${subjectBId}`, { name: 'X' }), { params: Promise.resolve({ id: subjectBId }) });
    expect(res.status).toBe(401);
  });
});