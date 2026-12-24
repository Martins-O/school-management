import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedAdmin, seedTeacher, seedClass, seedStudent, insertDocuments } from '@/tests/helpers/seed';
import { adminSession, teacherSession, createPostRequest } from '@/tests/helpers/int-utils';
import { POST as singleExport } from '../[studentId]/export/route';
import { POST as bulkExport } from '../export/bulk/route';

describe('Report cards export — tenant and role isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let studentBId: string;
  let classBId: string;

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
    classBId = classB._id.toString();
    const studentB = seedStudent(schoolB._id, classB._id, { firstName: 'Bob' });
    await insertDocuments('students', [studentB]);
    studentBId = studentB._id.toString();

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  it('single export returns 404 for other school student', async () => {
    const url = `http://localhost/api/report-cards/${studentBId}/export?term=Term%201&academicYear=2025%2F2026`;
    const res = await singleExport(createPostRequest(url, {}), { params: Promise.resolve({ studentId: studentBId }) });
    expect(res.status).toBe(404);
  });

  it('single export forbids teacher unassigned', async () => {
    const classA = seedClass(schoolA._id, { name: 'Class A' });
    await insertDocuments('classes', [classA]);
    const studentA = seedStudent(schoolA._id, classA._id, { firstName: 'Alice' });
    await insertDocuments('students', [studentA]);
    const id = studentA._id.toString();
    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu', assignedClassIds: [] });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));
    const url = `http://localhost/api/report-cards/${id}/export?term=Term%201&academicYear=2025%2F2026`;
    const res = await singleExport(createPostRequest(url, {}), { params: Promise.resolve({ studentId: id }) });
    expect(res.status).toBe(403);
  });

  it('single export returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const url = `http://localhost/api/report-cards/${studentBId}/export?term=Term%201&academicYear=2025%2F2026`;
    const res = await singleExport(createPostRequest(url, {}), { params: Promise.resolve({ studentId: studentBId }) });
    expect(res.status).toBe(401);
  });

  it('bulk export returns 404 for other school class', async () => {
    const res = await bulkExport(createPostRequest('http://localhost/api/report-cards/export/bulk', { classId: classBId, term: 'Term 1', academicYear: '2025/2026' }));
    expect(res.status).toBe(404);
  });

  it('bulk export forbids teacher (admin only)', async () => {
    const teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    await insertDocuments('users', [teacherA]);
    vi.mocked(getServerSession).mockResolvedValue(teacherSession(schoolA._id.toString(), teacherA._id.toString()));
    const classA = seedClass(schoolA._id, { name: 'Class A' });
    await insertDocuments('classes', [classA]);
    const res = await bulkExport(createPostRequest('http://localhost/api/report-cards/export/bulk', { classId: classA._id.toString(), term: 'Term 1', academicYear: '2025/2026' }));
    expect(res.status).toBe(403);
  });

  it('bulk export returns 401 without session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await bulkExport(createPostRequest('http://localhost/api/report-cards/export/bulk', { classId: classBId, term: 'Term 1', academicYear: '2025/2026' }));
    expect(res.status).toBe(401);
  });
});