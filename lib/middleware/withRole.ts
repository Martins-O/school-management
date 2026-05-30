import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth/authOptions';
import { apiUnauthorized, apiForbidden } from '@/lib/api/response';
import type { UserRole } from '@/types/user';

export async function withRole(
  allowedRoles: UserRole[]
): Promise<NextResponse | null> {
  const session = await getServerSession(authOptions);

  if (!session) {
    return apiUnauthorized('Authentication required');
  }

  if (!allowedRoles.includes(session.user.role)) {
    return apiForbidden('Insufficient permissions');
  }

  return null;
}
