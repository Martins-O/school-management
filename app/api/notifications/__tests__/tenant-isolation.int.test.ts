import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import { GET } from '../route';

describe('Notifications — tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);
    const recipient = '00000000000000000000000a';
    await insertDocuments('notifications', [
      { schoolId: schoolA._id, recipientId: new mongoose.Types.ObjectId(recipient), title: 'N A', message: 'm', type: 'INFO', isRead: false, createdAt: new Date() },
      { schoolId: schoolB._id, recipientId: new mongoose.Types.ObjectId(recipient), title: 'N B', message: 'm', type: 'INFO', isRead: false, createdAt: new Date() },
    ]);
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('lists only the own school notifications', async () => {
    const res = await GET(createGetRequest('http://localhost/api/notifications'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.notifications).toHaveLength(1);
    expect(body.data.notifications[0].title).toBe('N A');
  });

  it('returns 401 without a session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest('http://localhost/api/notifications'));
    expect(res.status).toBe(401);
  });
});