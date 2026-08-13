import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import User from '@/lib/models/User';
import { apiUnauthorized, apiForbidden, apiServerError } from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { staffFilter } from '@/lib/api/filters';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can export staff');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    await connectDB();

    const filter = staffFilter(schoolId, {});

    const users = await User.find(filter)
      .select('firstName lastName email role isActive assignedClassIds assignedSubjectIds createdAt')
      .sort({ lastName: 1, firstName: 1 })
      .lean();

    const header = 'First Name,Last Name,Email,Role,Active,Assigned Classes,Assigned Subjects,Created At';
    const rows = users.map((u) => {
      return [
        escapeCsv(u.firstName),
        escapeCsv(u.lastName),
        escapeCsv(u.email),
        u.role,
        u.isActive ? 'Yes' : 'No',
        (u.assignedClassIds || []).length,
        (u.assignedSubjectIds || []).length,
        u.createdAt ? new Date(u.createdAt).toISOString().split('T')[0] : '',
      ].join(',');
    });

    const csv = `\uFEFF${header}\n${rows.join('\n')}`;

    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="staff-${schoolId.slice(-6)}-${new Date().toISOString().split('T')[0]}.csv"`,
      },
    });
  } catch (error) {
    logger.error('staff/export', 'GET /api/staff/export failed', error);
    return apiServerError();
  }
}

function escapeCsv(value: string): string {
  if (!value) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
