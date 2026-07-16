import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import Class from '@/lib/models/Class';
import School from '@/lib/models/School';
import { apiSuccess, apiBadRequest, apiUnauthorized, apiForbidden, apiNotFound, apiServerError } from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { generateBulkIdCards } from '@/lib/idCard/generateIdCard';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can generate ID cards');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: { classId?: string; studentIds?: string[] } = {};
    try {
      body = await request.json();
    } catch {
      // empty body is fine — means all students
    }

    await connectDB();

    const filter: Record<string, unknown> = { schoolId, status: 'ACTIVE' };
    if (body.classId) filter.classId = body.classId;
    if (body.studentIds?.length) filter._id = { $in: body.studentIds };

    const students = await Student.find(filter).lean();
    if (students.length === 0) return apiNotFound('No students found');

    const school = await School.findOne({ _id: schoolId }).lean();
    if (!school) return apiNotFound('School not found');

    const classIds = Array.from(new Set(students.map((s) => s.classId.toString())));
    const classes = await Class.find({ _id: { $in: classIds }, schoolId }).lean();
    const classMap = new Map(classes.map((c) => [c._id.toString(), c]));

    const cards = students.map((s) => {
      const cls = classMap.get(s.classId.toString());
      return {
        studentNumber: s.studentNumber || s._id.toString().slice(-8).toUpperCase(),
        firstName: s.firstName,
        lastName: s.lastName,
        className: (cls as unknown as Record<string, unknown>)?.name as string || 'N/A',
        level: s.level,
        enrollmentYear: new Date(s.enrollmentDate).getFullYear().toString(),
        photoData: s.photoData,
        schoolName: (school as unknown as Record<string, unknown>)?.name as string,
        schoolAddress: (school as unknown as Record<string, unknown>)?.address as string,
      };
    });

    const pdfBuffer = await generateBulkIdCards(cards);

    return new Response(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="id-cards-${students.length}-students.pdf"`,
      },
    });
  } catch (error) {
    logger.error('students/id-cards/bulk', 'POST /api/students/id-cards/bulk failed', error);
    return apiServerError();
  }
}
