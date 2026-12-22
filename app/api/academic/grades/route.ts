import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Grade from '@/lib/models/Grade';
import Subject from '@/lib/models/Subject';
import Student from '@/lib/models/Student';
import User from '@/lib/models/User';
import { bulkGradeSchema, gradeQuerySchema } from '@/lib/validation/grade';
import {
  apiSuccess,
  apiCreated,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { gradeFilter } from '@/lib/api/filters';
import { rateLimit } from '@/lib/api/rateLimit';
import { notify } from '@/lib/notification';
import mongoose, { type AnyBulkWriteOperation } from 'mongoose';
import type { GradeDocument } from '@/lib/models/Grade';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { searchParams } = request.nextUrl;
    const parsed = gradeQuerySchema.safeParse({
      studentId: searchParams.get('studentId') || undefined,
      classId: searchParams.get('classId') || undefined,
      subjectId: searchParams.get('subjectId') || undefined,
      term: searchParams.get('term') || undefined,
      academicYear: searchParams.get('academicYear') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    });

    if (!parsed.success) return apiBadRequest('Invalid query parameters');

    const { studentId, classId, subjectId, term, academicYear, page, limit } =
      parsed.data;

    await connectDB();

    let teacherAssignedSubjectIds: mongoose.Types.ObjectId[] | undefined;
    let teacherAssignedClassIds: mongoose.Types.ObjectId[] | undefined;

    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({ _id: session.user.id, schoolId })
        .select('assignedSubjectIds assignedClassIds')
        .lean() as { assignedSubjectIds: mongoose.Types.ObjectId[]; assignedClassIds: mongoose.Types.ObjectId[] } | null;

      if (!teacher) return apiForbidden();

      teacherAssignedSubjectIds = teacher.assignedSubjectIds ?? [];
      teacherAssignedClassIds = teacher.assignedClassIds ?? [];

      if (subjectId) {
        const hasAccess = teacherAssignedSubjectIds.some(
          (s) => s.toString() === subjectId
        );
        if (!hasAccess) return apiForbidden('You can only view grades for your assigned subjects');
      }

      // A subject assignment alone must not grant read access to every class.
      if (classId) {
        const hasClassAccess = teacherAssignedClassIds.some((c) => c.toString() === classId);
        if (!hasClassAccess) {
          return apiForbidden('You can only view grades for your assigned classes');
        }
      }

      if (!classId && teacherAssignedClassIds.length === 0) {
        // Teacher with no classes has nothing to see.
        return apiSuccess({ grades: [], pagination: { page, limit, total: 0, totalPages: 0 } });
      }
    }

    const baseFilter = gradeFilter(schoolId, {
      studentId,
      classId,
      subjectId,
      term,
      academicYear,
      teacherAssignedSubjectIds,
      teacherAssignedClassIds,
    });

    const skip = (page - 1) * limit;

    const [grades, total] = await Promise.all([
      Grade.find(baseFilter)
        .populate('studentId', 'firstName lastName')
        .populate('subjectId', 'name code')
        .populate('gradedBy', 'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Grade.countDocuments(baseFilter),
    ]);

    return apiSuccess({
      grades,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    logger.error('academic/grades', 'GET /api/academic/grades failed', error);
    return apiServerError();
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN' && session.user.role !== 'TEACHER')
      return apiForbidden();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = bulkGradeSchema.safeParse(body);
    if (!parsed.success) return apiBadRequest(parsed.error.issues[0].message);

    const { subjectId, classId, term, academicYear, records } = parsed.data;

    await connectDB();

    const subject = await Subject.findOne({ _id: subjectId, schoolId, isActive: true })
      .select('_id')
      .lean();
    if (!subject) return apiBadRequest('Subject not found or inactive');

    if (session.user.role === 'TEACHER') {
      // Check subject AND class. Previously only the subject was verified, so a
      // teacher could post a grade sheet for a class they were never assigned.
      const teacher = await User.findOne({
        _id: session.user.id,
        schoolId,
        assignedSubjectIds: subjectId,
        assignedClassIds: classId,
      })
        .select('_id')
        .lean();

      if (!teacher) {
        return apiForbidden('You are not assigned to teach this subject in this class');
      }
    }

    const studentIds = records.map((r) => r.studentId);
    const enrolledStudents = await Student.find({
      _id: { $in: studentIds },
      schoolId,
      classId,
      status: 'ACTIVE',
    })
      .select('_id')
      .lean();
    const enrolledIds = new Set(enrolledStudents.map((s) => s._id.toString()));

    const userId = session.user.id;
    const operations = records
      .filter((r) => enrolledIds.has(r.studentId))
      .map((r) => ({
        updateOne: {
          filter: {
            schoolId: new mongoose.Types.ObjectId(schoolId),
            studentId: new mongoose.Types.ObjectId(r.studentId),
            subjectId: new mongoose.Types.ObjectId(subjectId),
            term,
            academicYear,
          },
          update: {
              $set: {
                schoolId: new mongoose.Types.ObjectId(schoolId),
                studentId: new mongoose.Types.ObjectId(r.studentId),
                subjectId: new mongoose.Types.ObjectId(subjectId),
                classId: new mongoose.Types.ObjectId(classId),
                term,
                academicYear,
                score: r.score,
                maxScore: r.maxScore,
                remarks: r.remarks ?? '',
                gradedBy: new mongoose.Types.ObjectId(userId),
              },
          },
          upsert: true,
        },
      })) as unknown as AnyBulkWriteOperation<GradeDocument>[];

    if (operations.length === 0) return apiBadRequest('No valid student records provided');

    await Grade.bulkWrite(operations);

    const createdGrades = await Grade.find({
      schoolId,
      subjectId,
      classId,
      term,
      academicYear,
    })
      .populate('studentId', 'firstName lastName')
      .populate('subjectId', 'name code')
      .lean();

    try {
      const subjectName = (subject as unknown as Record<string, unknown>).name as string;
      await notify({
        schoolId,
        type: 'GRADE_ENTERED',
        title: 'Grades Entered',
        message: `Grades for ${subjectName} (${classId}, ${term}) have been saved.`,
        data: { subjectId, classId, term, academicYear, count: operations.length },
        recipients: [
          { userId: session.user.id, preferences: { inApp: true, email: false, sms: false } },
        ],
      });
    } catch (e) {
      logger.warn('academic/grades', 'Failed to send grade notification', e);
    }

    return apiCreated({ grades: createdGrades });
  } catch (error) {
    logger.error('academic/grades', 'POST /api/academic/grades failed', error);
    return apiServerError();
  }
}
