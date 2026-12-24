import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedClass, seedStudent, seedAttendance, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import { GET } from '../route';

describe('Attendance — tenant isolation', () => {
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
    const studentA = seedStudent(schoolA._id, classA._id);
    const studentB = seedStudent(schoolB._id, classB._id);
    await insertDocuments('students', [studentA, studentB]);
    const recA = seedAttendance(schoolA._id, studentA._id, classA._id, new mongoose.Types.ObjectId('00000000000000000000000a'));
    const recB = seedAttendance(schoolB._id, studentB._id, classB._id, new mongoose.Types.ObjectId('00000000000000000000000b'));
    await insertDocuments('attendances', [recA, recB]);
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('lists only the own school attendance', async () => {
    const res = await GET(createGetRequest('http://localhost/api/attendance'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.attendance).toHaveLength(1);
  });

  it('returns 401 without a session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest('http://localhost/api/attendance'));
    expect(res.status).toBe(401);
  });
});