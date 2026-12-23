import { NextRequest } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Attendance from '@/lib/models/Attendance';
import Student from '@/lib/models/Student';
import User from '@/lib/models/User';
import School from '@/lib/models/School';
import Class from '@/lib/models/Class';
import { notify } from '@/lib/notification';
import { queueEmail } from '@/lib/email/sendEmail';
import { buildAttendanceAlertHtml } from '@/lib/email/templates/attendanceAlert';
import {
  apiServerError,
  apiSuccess,
} from '@/lib/api/response';
import { verifyCronRequest } from '@/lib/api/cronAuth';

const LOW_ATTENDANCE_THRESHOLD = 0.75;
const LOOKBACK_DAYS = 7;

async function runAttendanceCheck(request: NextRequest) {
  const denied = verifyCronRequest(request);
  if (denied) return denied;

  try {
    await connectDB();

    const now = new Date();
    const lookback = new Date(now.getTime() - LOOKBACK_DAYS * 24 * 60 * 60 * 1000);

    const schools = await School.find({ isActive: true }).select('_id name').lean();
    let totalAlerts = 0;

    for (const school of schools) {
      const schoolData = school as unknown as Record<string, unknown>;
      const schoolId = schoolData._id?.toString() as string;
      const schoolName = schoolData.name as string;

      const records = await Attendance.find({
        schoolId,
        date: { $gte: lookback, $lte: now },
      }).lean();

      if (records.length === 0) continue;

      const perStudent = new Map<string, { present: number; total: number }>();

      for (const record of records) {
        const r = record as unknown as Record<string, unknown>;
        const studentId = r.studentId?.toString() as string;
        if (!studentId) continue;
        const entry = perStudent.get(studentId) || { present: 0, total: 0 };
        entry.total++;
        if (r.status !== 'ABSENT') entry.present++;
        perStudent.set(studentId, entry);
      }

      const lowAttendanceStudents: Array<{
        studentId: string;
        classId: string;
        rate: number;
        present: number;
        total: number;
      }> = [];

      for (const [studentId, stats] of Array.from(perStudent.entries())) {
        const rate = stats.present / stats.total;
        if (rate >= LOW_ATTENDANCE_THRESHOLD) continue;

        const studentDoc = await Student.findOne({ _id: studentId, schoolId })
          .select('classId firstName lastName guardians')
          .lean();
        if (!studentDoc) continue;

        const s = studentDoc as unknown as Record<string, unknown>;
        lowAttendanceStudents.push({
          studentId,
          classId: s.classId?.toString() as string,
          rate,
          present: stats.present,
          total: stats.total,
        });
      }

      if (lowAttendanceStudents.length === 0) continue;

      const admins = await User.find({ schoolId, role: 'ADMIN', isActive: true })
        .select('_id')
        .lean();

      if (admins.length === 0) continue;

      const adminRecipients = admins.map((a) => ({
        userId: a._id.toString(),
        preferences: { inApp: true, email: false, sms: false } as const,
      }));

      for (const alert of lowAttendanceStudents) {
        const clsDoc = await Class.findOne({ _id: alert.classId, schoolId }).select('name').lean();
        const className = clsDoc
          ? ((clsDoc as unknown as Record<string, unknown>).name as string)
          : 'Unknown';

        const studentDoc = await Student.findOne({ _id: alert.studentId, schoolId })
          .select('firstName lastName guardians')
          .lean();
        if (!studentDoc) continue;

        const s = studentDoc as unknown as Record<string, unknown>;
        const studentName = `${s.firstName} ${s.lastName}`;
        const ratePercent = Math.round(alert.rate * 100);

        await notify({
          schoolId,
          type: 'LOW_ATTENDANCE',
          title: 'Low Attendance Alert',
          message: `${studentName} (${className}) has ${ratePercent}% attendance in the past ${LOOKBACK_DAYS} days.`,
          data: {
            studentId: alert.studentId,
            classId: alert.classId,
            rate: alert.rate,
            period: `${LOOKBACK_DAYS}d`,
          },
          recipients: adminRecipients,
        });

        const guardians = s.guardians as Array<Record<string, unknown>> | undefined;
        const guardian = guardians?.find((g: Record<string, unknown>) => g.email);
        if (guardian && process.env.SMTP_HOST) {
          const systemAddress = process.env.EMAIL_FROM_ADDRESS || 'noreply@schoolmanagement.com';
          await queueEmail({
            schoolId,
            to: [guardian.email as string],
            from: `"${schoolName}" <${systemAddress}>`,
            subject: `Attendance Alert — ${studentName}`,
            html: buildAttendanceAlertHtml({
              schoolName,
              className,
              date: now.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              }),
              presentCount: alert.present,
              totalCount: alert.total,
              rate: ratePercent,
            }),
          });
        }

        totalAlerts++;
      }
    }

    return apiSuccess({ checked: true, schools: schools.length, alerts: totalAlerts });
  } catch (error) {
    logger.error('cron', 'attendance-check failed', error);
    Sentry.captureException(error);
    return apiServerError();
  }
}

/**
 * Vercel Cron invokes scheduled paths with GET and authenticates using
 * `Authorization: Bearer $CRON_SECRET`. This route previously exported only
 * POST and checked a different header, so scheduled runs failed outright.
 */
export async function GET(request: NextRequest) {
  return runAttendanceCheck(request);
}

/** Kept for manual invocation and for schedulers that can only POST. */
export async function POST(request: NextRequest) {
  return runAttendanceCheck(request);
}
