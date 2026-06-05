import { describe, it, expect, vi, beforeEach } from 'vitest';

// Must mock before module imports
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
    json = vi.fn();
  },
  NextResponse: {
    json: vi.fn((body: unknown, init?: ResponseInit) => ({
      status: init?.status ?? 200,
      body,
      json: async () => body,
    })),
  },
}));

vi.mock('next-auth', () => ({
  getServerSession: vi.fn(),
}));

vi.mock('@/lib/db/connect', () => ({
  default: vi.fn(),
}));

vi.mock('@/lib/models/Student', () => ({
  default: {
    find: vi.fn(),
    countDocuments: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock('@/lib/models/User', () => ({
  default: {
    findOne: vi.fn(),
    findById: vi.fn(),
  },
}));

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import Student from '@/lib/models/Student';
import { GET } from '../route';

const adminSession = {
  user: {
    id: 'admin1',
    schoolId: '507f1f77bcf86cd799439011',
    role: 'ADMIN',
    email: 'admin@school.com',
  },
};

describe('GET /api/students', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(null);

    const request = new NextRequest('http://localhost:3000/api/students');
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.success).toBe(false);
  });

  it('returns students list for admin', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(adminSession);

    const mockStudents = [
      { _id: '1', firstName: 'Alice', lastName: 'Smith', toObject: () => ({}) },
      { _id: '2', firstName: 'Bob', lastName: 'Jones', toObject: () => ({}) },
    ];

    const mockQuery = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(mockStudents),
    };

    vi.mocked(Student.find).mockReturnValue(mockQuery as unknown as ReturnType<typeof Student.find>);
    vi.mocked(Student.countDocuments).mockResolvedValue(2);

    const request = new NextRequest('http://localhost:3000/api/students?page=1&limit=20');
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.students).toHaveLength(2);
    expect(body.data.pagination.total).toBe(2);
    expect(Student.find).toHaveBeenCalledWith(
      expect.objectContaining({ schoolId: adminSession.user.schoolId })
    );
  });
});
