import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('next/server', () => ({
  NextRequest: class MockNextRequest {
    readonly nextUrl: URL; readonly headers: Headers; readonly url: string;
    constructor(input: string | URL) {
      this.url = typeof input === 'string' ? input : input.href;
      this.nextUrl = new URL(this.url); this.headers = new Headers();
    }
    json = vi.fn().mockResolvedValue({});
  },
  NextResponse: { json: vi.fn((body: unknown, init?: ResponseInit) => ({ status: init?.status ?? 200, body, json: async () => body })) },
}));

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/db/connect', () => ({ default: vi.fn() }));
vi.mock('@/lib/models/Grade', () => ({ default: { find: vi.fn(), countDocuments: vi.fn() } }));
vi.mock('@/lib/models/User', () => ({ default: { findById: vi.fn() } }));

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import Grade from '@/lib/models/Grade';
import { GET } from '../route';

const adminSession = { user: { id: 'admin1', schoolId: '507f1f77bcf86cd799439011', role: 'ADMIN', email: 'admin@school.com' } };

describe('GET /api/academic/grades', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(null);
    const res = await GET(new NextRequest('http://localhost:3000/api/academic/grades'));
    const body = await res.json();
    expect(res.status).toBe(401);
    expect(body.success).toBe(false);
  });

  it('returns grades list for admin with filters', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(adminSession);
    const mockGrades = [{ _id: '1', studentId: 's1', subjectId: 'sub1', score: 85, maxScore: 100, term: 'Term 1', academicYear: '2025/2026' }];
    const mockQuery = {
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(mockGrades),
    };
    vi.mocked(Grade.find).mockReturnValue(mockQuery as unknown as ReturnType<typeof Grade.find>);
    vi.mocked(Grade.countDocuments).mockResolvedValue(1);

    const res = await GET(new NextRequest('http://localhost:3000/api/academic/grades?classId=507f1f77bcf86cd799439011&subjectId=507f1f77bcf86cd799439012&page=1&limit=50'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.grades).toHaveLength(1);
    expect(body.data.pagination.total).toBe(1);
  });
});
