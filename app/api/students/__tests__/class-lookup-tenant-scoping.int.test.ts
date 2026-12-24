import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedClass, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createPostRequest } from '@/tests/helpers/int-utils';
import Student from '@/lib/models/Student';
import Notification from '@/lib/models/Notification';
import { POST } from '../route';

describe('Tenant Isolation — Students route class lookup', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let classB: ReturnType<typeof seedClass>;

  beforeAll(async () => {
    await startMemoryServer();
    await connectTestDb();
  });

  afterAll(async () => {
    await stopMemoryServer();
  });

  beforeEach(async () => {
    await clearTestDb();

    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    const adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    await insertDocuments('users', [adminA]);

    classB = seedClass(schoolB._id, { name: 'Class B1' });
    await insertDocuments('classes', [classB]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('rejects a class that belongs to another school and creates nothing', async () => {
    const res = await POST(
      createPostRequest('http://localhost/api/students', {
        firstName: 'Charlie',
        lastName: 'Test',
        dateOfBirth: '2011-06-01',
        enrollmentDate: '2025-09-01',
        gender: 'MALE',
        level: 'PRIMARY',
        classId: classB._id.toString(),
      })
    );
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toContain('Class not found');
    expect(await Student.countDocuments({})).toBe(0);
    expect(await Notification.countDocuments({})).toBe(0);
  });
});
