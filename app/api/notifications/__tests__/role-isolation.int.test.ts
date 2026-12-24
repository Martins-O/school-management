import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest, createPatchRequest } from '@/tests/helpers/int-utils';
import Notification from '@/lib/models/Notification';
import { GET as listGet, PATCH as listPatch } from '../route';
import { PATCH as byIdPatch } from '../[id]/route';
import { GET as unreadGet } from '../unread-count/route';

describe('Notifications — tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let notifBId: string;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    await insertDocuments('users', [adminA]);

    const nB = { schoolId: schoolB._id, recipientId: new mongoose.Types.ObjectId(), type: 'INFO', title: 'B', message: 'B', isRead: false };
    await insertDocuments('notifications', [nB]);
    const stored = await Notification.findOne({ schoolId: schoolB._id.toString() }).lean();
    notifBId = (stored as { _id: { toString(): string } })._id.toString();

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString(), adminA._id.toString()));
  });

  it('lists only own-school notifications', async () => {
    // seed an own notification for adminA
    await insertDocuments('notifications', [{ schoolId: schoolA._id, recipientId: adminA._id, type: 'INFO', title: 'A', message: 'A', isRead: false }]);
    const res = await listGet(createGetRequest('http://localhost/api/notifications'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.notifications).toHaveLength(1);
    expect(body.data.notifications[0].title).toBe('A');
  });

  it('unread-count only own school', async () => {
    const res = await unreadGet(createGetRequest('http://localhost/api/notifications/unread-count'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.unreadCount).toBe(0);
  });

  it('cannot mark another school notification read', async () => {
    const res = await byIdPatch(createPatchRequest(`http://localhost/api/notifications/${notifBId}`, {}), { params: Promise.resolve({ id: notifBId }) });
    expect(res.status).toBe(404);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await listGet(createGetRequest('http://localhost/api/notifications'));
    expect(res.status).toBe(401);
  });
});