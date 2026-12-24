import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import mongoose from 'mongoose';
import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedStudent, seedClass, seedSubject, seedGrade, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, createGetRequest, createPostRequest } from '@/tests/helpers/int-utils';
import { GET, POST } from '../route';

const SCHOOL_ID = '000000000000000000000001';

describe('Grades CRUD', () => {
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
    const subject = seedSubject(school._id);
    await insertDocuments('subjects', [subject]);
    const students = [
      seedStudent(school._id, cls._id, { firstName: 'Alice' }),
      seedStudent(school._id, cls._id, { firstName: 'Bob' }),
    ];
    await insertDocuments('students', students);
    return { school, cls, subject, students };
  }

  it('GET /api/academic/grades — returns empty list initially', async () => {
    await seedData();
    const res = await GET(createGetRequest('http://localhost/api/academic/grades'));
    expect(res.status).toBe(200);
  });

  it('POST /api/academic/grades — creates a grade', async () => {
    const { cls, subject, students } = await seedData();
    const res = await POST(createPostRequest('http://localhost/api/academic/grades', {
      subjectId: subject._id.toString(),
      classId: cls._id.toString(),
      term: 'Term 1',
      academicYear: '2025/2026',
      records: [{ studentId: students[0]._id.toString(), score: 85, maxScore: 100 }],
    }));
    const body = await res.json();
    expect(res.status).toBe(201);
    expect(body.data.grades).toHaveLength(1);
    expect(body.data.grades[0].score).toBe(85);
  });

  it('GET /api/academic/grades — returns created grade', async () => {
    const { cls, subject, school, students } = await seedData();
    const admin = seedAdmin(school._id);
    await insertDocuments('users', [admin]);
    await insertDocuments('grades', [seedGrade(school._id, students[0]._id, subject._id, cls._id, admin._id)]);

    const res = await GET(createGetRequest(
      `http://localhost/api/academic/grades?classId=${cls._id.toString()}&subjectId=${subject._id.toString()}&term=Term%201&academicYear=2025%2f2026`
    ));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.grades).toHaveLength(1);
    expect(body.data.grades[0].score).toBe(85);
  });
});
