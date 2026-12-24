import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import '@/lib/models/User';
import '@/lib/models/Class';
import '@/lib/models/Subject';
import { GET } from '../route';

describe('Profile — tenant isolation', () => {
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

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu', firstName: 'Alice' });
    await insertDocuments('users', [adminA]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString(), adminA._id.toString()));
  });

  it('GET returns own profile only', async () => {
    const res = await GET(createGetRequest('http://localhost/api/profile'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.user.email).toBe('admin-a@test.edu');
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest('http://localhost/api/profile'));
    expect(res.status).toBe(401);
  });

  it('ignores spoofed x-school-id header', async () => {
    const req = createGetRequest('http://localhost/api/profile', { 'x-school-id': schoolB._id.toString() });
    const res = await GET(req);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.user.email).toBe('admin-a@test.edu');
  });
});