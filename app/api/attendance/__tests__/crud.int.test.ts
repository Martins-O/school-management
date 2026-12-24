import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import mongoose from 'mongoose';
import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedStudent, seedClass, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest, createPostRequest } from '@/tests/helpers/int-utils';
import { GET } from '../route';
import { POST } from '../bulk/route';

const SCHOOL_ID = '000000000000000000000001';

describe('Attendance CRUD', () => {
  beforeAll(async () => {
    await startMemoryServer();
    await connectTestDb();
  });
  afterAll(async () => { await stopMemoryServer(); });

  beforeEach(async () => {
    await clearTestDb();
    vi.mocked(getServerSession).mockResolvedValue(adminSession(SCHOOL_ID));
  });

  async function seedData() {
    const school = seedSchool({ _id: new mongoose.Types.ObjectId(SCHOOL_ID), slug: 'test' });
    await insertDocuments('schools', [school]);
    const cls = seedClass(school._id);
    await insertDocuments('classes', [cls]);
    const students = [
      seedStudent(school._id, cls._id, { firstName: 'Alice' }),
      seedStudent(school._id, cls._id, { firstName: 'Bob' }),
    ];
    await insertDocuments('students', students);
    return { school, cls, students };
  }

  it('GET /api/attendance — returns empty list initially', async () => {
    await seedData();
    const res = await GET(createGetRequest('http://localhost/api/attendance'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.attendance).toEqual([]);
  });

  it('POST /api/attendance/bulk — records attendance', async () => {
    const { cls, students } = await seedData();
    const res = await POST(createPostRequest('http://localhost/api/attendance/bulk', {
      classId: cls._id.toString(),
      date: '2025-09-15',
      records: [
        { studentId: students[0]._id.toString(), status: 'PRESENT' },
        { studentId: students[1]._id.toString(), status: 'ABSENT' },
      ],
    }));
    const body = await res.json();
    expect(res.status).toBe(201);
    expect(body.data.count).toBe(2);
    expect(body.data.attendance).toHaveLength(2);
  });

  it('GET /api/attendance — returns recorded attendance', async () => {
    const { cls, students } = await seedData();
    await POST(createPostRequest('http://localhost/api/attendance/bulk', {
      classId: cls._id.toString(),
      date: '2025-09-15',
      records: [
        { studentId: students[0]._id.toString(), status: 'PRESENT' },
      ],
    }));
    const res = await GET(createGetRequest(`http://localhost/api/attendance?classId=${cls._id.toString()}`));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.attendance).toHaveLength(1);
    expect(body.data.attendance[0].status).toBe('PRESENT');
  });

  it('POST /api/attendance/bulk — rejects invalid studentId', async () => {
    const { cls } = await seedData();
    const res = await POST(createPostRequest('http://localhost/api/attendance/bulk', {
      classId: cls._id.toString(),
      date: '2025-09-15',
      records: [{ studentId: 'invalid', status: 'PRESENT' }],
    }));
    expect(res.status).toBe(400);
  });
});
