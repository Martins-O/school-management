import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { apiForbidden, apiUnauthorized } from '@/lib/api/response';
import { IMPORT_TEMPLATE_CSV } from '@/lib/import/studentImport';

/** Download a ready-to-edit CSV example for student import. */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return apiUnauthorized('Authentication required');
  if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can import students');

  return new NextResponse(IMPORT_TEMPLATE_CSV, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="student-import-template.csv"',
      'Cache-Control': 'no-store',
    },
  });
}
