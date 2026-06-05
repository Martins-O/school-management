import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('next/server', () => ({
  NextRequest: class MockNextRequest {
    readonly nextUrl: URL;
    readonly headers: Headers;
    readonly url: string;
    constructor(input: string | URL) {
      this.url = typeof input === 'string' ? input : input.href;
      this.nextUrl = new URL(this.url);
      this.headers = new Headers();
    }
    json = vi.fn().mockResolvedValue({});
  },
  NextResponse: {
    json: vi.fn((body: unknown, init?: ResponseInit) => ({
      status: init?.status ?? 200,
      body,
      json: async () => body,
    })),
  },
}));

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/db/connect', () => ({ default: vi.fn() }));
vi.mock('@/lib/models/User', () => ({
  default: {
    find: vi.fn(),
    countDocuments: vi.fn(),
    create: vi.fn(),
    findOne: vi.fn(),
  },
}));
vi.mock('bcryptjs', () => ({ hash: vi.fn().mockResolvedValue('hashed') }));

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import User from '@/lib/models/User';
import { GET } from '../route';

const adminSession = {
  user: { id: 'admin1', schoolId: '507f1f77bcf86cd799439011', role: 'ADMIN', email: 'admin@school.com' },
};

describe('GET /api/staff', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(null);
    const request = new NextRequest('http://localhost:3000/api/staff');
    const response = await GET(request);
    const body = await response.json();
    expect(response.status).toBe(401);
    expect(body.success).toBe(false);
  });

  it('returns staff list for admin', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(adminSession);

    const mockStaff = [
      { _id: '1', firstName: 'Alice', lastName: 'Smith', email: 'alice@school.com', role: 'TEACHER', isActive: true },
    ];

    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(mockStaff),
    };

    vi.mocked(User.find).mockReturnValue(mockQuery as unknown as ReturnType<typeof User.find>);
    vi.mocked(User.countDocuments).mockResolvedValue(1);

    const request = new NextRequest('http://localhost:3000/api/staff?page=1&limit=20');
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.staff).toHaveLength(1);
    expect(User.find).toHaveBeenCalledWith(
      expect.objectContaining({ schoolId: adminSession.user.schoolId })
    );
  });
});
