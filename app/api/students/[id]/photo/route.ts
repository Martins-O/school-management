import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import { apiSuccess, apiBadRequest, apiUnauthorized, apiForbidden, apiNotFound, apiServerError } from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can update student photos');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const id = request.nextUrl.pathname.split('/').at(-2);
    if (!id) return apiBadRequest('Student ID is required');

    const formData = await request.formData();
    const file = formData.get('photo') as File | null;

    if (!file) return apiBadRequest('No photo file provided');
    if (file.size > MAX_FILE_SIZE) return apiBadRequest('File size must be less than 5MB');
    if (!ALLOWED_TYPES.includes(file.type)) return apiBadRequest('File must be JPEG, PNG, or WebP');

    await connectDB();

    const student = await Student.findOne({ _id: id, schoolId });
    if (!student) return apiNotFound('Student not found');

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString('base64');
    const photoData = `data:${file.type};base64,${base64}`;

    student.photoData = photoData;
    await student.save();

    return apiSuccess({ photoData });
  } catch (error) {
    logger.error('students/photo', 'PUT /api/students/[id]/photo failed', error);
    return apiServerError();
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can remove student photos');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const id = request.nextUrl.pathname.split('/').at(-2);
    if (!id) return apiBadRequest('Student ID is required');

    await connectDB();

    const student = await Student.findOne({ _id: id, schoolId });
    if (!student) return apiNotFound('Student not found');

    student.photoData = undefined;
    await student.save();

    return apiSuccess({ success: true });
  } catch (error) {
    logger.error('students/photo', 'DELETE /api/students/[id]/photo failed', error);
    return apiServerError();
  }
}
