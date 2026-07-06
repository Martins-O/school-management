import { apiForbidden } from '@/lib/api/response';
import type { UserRole } from '@/types/user';
import type { Session } from 'next-auth';

export function requireRole(
  session: Session | null,
  allowedRoles: UserRole[]
): ReturnType<typeof apiForbidden> | null {
  if (!session) return apiForbidden('Unauthorized');
  if (!allowedRoles.includes(session.user.role)) return apiForbidden('Insufficient permissions');
  return null;
}

export function requireAdmin(session: Session | null): ReturnType<typeof apiForbidden> | null {
  return requireRole(session, ['ADMIN']);
}
