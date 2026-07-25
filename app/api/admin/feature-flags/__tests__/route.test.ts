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

vi.mock('@/lib/models/FeatureFlag', () => ({
  default: {
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock('@/lib/api/rateLimit', () => ({
  rateLimit: vi.fn().mockReturnValue(null),
}));

vi.mock('@/lib/featureFlags', () => ({
  clearFlagCache: vi.fn(),
}));

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import FeatureFlag from '@/lib/models/FeatureFlag';
import { GET, POST } from '../route';

const superAdminSession = {
  user: {
    id: 'superadmin1',
    schoolId: undefined,
    role: 'SUPER_ADMIN',
    email: 'super@admin.com',
  },
};

const adminSession = {
  user: {
    id: 'admin1',
    schoolId: '507f1f77bcf86cd799439011',
    role: 'ADMIN',
    email: 'admin@school.com',
  },
};

describe('GET /api/admin/feature-flags', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(null);

    const request = new NextRequest('http://localhost:3000/api/admin/feature-flags');
    const response = await GET();
    expect(response.status).toBe(401);
  });

  it('returns 403 when not super admin', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(adminSession);

    const response = await GET();
    expect(response.status).toBe(403);
  });

  it('returns all feature flags for super admin', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(superAdminSession);

    const mockFlags = [
      { key: 'enable-report-cards', name: 'Report Cards', enabled: true },
      { key: 'enable-analytics', name: 'Analytics', enabled: false },
    ];

    const mockQuery = {
      sort: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(mockFlags),
    };

    vi.mocked(FeatureFlag.find).mockReturnValue(mockQuery as never);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.flags).toEqual(mockFlags);
  });
});

describe('POST /api/admin/feature-flags', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(null);

    const request = new NextRequest('http://localhost:3000/api/admin/feature-flags');
    request.json = vi.fn().mockResolvedValue({ key: 'test', name: 'Test' });

    const response = await POST(request);
    expect(response.status).toBe(401);
  });

  it('returns 403 when not super admin', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(adminSession);

    const request = new NextRequest('http://localhost:3000/api/admin/feature-flags');
    request.json = vi.fn().mockResolvedValue({ key: 'test', name: 'Test' });

    const response = await POST(request);
    expect(response.status).toBe(403);
  });

  it('creates a new feature flag', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(superAdminSession);

    const mockCreated = {
      _id: 'flag1',
      key: 'enable-beta',
      name: 'Enable Beta',
      description: 'Beta features',
      enabled: false,
      rolloutPercentage: 0,
      allowedSchoolIds: [],
      deniedSchoolIds: [],
    };

    vi.mocked(FeatureFlag.findOne).mockReturnValueOnce({
      lean: vi.fn().mockResolvedValue(null),
    } as never);
    vi.mocked(FeatureFlag.create).mockResolvedValueOnce(mockCreated as never);

    const request = new NextRequest('http://localhost:3000/api/admin/feature-flags');
    request.json = vi.fn().mockResolvedValue({
      key: 'enable-beta',
      name: 'Enable Beta',
      description: 'Beta features',
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.success).toBe(true);
    expect(body.data.flag).toEqual(mockCreated);
  });

  it('returns 409 when flag key already exists', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(superAdminSession);

    vi.mocked(FeatureFlag.findOne).mockReturnValueOnce({
      lean: vi.fn().mockResolvedValue({ key: 'existing' }),
    } as never);

    const request = new NextRequest('http://localhost:3000/api/admin/feature-flags');
    request.json = vi.fn().mockResolvedValue({
      key: 'existing',
      name: 'Existing Flag',
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it('returns 400 for invalid key format', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(superAdminSession);

    const request = new NextRequest('http://localhost:3000/api/admin/feature-flags');
    request.json = vi.fn().mockResolvedValue({
      key: 'INVALID KEY!',
      name: 'Bad Key',
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });
});
