import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedClass, seedStudent, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import { GET } from '../route';

describe('Dashboard — tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);
    const classA = seedClass(schoolA._id);
    const classB = seedClass(schoolB._id);
    await insertDocuments('classes', [classA, classB]);
    await insertDocuments('students', [
      seedStudent(schoolA._id, classA._id, { firstName: 'A1' }),
      seedStudent(schoolB._id, classB._id, { firstName: 'B1' }),
      seedStudent(schoolB._id, classB._id, { firstName: 'B2' }),
    ]);
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('returns only the own school counts', async () => {
    const res = await GET(createGetRequest('http://localhost/api/dashboard'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.totalStudents).toBe(1);
  });

  it('returns 401 without a session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest('http://localhost/api/dashboard'));
    expect(res.status).toBe(401);
  });
});