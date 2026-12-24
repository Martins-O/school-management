import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedClass, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import { GET } from '../route';

describe('Classes — tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);
    await insertDocuments('classes', [
      seedClass(schoolA._id, { name: 'Class A' }),
      seedClass(schoolB._id, { name: 'Class B' }),
    ]);
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('lists only the own school classes', async () => {
    const res = await GET(createGetRequest('http://localhost/api/classes'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.classes).toHaveLength(1);
    expect(body.data.classes[0].name).toBe('Class A');
  });

  it('returns 401 without a session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest('http://localhost/api/classes'));
    expect(res.status).toBe(401);
  });
});