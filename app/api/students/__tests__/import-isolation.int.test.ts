import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createPostRequest } from '@/tests/helpers/int-utils';
import { POST } from '../import/route';

describe('Students import — auth and role gating', () => {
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

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await POST(createPostRequest('http://localhost/api/students/import', {}));
    expect(res.status).toBe(401);
  });

  it('forbids teacher', async () => {
    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));
    const res = await POST(createPostRequest('http://localhost/api/students/import', {}));
    expect(res.status).toBe(403);
  });

  it('returns 400 when no file provided', async () => {
    const res = await POST(createPostRequest('http://localhost/api/students/import', {}));
    expect(res.status).toBe(400);
  });
});