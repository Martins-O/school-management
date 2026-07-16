import { describe, it, expect } from 'vitest';
import { requireRole, requireAdmin } from '../withRole';

const adminSession = {
  user: { id: 'a1', schoolId: 's1', role: 'ADMIN' as const, email: 'a@b.com', firstName: 'Admin', lastName: 'User' },
  expires: '2099-01-01',
};

const teacherSession = {
  user: { id: 't1', schoolId: 's1', role: 'TEACHER' as const, email: 't@b.com', firstName: 'Teacher', lastName: 'User' },
  expires: '2099-01-01',
};

const superAdminSession = {
  user: { id: 'sa1', schoolId: undefined, role: 'SUPER_ADMIN' as const, email: 'sa@b.com', firstName: 'Super', lastName: 'Admin' },
  expires: '2099-01-01',
};

describe('requireRole', () => {
  it('returns Forbidden when session is null', async () => {
    const result = requireRole(null, ['ADMIN']);
    expect(result).not.toBeNull();
    expect(result!.status).toBe(403);
    const body = await result!.json();
    expect(body.error).toBe('Unauthorized');
  });

  it('returns null when role matches', () => {
    expect(requireRole(adminSession, ['ADMIN'])).toBeNull();
  });

  it('returns null when role is in multi-role list', () => {
    expect(requireRole(teacherSession, ['ADMIN', 'TEACHER'])).toBeNull();
  });

  it('returns Forbidden when role is not allowed', async () => {
    const result = requireRole(teacherSession, ['ADMIN']);
    expect(result).not.toBeNull();
    expect(result!.status).toBe(403);
    const body = await result!.json();
    expect(body.error).toBe('Insufficient permissions');
  });
});

describe('requireAdmin', () => {
  it('returns null for admin session', () => {
    expect(requireAdmin(adminSession)).toBeNull();
  });

  it('returns Forbidden for teacher session', async () => {
    const result = requireAdmin(teacherSession);
    expect(result).not.toBeNull();
    expect(result!.status).toBe(403);
  });
});
