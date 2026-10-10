import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  mockUserFindOne: vi.fn(),
  mockStudentFindOne: vi.fn(),
  mockAttendanceFind: vi.fn(),
  mockAttendanceCount: vi.fn(),
  mockConnectDB: vi.fn(),
}));

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/db/connect', () => ({ default: mocks.mockConnectDB }));
vi.mock('@/lib/models/User', () => ({ default: { findOne: mocks.mockUserFindOne } }));
vi.mock('@/lib/models/Student', () => ({ default: { findOne: mocks.mockStudentFindOne } }));
vi.mock('@/lib/models/Attendance', () => ({
  default: {
    find: mocks.mockAttendanceFind,
    countDocuments: mocks.mockAttendanceCount,
    aggregate: vi.fn(),
  },
}));
vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}));
vi.mock('@/lib/api/rateLimit', () => ({ rateLimit: vi.fn(() => null) }));

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { GET } from '../route';

const CLASS_A = '507f1f77bcf86cd799439011';
const CLASS_B = '507f1f77bcf86cd799439022';
const STUDENT_A = '507f1f77bcf86cd799439033';
const STUDENT_B = '507f1f77bcf86cd799439044';
const SCHOOL = '507f1f77bcf86cd799439055';

function req(query: string) {
  return new NextRequest(`http://localhost/api/attendance?${query}`, {
    headers: { 'x-school-id': SCHOOL },
  });
}

function chain(value: unknown) {
  return {
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(value),
    countDocuments: vi.fn().mockResolvedValue(0),
    then: (fn: (v: unknown) => unknown) => Promise.resolve(fn(value)),
  };
}

describe('GET /api/attendance — teacher scoping (AUTH-01)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getServerSession).mockResolvedValue({
      user: { id: 'u1', schoolId: SCHOOL, role: 'TEACHER' },
    } as never);

    mocks.mockUserFindOne.mockReturnValue({
      select: () => ({ lean: vi.fn().mockResolvedValue({ assignedClassIds: [CLASS_A] }) }),
    });

    mocks.mockAttendanceFind.mockReturnValue(chain([]));
  });

  it('denies a class the teacher is not assigned to', async () => {
    const res = await GET(req(`classId=${CLASS_B}`));
    expect(res.status).toBe(403);
  });

  it('allows a class the teacher is assigned to', async () => {
    const res = await GET(req(`classId=${CLASS_A}`));
    expect(res.status).toBe(200);
  });

  it('denies a studentId in a class the teacher is not assigned to', async () => {
    // The regression: passing ?studentId= alone previously skipped all class
    // scoping, letting a teacher read any student's full register.
    mocks.mockStudentFindOne.mockReturnValue({
      select: () => ({ lean: vi.fn().mockResolvedValue({ classId: CLASS_B }) }),
    });

    const res = await GET(req(`studentId=${STUDENT_B}`));
    expect(res.status).toBe(403);
    expect(mocks.mockAttendanceFind).not.toHaveBeenCalled();
  });

  it('allows a studentId whose class the teacher is assigned to', async () => {
    mocks.mockStudentFindOne.mockReturnValue({
      select: () => ({ lean: vi.fn().mockResolvedValue({ classId: CLASS_A }) }),
    });

    const res = await GET(req(`studentId=${STUDENT_A}`));
    expect(res.status).toBe(200);
  });

  it('returns 404 for a studentId that does not exist', async () => {
    mocks.mockStudentFindOne.mockReturnValue({
      select: () => ({ lean: vi.fn().mockResolvedValue(null) }),
    });

    const res = await GET(req(`studentId=${STUDENT_A}`));
    expect(res.status).toBe(404);
  });

  it('denies a student with no class when the teacher has no assignments', async () => {
    mocks.mockUserFindOne.mockReturnValue({
      select: () => ({ lean: vi.fn().mockResolvedValue({ assignedClassIds: [] }) }),
    });
    mocks.mockStudentFindOne.mockReturnValue({
      select: () => ({ lean: vi.fn().mockResolvedValue({ classId: CLASS_A }) }),
    });

    const res = await GET(req(`studentId=${STUDENT_A}`));
    expect(res.status).toBe(403);
  });

  it('returns an empty result for a teacher with no classes and no filters', async () => {
    mocks.mockUserFindOne.mockReturnValue({
      select: () => ({ lean: vi.fn().mockResolvedValue({ assignedClassIds: [] }) }),
    });

    const res = await GET(req(''));
    expect(res.status).toBe(200);
    expect(mocks.mockAttendanceFind).not.toHaveBeenCalled();
  });

  it('does not apply teacher scoping to an admin', async () => {
    vi.mocked(getServerSession).mockResolvedValue({
      user: { id: 'a1', schoolId: SCHOOL, role: 'ADMIN' },
    } as never);

    mocks.mockStudentFindOne.mockReturnValue({
      select: () => ({ lean: vi.fn().mockResolvedValue({ classId: CLASS_B }) }),
    });

    const res = await GET(req(`studentId=${STUDENT_B}`));
    expect(res.status).toBe(200);
    // Admins bypass the per-student class ownership check entirely.
    expect(mocks.mockStudentFindOne).not.toHaveBeenCalled();
  });
});