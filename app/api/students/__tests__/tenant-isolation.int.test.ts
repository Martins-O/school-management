import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import mongoose from 'mongoose';
import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedStudent, seedClass, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest, createPostRequest } from '@/tests/helpers/int-utils';
import { GET } from '../route';
import { POST } from '../route';

describe('Tenant Isolation — Students', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let adminB: ReturnType<typeof seedAdmin>;
  let classA: ReturnType<typeof seedClass>;
  let classB: ReturnType<typeof seedClass>;
  let studentA: ReturnType<typeof seedStudent>;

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

    adminA = seedAdmin(schoolA._id);
    adminB = seedAdmin(schoolB._id);
    await insertDocuments('users', [adminA, adminB]);

    classA = seedClass(schoolA._id, { name: 'Class A1' });
    classB = seedClass(schoolB._id, { name: 'Class B1' });
    await insertDocuments('classes', [classA, classB]);

    studentA = seedStudent(schoolA._id, classA._id, { firstName: 'Alice' });
    await insertDocuments('students', [studentA]);

    await insertDocuments('students', [
      seedStudent(schoolB._id, classB._id, { firstName: 'Bob' }),
    ]);
  });

  it('GET /api/students — School A sees only its students', async () => {
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));

    const req = createGetRequest('http://localhost/api/students');
    const res = await GET(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.students).toHaveLength(1);
    expect(body.data.students[0].firstName).toBe('Alice');
    expect(body.data.students[0].firstName).not.toBe('Bob');
  });

  it('GET /api/students — School B sees only its students', async () => {
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolB._id.toString()));

    const req = createGetRequest('http://localhost/api/students');
    const res = await GET(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.students).toHaveLength(1);
    expect(body.data.students[0].firstName).toBe('Bob');
  });

  it('POST /api/students — creates student scoped to correct school', async () => {
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));

    const req = createPostRequest('http://localhost/api/students', {
      firstName: 'Charlie',
      lastName: 'Test',
      dateOfBirth: '2011-06-01',
      enrollmentDate: '2025-09-01',
      gender: 'MALE',
      level: 'PRIMARY',
      classId: classA._id.toString(),
    });
    const res = await POST(req);
    const body = await res.json();
    expect(res.status).toBe(201);
    expect(body.data.student.firstName).toBe('Charlie');

    const allStudents = await mongoose.connection.collection('students').find({}).toArray();
    expect(allStudents).toHaveLength(3);
    const charlie = allStudents.find((s) => s.firstName === 'Charlie');
    expect(charlie).toBeDefined();
    expect(charlie!.schoolId.toString()).toBe(schoolA._id.toString());
  });

  it('POST /api/students — rejects cross-tenant classId', async () => {
    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));

    const req = createPostRequest('http://localhost/api/students', {
      firstName: 'Charlie',
      lastName: 'Test',
      dateOfBirth: '2011-06-01',
      enrollmentDate: '2025-09-01',
      gender: 'MALE',
      level: 'PRIMARY',
      classId: classB._id.toString(),
    });
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toContain('Class not found');
  });
});
