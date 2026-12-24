import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import '@/lib/models/Student';
import '@/lib/models/Subject';
import { GET } from '../route';

describe('Grades — tenant isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;

  beforeAll(async () => { await startMemoryServer(); await connectTestDb(); });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);
    const subjA = new mongoose.Types.ObjectId();
    const subjB = new mongoose.Types.ObjectId();
    const stuA = new mongoose.Types.ObjectId();
    const stuB = new mongoose.Types.ObjectId();
    const clsA = new mongoose.Types.ObjectId();
    const clsB = new mongoose.Types.ObjectId();
    await insertDocuments('grades', [
      { schoolId: schoolA._id, studentId: stuA, subjectId: subjA, classId: clsA, term: 'Term 1', academicYear: '2025/2026', score: 80, maxScore: 100, gradedBy: new mongoose.Types.ObjectId('00000000000000000000000a') },
      { schoolId: schoolB._id, studentId: stuB, subjectId: subjB, classId: clsB, term: 'Term 1', academicYear: '2025/2026', score: 70, maxScore: 100, gradedBy: new mongoose.Types.ObjectId('00000000000000000000000b') },
    ]);
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('lists only the own school grades', async () => {
    const res = await GET(createGetRequest('http://localhost/api/academic/grades'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.grades).toHaveLength(1);
  });

  it('returns 401 without a session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest('http://localhost/api/academic/grades'));
    expect(res.status).toBe(401);
  });
});