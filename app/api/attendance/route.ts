import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Attendance from '@/lib/models/Attendance';
import User from '@/lib/models/User';
import { attendanceQuerySchema } from '@/lib/validation/attendance';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = session.user.schoolId;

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

    const filter: Record<string, unknown> = { schoolId };

    if (session.user.role === 'TEACHER') {
      if (classId) {
        const teacher = await User.findOne({ _id: session.user.id, schoolId })
          .select('assignedClassIds')
          .lean();

        const ids = (teacher?.assignedClassIds ?? []).map((id) => id.toString());
        if (!ids.includes(classId)) {
          return apiForbidden('You do not have access to this class');
        }
      } else if (!studentId) {
        const teacher = await User.findOne({ _id: session.user.id, schoolId })
          .select('assignedClassIds')
          .lean();

        const ids = (teacher?.assignedClassIds ?? []).map((id) => id.toString());
        if (ids.length > 0) {
          filter.classId = { $in: ids };
        } else {
          return apiSuccess({ attendance: [], pagination: null });
        }
      }
    }

    if (classId) {
      filter.classId = classId;
    }

    if (studentId) {
      filter.studentId = studentId;
    }

    if (dateFrom || dateTo) {
      const dateFilter: Record<string, unknown> = {};
      if (dateFrom) dateFilter.$gte = new Date(dateFrom);
      if (dateTo) {
        const endDate = new Date(dateTo);
        endDate.setHours(23, 59, 59, 999);
        dateFilter.$lte = endDate;
      }
      filter.date = dateFilter;
    }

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
        { $match: { schoolId, classId, date: { $gte: new Date(dateFrom), $lte: endDate } } },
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
