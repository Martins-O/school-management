import { NextRequest } from 'next/server';

export function getSchoolId(request: NextRequest, sessionSchoolId?: string): string {
  const headerSchoolId = request.headers.get('x-school-id');
  return headerSchoolId ?? sessionSchoolId ?? '';
}

export function validateTenant(request: NextRequest, sessionSchoolId?: string): string | null {
  const headerSchoolId = request.headers.get('x-school-id');
  if (!headerSchoolId) return sessionSchoolId ?? null;
  if (sessionSchoolId && headerSchoolId !== sessionSchoolId) return null;
  return headerSchoolId;
}
