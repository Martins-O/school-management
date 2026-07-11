import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  mockStudentFind: vi.fn(),
  mockUserFindOne: vi.fn(),
}));

vi.mock('next/server', () => ({
  NextRequest: class MockNextRequest {
    nextUrl: URL;
    headers: Headers;
    constructor(url: string) {
      this.nextUrl = new URL(url);
      this.headers = new Headers();
    }
    json() { return {}; }
  },
  NextResponse: {
    json: (data: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: () => Promise.resolve(data),
    }),
  },
}));

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/auth/authOptions', () => ({ authOptions: {} }));
vi.mock('@/lib/db/connect', () => ({ default: vi.fn() }));
vi.mock('@/lib/api/tenant', () => ({ getSchoolId: vi.fn() }));
vi.mock('@/lib/models/Student', () => ({ default: { find: mocks.mockStudentFind } }));
vi.mock('@/lib/models/User', () => ({ default: { findOne: mocks.mockUserFindOne } }));
vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { getSchoolId } from '@/lib/api/tenant';
import { GET } from '../route';

const mockGetServerSession = vi.mocked(getServerSession);
const mockGetSchoolId = vi.mocked(getSchoolId);

const adminSession = {
  user: { id: 'a1', schoolId: 'schoold1', role: 'ADMIN' as const, email: 'a@b.com' },
  expires: '2099-01-01',
};

function chainSortLean(value: unknown[]) {
  return { sort: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue(value) };
}

function chainSelectLean(value: unknown) {
  return { select: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue(value) };
}

const mockStudent = {
  _id: 'st1',
  firstName: 'John',
  lastName: 'Doe',
  dateOfBirth: new Date('2010-05-15'),
  gender: 'MALE',
  level: 'PRIMARY',
  classId: { toString: () => 'class1' },
  status: 'ACTIVE',
  enrollmentDate: new Date('2025-09-01'),
  guardians: [{ name: 'Jane Doe', relationship: 'Mother', phone: '+2348012345678', email: 'jane@email.com' }],
};

function makeRequest(url: string) {
  return new NextRequest(url);
}

describe('GET /api/students/export', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockResolvedValue(adminSession);
    mockGetSchoolId.mockReturnValue('schoold1');
  });

  it('returns 401 when unauthenticated', async () => {
    mockGetServerSession.mockResolvedValueOnce(null);

    const res = await GET(makeRequest('http://localhost/api/students/export'));
    expect(res.status).toBe(401);
  });

  it('returns 403 on tenant mismatch', async () => {
    mockGetSchoolId.mockReturnValueOnce(null);

    const res = await GET(makeRequest('http://localhost/api/students/export'));
    expect(res.status).toBe(403);
  });

  it('returns 400 for invalid query params', async () => {
    const res = await GET(makeRequest('http://localhost/api/students/export?level=INVALID'));
    expect(res.status).toBe(400);
  });

  it('scopes to teacher assigned class IDs for TEACHER role', async () => {
    mockGetServerSession.mockResolvedValueOnce({
      user: { id: 't1', schoolId: 'schoold1', role: 'TEACHER', email: 't@b.com' },
      expires: '2099-01-01',
    });
    mocks.mockUserFindOne.mockReturnValue(
      chainSelectLean({ assignedClassIds: [{ toString: () => 'c1' }, { toString: () => 'c2' }] })
    );
    mocks.mockStudentFind.mockReturnValue(chainSortLean([]));

    await GET(makeRequest('http://localhost/api/students/export'));

    expect(mocks.mockStudentFind).toHaveBeenCalledWith(
      expect.objectContaining({ classId: { $in: ['c1', 'c2'] } })
    );
  });

  it('returns CSV with BOM and correct headers', async () => {
    mocks.mockStudentFind.mockReturnValue(chainSortLean([mockStudent]));

    const res = await GET(makeRequest('http://localhost/api/students/export'));
    expect(res.status).toBe(200);
    const buf = await res.arrayBuffer();
    const bytes = new Uint8Array(buf);
    expect(bytes[0]).toBe(0xEF);
    expect(bytes[1]).toBe(0xBB);
    expect(bytes[2]).toBe(0xBF);
    const text = new TextDecoder('utf-8').decode(buf);
    expect(text).toContain('First Name,Last Name');
    expect(text).toContain('John,Doe');
    expect(text).toContain('First Name,Last Name');
    expect(text).toContain('John,Doe');
  });

  it('escapes CSV fields with commas', async () => {
    mocks.mockStudentFind.mockReturnValue(
      chainSortLean([{ ...mockStudent, lastName: 'Doe, Jr.' }])
    );

    const res = await GET(makeRequest('http://localhost/api/students/export'));
    const text = await res.text();
    expect(text).toContain('"Doe, Jr."');
  });

  it('includes guardian columns when guardians present', async () => {
    mocks.mockStudentFind.mockReturnValue(chainSortLean([mockStudent]));

    const res = await GET(makeRequest('http://localhost/api/students/export'));
    const text = await res.text();
    expect(text).toContain('Jane Doe');
    expect(text).toContain('Mother');
    expect(text).toContain('+2348012345678');
  });

  it('downloads as attachment with correct filename', async () => {
    mocks.mockStudentFind.mockReturnValue(chainSortLean([]));

    const res = await GET(makeRequest('http://localhost/api/students/export'));
    const disposition = res.headers.get('Content-Disposition') || '';
    expect(disposition).toContain('attachment');
    expect(disposition).toContain('students-');
    expect(disposition).toContain('.csv');
  });
});
