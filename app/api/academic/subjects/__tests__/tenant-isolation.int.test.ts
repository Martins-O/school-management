import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import Subject from '@/lib/models/Subject';
import { GET } from '../route';

describe('Subjects — tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;

  beforeAll(async () => {
    await startMemoryServer();
    await connectTestDb();
  });

  afterAll(async () => {
    await stopMemoryServer();
  });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    await insertDocuments('users', [adminA]);

    await insertDocuments('subjects', [
      { schoolId: schoolA._id, name: 'Maths A', code: 'MA', level: 'SECONDARY', isActive: true },
      { schoolId: schoolB._id, name: 'Maths B', code: 'MB', level: 'SECONDARY', isActive: true },
    ]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('lists only the own school subjects', async () => {
    const res = await GET(createGetRequest('http://localhost/api/academic/subjects'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.subjects).toHaveLength(1);
    expect(body.data.subjects[0].code).toBe('MA');
  });

  it('returns 401 without a session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest('http://localhost/api/academic/subjects'));
    expect(res.status).toBe(401);
  });
});