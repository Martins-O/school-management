import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { getSchoolId } from '@/lib/api/tenant';
import { apiUnauthorized, apiForbidden } from '@/lib/api/response';
import type { Session } from 'next-auth';

export interface TenantValidationResult {
  session: Session | null;
  schoolId: string | null;
  error: ReturnType<typeof apiUnauthorized | typeof apiForbidden> | null;
}

export async function validateTenant(request: NextRequest): Promise<TenantValidationResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { session: null, schoolId: null, error: apiUnauthorized() };

  const schoolId = getSchoolId(request, session.user.schoolId);
  if (!schoolId) return { session, schoolId: null, error: apiForbidden('Tenant mismatch') };

  return { session, schoolId, error: null };
}
