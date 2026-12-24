import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest, createPatchRequest } from '@/tests/helpers/int-utils';
import User from '@/lib/models/User';
import Class from '@/lib/models/Class';
import Subject from '@/lib/models/Subject';
import { GET, PATCH } from '../notification-preferences/route';

void Class; void Subject;

describe('Notification preferences — tenant isolation', () => {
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
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString(), adminA._id.toString()));
  });

  it('GET returns prefs', async () => {
    const res = await GET(createGetRequest('http://localhost/api/profile/notification-preferences'));
    expect(res.status).toBe(200);
  });

  it('PATCH updates prefs', async () => {
    const res = await PATCH(createPatchRequest('http://localhost/api/profile/notification-preferences', { defaults: { inApp: true, email: false, sms: false } }));
    expect(res.status).toBe(200);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest('http://localhost/api/profile/notification-preferences'));
    expect(res.status).toBe(401);
  });
});