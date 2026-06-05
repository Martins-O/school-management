import { NextRequest } from 'next/server';

export function getSchoolId(request: NextRequest, sessionSchoolId?: string): string | null {
  const headerSchoolId = request.headers.get('x-school-id');
  if (headerSchoolId && sessionSchoolId && headerSchoolId !== sessionSchoolId) return null;
  return headerSchoolId ?? sessionSchoolId ?? null;
}
