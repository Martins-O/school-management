import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/api/tenant', () => ({ getSchoolId: vi.fn() }));

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { getSchoolId } from '@/lib/api/tenant';
import { validateTenant } from '../withTenant';

const mockGetServerSession = vi.mocked(getServerSession);
const mockGetSchoolId = vi.mocked(getSchoolId);

const adminSession = {
  user: { id: 'admin1', schoolId: 'school1', role: 'ADMIN', email: 'admin@school.com' },
  expires: '2099-01-01',
};

describe('validateTenant', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when no session', async () => {
    mockGetServerSession.mockResolvedValueOnce(null);

    const result = await validateTenant(new NextRequest('http://school.localhost:3000/api/test'));

    expect(result.session).toBeNull();
    expect(result.schoolId).toBeNull();
    expect(result.error).not.toBeNull();
    const errRes = result.error!;
    expect(errRes.status).toBe(401);
  });

  it('returns 403 when tenant mismatch', async () => {
    mockGetServerSession.mockResolvedValueOnce(adminSession);
    mockGetSchoolId.mockReturnValueOnce(null);

    const result = await validateTenant(new NextRequest('http://school.localhost:3000/api/test'));

    expect(result.session).toEqual(adminSession);
    expect(result.schoolId).toBeNull();
    expect(result.error).not.toBeNull();
    const errRes = result.error!;
    expect(errRes.status).toBe(403);
    const body = await errRes.json();
    expect(body.error).toBe('Tenant mismatch');
  });

  it('returns session and schoolId on success', async () => {
    mockGetServerSession.mockResolvedValueOnce(adminSession);
    mockGetSchoolId.mockReturnValueOnce('school1');

    const result = await validateTenant(new NextRequest('http://school.localhost:3000/api/test'));

    expect(result.session).toEqual(adminSession);
    expect(result.schoolId).toBe('school1');
    expect(result.error).toBeNull();
  });
});
