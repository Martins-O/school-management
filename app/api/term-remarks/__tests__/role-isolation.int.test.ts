import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import {
  seedSchool,
  seedAdmin,
  seedTeacher,
  seedClass,
  seedStudent,
  insertDocuments,
} from '@/tests/helpers/seed';
import {
  adminSession,
  teacherSession,
  createGetRequest,
  createPostRequest,
} from '@/tests/helpers/int-utils';
import TermRemark from '@/lib/models/TermRemark';
import { GET, POST } from '../route';

describe('Term remarks — teacher role and tenant limits', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let teacherA: ReturnType<typeof seedTeacher>;
  let classA: ReturnType<typeof seedClass>;
  let classA2: ReturnType<typeof seedClass>;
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

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    classA = seedClass(schoolA._id, { name: 'Class A1' });
    classA2 = seedClass(schoolA._id, { name: 'Class A2' });
    classB = seedClass(schoolB._id, { name: 'Class B1' });
    await insertDocuments('classes', [classA, classA2, classB]);

    // Teacher is only assigned to classA.
    await insertDocuments('users', [{ ...teacherA, assignedClassIds: [classA._id] }, adminA]);

    studentA = seedStudent(schoolA._id, classA._id, { firstName: 'Alice' });
    await insertDocuments('students', [studentA]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  function remarkBody(classId: string) {
    return {
      classId,
      term: 'Term 1',
      academicYear: '2025/2026',
      remarks: [{ studentId: studentA._id.toString(), remarks: 'Good progress' }],
    };
  }

  it('forbids a teacher from saving remarks for an unassigned class', async () => {
    vi.mocked(getServerSession).mockResolvedValue(
      teacherSession(schoolA._id.toString(), teacherA._id.toString())
    );

    const res = await POST(
      createPostRequest('http://localhost/api/term-remarks', remarkBody(classA2._id.toString()))
    );

    expect(res.status).toBe(403);
    expect(await TermRemark.countDocuments({})).toBe(0);
  });

  it('lets an assigned teacher save remarks for their class', async () => {
    vi.mocked(getServerSession).mockResolvedValue(
      teacherSession(schoolA._id.toString(), teacherA._id.toString())
    );

    const res = await POST(
      createPostRequest('http://localhost/api/term-remarks', remarkBody(classA._id.toString()))
    );

    expect(res.status).toBe(200);
    expect(await TermRemark.countDocuments({ schoolId: schoolA._id.toString() })).toBe(1);
  });

  it('rejects a class from another school', async () => {
    const res = await POST(
      createPostRequest('http://localhost/api/term-remarks', remarkBody(classB._id.toString()))
    );
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toContain('Class not found');
    expect(await TermRemark.countDocuments({})).toBe(0);
  });

  it('forbids a teacher from reading remarks for an unassigned class', async () => {
    vi.mocked(getServerSession).mockResolvedValue(
      teacherSession(schoolA._id.toString(), teacherA._id.toString())
    );

    const res = await GET(
      createGetRequest(
        `http://localhost/api/term-remarks?classId=${classA2._id}&term=Term%201&academicYear=2025%2F2026`
      )
    );

    expect(res.status).toBe(403);
  });
});
