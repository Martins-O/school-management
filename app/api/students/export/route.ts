import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import User from '@/lib/models/User';
import { studentQuerySchema } from '@/lib/validation/student';
import { apiBadRequest, apiUnauthorized, apiForbidden, apiServerError } from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { studentFilter } from '@/lib/api/filters';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { searchParams } = request.nextUrl;
    const parsed = studentQuerySchema.safeParse({
      search: searchParams.get('search') || undefined,
      classId: searchParams.get('classId') || undefined,
      level: searchParams.get('level') || undefined,
      status: searchParams.get('status') || undefined,
    });

    if (!parsed.success) return apiBadRequest('Invalid query parameters');

    const { search, classId, level, status } = parsed.data;

    await connectDB();

    let teacherAssignedClassIds: string[] | undefined;
    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({ _id: session.user.id, schoolId })
        .select('assignedClassIds')
        .lean();
      if (teacher?.assignedClassIds?.length) {
        teacherAssignedClassIds = teacher.assignedClassIds.map((id: { toString(): string }) => id.toString());
      }
    }

    const filter = studentFilter(schoolId, { classId, level, status, search, teacherAssignedClassIds });

    const students = await Student.find(filter).sort({ lastName: 1, firstName: 1 }).lean();

    const header = 'First Name,Last Name,Date of Birth,Gender,Level,Class ID,Status,Enrollment Date,Guardian Name,Guardian Relationship,Guardian Phone,Guardian Email';
    const rows = students.map((s) => {
      const row = [
        escapeCsv(s.firstName),
        escapeCsv(s.lastName),
        s.dateOfBirth ? new Date(s.dateOfBirth).toISOString().split('T')[0] : '',
        s.gender,
        s.level,
        s.classId?.toString() ?? '',
        s.status,
        s.enrollmentDate ? new Date(s.enrollmentDate).toISOString().split('T')[0] : '',
      ];
      const guardian = s.guardians?.[0];
      row.push(guardian ? escapeCsv(guardian.name) : '');
      row.push(guardian ? guardian.relationship : '');
      row.push(guardian ? guardian.phone : '');
      row.push(guardian ? guardian.email : '');
      return row.join(',');
    });

    const csv = `\uFEFF${header}\n${rows.join('\n')}`;

    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="students-${schoolId.slice(-6)}-${new Date().toISOString().split('T')[0]}.csv"`,
      },
    });
  } catch (error) {
    logger.error('students/export', 'GET /api/students/export failed', error);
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
