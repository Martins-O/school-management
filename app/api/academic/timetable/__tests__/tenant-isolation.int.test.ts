import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import { GET } from '../route';

describe('Timetable — tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);
    await insertDocuments('timetables', [
      { schoolId: schoolA._id, classId: new mongoose.Types.ObjectId(), subjectId: new mongoose.Types.ObjectId(), teacherId: new mongoose.Types.ObjectId(), dayOfWeek: 1, startTime: '09:00', endTime: '10:00', term: 'Term 1', academicYear: '2025/2026' },
      { schoolId: schoolB._id, classId: new mongoose.Types.ObjectId(), subjectId: new mongoose.Types.ObjectId(), teacherId: new mongoose.Types.ObjectId(), dayOfWeek: 1, startTime: '09:00', endTime: '10:00', term: 'Term 1', academicYear: '2025/2026' },
    ]);
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('lists only the own school entries', async () => {
    const res = await GET(createGetRequest('http://localhost/api/academic/timetable'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.entries).toHaveLength(1);
  });

  it('returns 401 without a session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest('http://localhost/api/academic/timetable'));
    expect(res.status).toBe(401);
  });
});