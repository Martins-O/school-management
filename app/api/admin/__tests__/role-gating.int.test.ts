import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createGetRequest, createPatchRequest, createPostRequest, createDeleteRequest } from '@/tests/helpers/int-utils';
import { GET as ffGet, POST as ffPost } from '../feature-flags/route';
import { PATCH as ffPatch, DELETE as ffDelete } from '../feature-flags/[id]/route';
import { GET as rlGet, PATCH as rlPatch } from '../rate-limits/route';
import { GET as schoolsGet } from '../schools/route';
import { PATCH as schoolPatch } from '../schools/[id]/route';

describe('Admin routes — auth and role gating', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    await insertDocuments('schools', [schoolA]);
    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    await insertDocuments('users', [adminA]);
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('returns 401 without session for feature-flags', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await ffGet();
    expect(res.status).toBe(401);
  });

  it('forbids non-super-admin from feature-flags GET/POST', async () => {
    const get = await ffGet();
    const post = await ffPost(createPostRequest('http://localhost/api/admin/feature-flags', { key: 'x', enabled: true }));
    expect(get.status).toBe(403);
    expect(post.status).toBe(403);
  });

  it('forbids non-super-admin from feature-flags PATCH/DELETE', async () => {
    const patch = await ffPatch(createPatchRequest('http://localhost/api/admin/feature-flags/abc', { enabled: false }), { params: Promise.resolve({ id: 'abc' }) });
    const del = await ffDelete(createDeleteRequest('http://localhost/api/admin/feature-flags/abc'), { params: Promise.resolve({ id: 'abc' }) });
    expect(patch.status).toBe(403);
    expect(del.status).toBe(403);
  });

  it('forbids teacher from rate-limits GET/PATCH and schools list', async () => {
    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));
    const rl = await rlGet();
    const sch = await schoolsGet(createGetRequest('http://localhost/api/admin/schools'));
    expect(rl.status).toBe(403);
    expect(sch.status).toBe(403);
  });

  it('forbids admin from rate-limits PATCH and schools PATCH', async () => {
    const patchRl = await rlPatch(createPatchRequest('http://localhost/api/admin/rate-limits', { schoolId: schoolA._id.toString(), requestsPerMinute: 100 }));
    const patchSch = await schoolPatch(createPatchRequest('http://localhost/api/admin/schools/' + schoolA._id.toString(), { isActive: false }), { params: Promise.resolve({ id: schoolA._id.toString() }) });
    expect(patchRl.status).toBe(403);
    expect(patchSch.status).toBe(403);
  });

  it('rate-limits GET allows admin to see own school', async () => {
    const res = await rlGet();
    expect(res.status).toBe(200);
  });
});