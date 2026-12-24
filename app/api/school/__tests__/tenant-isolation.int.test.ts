import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createGetRequest, createPatchRequest } from '@/tests/helpers/int-utils';
import School from '@/lib/models/School';
import { GET, PATCH } from '../route';

describe('School — tenant and role isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    await insertDocuments('users', [adminA]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('GET returns only own school', async () => {
    const res = await GET(createGetRequest('http://localhost/api/school'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.school.name).toBe('School A');
  });

  it('PATCH by teacher forbidden', async () => {
    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));
    const res = await PATCH(createPatchRequest('http://localhost/api/school', { name: 'Changed' }));
    expect(res.status).toBe(403);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest('http://localhost/api/school'));
    expect(res.status).toBe(401);
  });
});