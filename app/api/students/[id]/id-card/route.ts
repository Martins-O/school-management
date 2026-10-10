import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import Class from '@/lib/models/Class';
import School from '@/lib/models/School';
import User from '@/lib/models/User';
import { apiBadRequest, apiUnauthorized, apiForbidden, apiNotFound, apiServerError } from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { generateSingleIdCard } from '@/lib/idCard/generateIdCard';
import { idParamSchema } from '@/lib/api/validation';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    // Read the id from the route params rather than splitting the pathname,
    // which breaks under rewrites and trailing slashes. An unvalidated id would
    // otherwise reach Mongoose and surface as a 500 instead of a 400.
    const { id } = await params;
    const parsedId = idParamSchema.safeParse({ id });
    if (!parsedId.success) return apiBadRequest('Invalid student id');

    await connectDB();

    const student = await Student.findOne({ _id: id, schoolId }).lean();
    if (!student) return apiNotFound('Student not found');

    // This route previously had no role check, so any teacher could render an ID
    // card — including the student's photograph — for any student in the school,
    // bypassing the class check that guards /api/students/[id]. Enforce the same
    // rule here.
    if (session.user.role === 'TEACHER') {
      const classId = student.classId ? String(student.classId) : '';

      const teacher = classId
        ? await User.findOne({
            _id: session.user.id,
            schoolId,
            assignedClassIds: classId,
          })
            .select('_id')
            .lean()
        : null;

      if (!teacher) {
        return apiForbidden('You do not have access to this student');
      }
    }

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