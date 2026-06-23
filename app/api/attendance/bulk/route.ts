import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Attendance, { type AttendanceDocument } from '@/lib/models/Attendance';
import User from '@/lib/models/User';
import { bulkAttendanceSchema } from '@/lib/validation/attendance';
import mongoose from 'mongoose';
import type { AnyBulkWriteOperation } from 'mongoose';
import {
  apiCreated,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';

export async function POST(request: NextRequest) {
  try {
    const rateLimited = rateLimit(request);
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

    const parsed = bulkAttendanceSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return apiBadRequest(firstError.message);
    }

    const { classId, date, records } = parsed.data;

    await connectDB();

    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({ _id: session.user.id, schoolId })
        .select('assignedClassIds')
        .lean();

      const ids = (teacher?.assignedClassIds ?? []).map((id) => id.toString());
      if (!ids.includes(classId)) {
        return apiForbidden('You are not assigned to this class');
      }

      const existingCount = await Attendance.countDocuments({
        schoolId,
        classId,
        date: new Date(date),
      } as Record<string, unknown>);

      if (existingCount > 0) {
        return apiForbidden('Attendance already recorded for this class on this date');
      }
    }

    const dateObj = new Date(date);
    const now = new Date();

    const bulkOps: AnyBulkWriteOperation<AttendanceDocument>[] = records.map((record) => ({
      updateOne: {
        filter: {
          schoolId,
          studentId: record.studentId,
          classId,
          date: dateObj,
        },
        update: {
          $set: {
            schoolId,
            studentId: record.studentId,
            classId,
            date: dateObj,
            status: record.status,
            recordedBy: session.user.id,
            note: record.note ?? '',
            updatedAt: now,
          },
          $setOnInsert: {
            createdAt: now,
          },
        },
        upsert: true,
      },
    }));

    await Attendance.bulkWrite(bulkOps);

    const saved = await Attendance.find({
      schoolId,
      classId,
      date: dateObj,
    } as Record<string, unknown>).lean();

    return apiCreated({ attendance: saved, count: saved.length });
  } catch (error) {
    logger.error('attendance', 'POST /api/attendance/bulk failed', error);
    return apiServerError();
  }
}
