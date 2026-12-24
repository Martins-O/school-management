import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedClass, seedStudent, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest } from '@/tests/helpers/int-utils';
import Student from '@/lib/models/Student';
import Class from '@/lib/models/Class';
import User from '@/lib/models/User';
import { GET } from '../export/route';

void Student; void Class; void User;

describe('Students export — tenant isolation', () => {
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

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    await insertDocuments('users', [adminA]);

    const classB = seedClass(schoolB._id, { name: 'Class B' });
    await insertDocuments('classes', [classB]);
    const studentB = seedStudent(schoolB._id, classB._id, { firstName: 'BobUnique', lastName: 'Smith' });
    await insertDocuments('students', [studentB]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('does not include other school students in CSV', async () => {
    const res = await GET(createGetRequest('http://localhost/api/students/export'));
    const text = await res.text();
    expect(res.status).toBe(200);
    expect(text).not.toContain('BobUnique');
  });

  it('returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await GET(createGetRequest('http://localhost/api/students/export'));
    expect(res.status).toBe(401);
  });
});