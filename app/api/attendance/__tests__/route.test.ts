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
vi.mock('@/lib/models/Attendance', () => ({ default: { find: vi.fn(), countDocuments: vi.fn() } }));
vi.mock('@/lib/models/User', () => ({ default: { findOne: vi.fn() } }));

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import Attendance from '@/lib/models/Attendance';
import { GET } from '../route';

const adminSession = { user: { id: 'admin1', schoolId: '507f1f77bcf86cd799439011', role: 'ADMIN', email: 'admin@school.com' } };

describe('GET /api/attendance', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(null);
    const res = await GET(new NextRequest('http://localhost:3000/api/attendance'));
    const body = await res.json();
    expect(res.status).toBe(401);
    expect(body.success).toBe(false);
  });

  it('returns attendance records for admin', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(adminSession);
    const mockRecords = [{ _id: '1', studentId: 's1', classId: 'c1', date: new Date(), status: 'PRESENT' }];
    const mockQuery = { sort: vi.fn().mockReturnThis(), skip: vi.fn().mockReturnThis(), limit: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue(mockRecords) };
    vi.mocked(Attendance.find).mockReturnValue(mockQuery as unknown as ReturnType<typeof Attendance.find>);
    vi.mocked(Attendance.countDocuments).mockResolvedValue(1);

    const res = await GET(new NextRequest('http://localhost:3000/api/attendance?dateFrom=2026-06-05&dateTo=2026-06-05&page=1&limit=20'));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.attendance).toHaveLength(1);
    expect(body.data.pagination.total).toBe(1);
  });
});
