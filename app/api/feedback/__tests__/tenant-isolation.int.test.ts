import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import Feedback from '@/lib/models/Feedback';
import School from '@/lib/models/School';
import User from '@/lib/models/User';
import { GET as listGet } from '../route';
import { GET as byIdGet } from '../[id]/route';

void School; void User;

describe('Feedback — tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let feedbackBId: string;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu', firstName: 'Admin', lastName: 'A' });
    await insertDocuments('users', [adminA]);

    const fbB = { schoolId: schoolB._id, userId: adminA._id, userName: 'X', userEmail: 'x@x.com', userRole: 'ADMIN', category: 'GENERAL', subject: 'B', message: 'msg', status: 'NEW' };
    await insertDocuments('feedbacks', [fbB]);
    const stored = await Feedback.findOne({ schoolId: schoolB._id.toString() }).lean();
    feedbackBId = (stored as { _id: { toString(): string } })._id.toString();

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString(), adminA._id.toString()));
  });

  it('lists only own-school feedback', async () => {
    const fbA = { schoolId: schoolA._id, userId: adminA._id, userName: 'Admin A', userEmail: 'admin-a@test.edu', userRole: 'ADMIN', category: 'GENERAL', subject: 'A', message: 'msgA', status: 'NEW' };
    await insertDocuments('feedbacks', [fbA]);
    const res = await listGet(createGetRequest('http://localhost/api/feedback'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.feedbacks).toHaveLength(1);
    expect(body.data.feedbacks[0].subject).toBe('A');
  });

  it('GET by id returns 404 for other school feedback', async () => {
    const res = await byIdGet(createGetRequest(`http://localhost/api/feedback/${feedbackBId}`), { params: Promise.resolve({ id: feedbackBId }) });
    expect(res.status).toBe(404);
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await listGet(createGetRequest('http://localhost/api/feedback'));
    expect(res.status).toBe(401);
  });
});