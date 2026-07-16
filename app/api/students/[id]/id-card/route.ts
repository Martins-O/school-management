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
import { generateSingleIdCard } from '@/lib/idCard/generateIdCard';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const id = request.nextUrl.pathname.split('/').at(-2);
    if (!id) return apiBadRequest('Student ID is required');

    await connectDB();

    const student = await Student.findOne({ _id: id, schoolId }).lean();
    if (!student) return apiNotFound('Student not found');

    const school = await School.findOne({ _id: schoolId }).lean();
    if (!school) return apiNotFound('School not found');

    const cls = await Class.findOne({ _id: student.classId, schoolId }).lean();

    const cardData = {
      studentNumber: student.studentNumber || student._id.toString().slice(-8).toUpperCase(),
      firstName: student.firstName,
      lastName: student.lastName,
      className: (cls as unknown as Record<string, unknown>)?.name as string || 'N/A',
      level: student.level,
      enrollmentYear: new Date(student.enrollmentDate).getFullYear().toString(),
      photoData: student.photoData,
      schoolName: (school as unknown as Record<string, unknown>)?.name as string,
      schoolAddress: (school as unknown as Record<string, unknown>)?.address as string,
    };

    const pdfBuffer = await generateSingleIdCard(cardData);

    return new Response(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="id-card-${student.studentNumber || id}.pdf"`,
      },
    });
  } catch (error) {
    logger.error('students/id-card', 'GET /api/students/[id]/id-card failed', error);
    return apiServerError();
  }
}
