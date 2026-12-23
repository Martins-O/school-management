import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Attendance from '@/lib/models/Attendance';
import User from '@/lib/models/User';
import Student from '@/lib/models/Student';
import { attendanceQuerySchema } from '@/lib/validation/attendance';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { attendanceFilter } from '@/lib/api/filters';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { searchParams } = request.nextUrl;
    const parsed = attendanceQuerySchema.safeParse({
      classId: searchParams.get('classId') || undefined,
      studentId: searchParams.get('studentId') || undefined,
      dateFrom: searchParams.get('dateFrom') || undefined,
      dateTo: searchParams.get('dateTo') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
      report: searchParams.get('report') || undefined,
    });

    if (!parsed.success) {
      return apiBadRequest('Invalid query parameters');
    }

    const { classId, studentId, dateFrom, dateTo, page, limit, report } = parsed.data;

    await connectDB();

    let teacherAssignedClassIds: string[] | undefined;

    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({ _id: session.user.id, schoolId })
        .select('assignedClassIds')
        .lean();

      const ids = (teacher?.assignedClassIds ?? []).map((id) => id.toString());

      if (classId) {
        if (!ids.includes(classId)) {
          return apiForbidden('You do not have access to this class');
        }
      } else if (studentId) {
        // Previously this branch fell through with no class restriction, so a
        // teacher could read the full attendance register of ANY student in the
        // school by passing ?studentId= alone. Resolve the student's class and
        // check it against the teacher's assignments.
        const target = await Student.findOne({ _id: studentId, schoolId })
          .select('classId')
          .lean();

        if (!target) {
          return apiNotFound('Student not found');
        }

        const targetClassId = String(target.classId ?? '');
        if (!targetClassId || !ids.includes(targetClassId)) {
          return apiForbidden('You do not have access to this student');
        }
      } else {
        if (ids.length === 0) {
          return apiSuccess({ attendance: [], pagination: null });
        }
        teacherAssignedClassIds = ids;
      }
    }

    const filter = attendanceFilter(schoolId, {
      classId,
      studentId,
      dateFrom,
      dateTo,
      teacherAssignedClassIds,
    });

    if (report) {
      if (session.user.role !== 'ADMIN') {
        return apiForbidden('Only admins can view attendance reports');
      }

      if (!classId || !dateFrom || !dateTo) {
        return apiBadRequest('classId, dateFrom, and dateTo are required for report');
      }

      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);

      const reportData = await Attendance.aggregate([
        { $match: { schoolId: new mongoose.Types.ObjectId(schoolId), classId: new mongoose.Types.ObjectId(classId), date: { $gte: new Date(dateFrom), $lte: endDate } } },
        {
          $group: {
            _id: '$studentId',
            present: { $sum: { $cond: [{ $eq: ['$status', 'PRESENT'] }, 1, 0] } },
            absent: { $sum: { $cond: [{ $eq: ['$status', 'ABSENT'] }, 1, 0] } },
            late: { $sum: { $cond: [{ $eq: ['$status', 'LATE'] }, 1, 0] } },
            excused: { $sum: { $cond: [{ $eq: ['$status', 'EXCUSED'] }, 1, 0] } },
            total: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 as const } },
      ]);

      return apiSuccess({ report: reportData });
    }

    const skip = (page - 1) * limit;

    const [attendance, total] = await Promise.all([
      Attendance.find(filter)
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Attendance.countDocuments(filter),
    ]);

    return apiSuccess({
      attendance,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logger.error('attendance', 'GET /api/attendance failed', error);
    return apiServerError();
  }
}
