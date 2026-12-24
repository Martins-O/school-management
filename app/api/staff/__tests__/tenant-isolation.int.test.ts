import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import { GET } from '../route';

// seedUser doesn't exist; use seedAdmin? staff are users. Use insertDocuments with manual user docs.
describe('Staff — tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);
    await insertDocuments('users', [
      { schoolId: schoolA._id, firstName: 'T', lastName: 'A', email: 'ta@test.edu', passwordHash: 'x', role: 'TEACHER', assignedClassIds: [], assignedSubjectIds: [], notificationPreferences: { defaults: { inApp: true, email: true, sms: false }, overrides: {} }, isActive: true },
      { schoolId: schoolB._id, firstName: 'T', lastName: 'B', email: 'tb@test.edu', passwordHash: 'x', role: 'TEACHER', assignedClassIds: [], assignedSubjectIds: [], notificationPreferences: { defaults: { inApp: true, email: true, sms: false }, overrides: {} }, isActive: true },
    ]);
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('lists only the own school staff', async () => {
    const res = await GET(createGetRequest('http://localhost/api/staff'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.staff).toHaveLength(1);
  });

  it('returns 401 without a session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest('http://localhost/api/staff'));
    expect(res.status).toBe(401);
  });
});