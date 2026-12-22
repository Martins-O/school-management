import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import TermRemark from '@/lib/models/TermRemark';
import Class from '@/lib/models/Class';
import User from '@/lib/models/User';
import { bulkTermRemarkSchema } from '@/lib/validation/termRemark';
import { apiSuccess, apiBadRequest, apiUnauthorized, apiForbidden, apiServerError } from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';
import mongoose from 'mongoose';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { searchParams } = request.nextUrl;
    const classId = searchParams.get('classId');
    const term = searchParams.get('term');
    const academicYear = searchParams.get('academicYear');

    if (!classId || !term || !academicYear) {
      return apiBadRequest('classId, term, and academicYear are required');
    }

    await connectDB();

    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({
        _id: session.user.id,
        schoolId,
        assignedClassIds: classId,
      })
        .select('_id')
        .lean();
      if (!teacher) return apiForbidden('You are not assigned to this class');
    }

    const remarks = await TermRemark.find({
      schoolId,
      classId,
      term,
      academicYear,
    })
      .populate('studentId', 'firstName lastName')
      .sort({ createdAt: 1 })
      .lean();

    return apiSuccess({ remarks });
  } catch (error) {
    logger.error('term-remarks', 'GET /api/term-remarks failed', error);
    return apiServerError();
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;

    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = bulkTermRemarkSchema.safeParse(body);
    if (!parsed.success) return apiBadRequest(parsed.error.issues[0].message);

    const { classId, term, academicYear, remarks } = parsed.data;

    await connectDB();

    const classDoc = await Class.findOne({ _id: classId, schoolId })
      .select('_id')
      .lean();
    if (!classDoc) return apiBadRequest('Class not found');

    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({
        _id: session.user.id,
        schoolId,
        assignedClassIds: classId,
      })
        .select('_id')
        .lean();
      if (!teacher) return apiForbidden('You are not assigned to this class');
    }

    const operations = remarks.map((r) => ({
      updateOne: {
        filter: {
          schoolId: new mongoose.Types.ObjectId(schoolId),
          studentId: new mongoose.Types.ObjectId(r.studentId),
          term,
          academicYear,
        },
        update: {
          $set: {
            schoolId,
            studentId: r.studentId,
            classId,
            term,
            academicYear,
            remarks: r.remarks ?? '',
            createdBy: session.user.id,
          },
        },
        upsert: true,
      },
    }));

    await TermRemark.bulkWrite(operations as never[]);

    return apiSuccess({
      saved: remarks.length,
      term,
      academicYear,
      classId,
    });
  } catch (error) {
    logger.error('term-remarks', 'POST /api/term-remarks failed', error);
    return apiServerError();
  }
}
