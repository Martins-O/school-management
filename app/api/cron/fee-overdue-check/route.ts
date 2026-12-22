import { NextRequest } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import mongoose from 'mongoose';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Fee from '@/lib/models/Fee';
import Student from '@/lib/models/Student';
import User from '@/lib/models/User';
import School from '@/lib/models/School';
import { notify } from '@/lib/notification';
import { queueEmail } from '@/lib/email/sendEmail';
import { buildFeeReminderHtml } from '@/lib/email/templates/feeReminder';
import {
  apiServerError,
  apiSuccess,
} from '@/lib/api/response';
import { verifyCronRequest } from '@/lib/api/cronAuth';

const OVERDUE_WINDOW_HOURS = 48;

async function runFeeOverdueCheck(request: NextRequest) {
  const denied = verifyCronRequest(request);
  if (denied) return denied;

  try {
    await connectDB();

    const now = new Date();
    const windowStart = new Date(now.getTime() - OVERDUE_WINDOW_HOURS * 60 * 60 * 1000);

    // tenant-scope-ignore: cron scans all tenants, then scopes each lookup below
    const overdueFees = await Fee.find({
      status: { $in: ['UNPAID', 'PARTIAL'] },
      dueDate: { $lt: now, $gte: windowStart },
    }).lean();

    if (overdueFees.length === 0) {
      return apiSuccess({ checked: true, overdue: 0 });
    }

    const feesBySchool = new Map<string, typeof overdueFees>();
    for (const fee of overdueFees) {
      const schoolId = (fee as unknown as Record<string, unknown>).schoolId?.toString() as string;
      if (!schoolId) continue;
      const existing = feesBySchool.get(schoolId) || [];
      existing.push(fee);
      feesBySchool.set(schoolId, existing);
    }

    let notifiedCount = 0;

    for (const [schoolId, fees] of Array.from(feesBySchool.entries())) {
      const admins = await User.find({ schoolId, role: 'ADMIN', isActive: true })
        .select('_id')
        .lean();

      if (admins.length === 0) continue;

      const school = await School.findById(schoolId).select('name currency').lean();
      if (!school) continue;
      const schoolData = school as unknown as Record<string, unknown>;
      const schoolName = schoolData.name as string;
      const currency = schoolData.currency as string;

      const studentIds = fees.map((f) => new mongoose.Types.ObjectId((f as unknown as Record<string, unknown>).studentId as string));
      const students = await Student.find({ _id: { $in: studentIds }, schoolId })
        .select('firstName lastName guardians')
        .lean();
      const studentMap = new Map(students.map((s) => [s._id.toString(), s]));

      for (const fee of fees) {
        const f = fee as unknown as Record<string, unknown>;
        const feeId = f._id?.toString() as string;
        const studentId = f.studentId?.toString() as string;
        const amount = f.amount as number;
        const description = f.description as string;
        const dueDate = f.dueDate as Date;

        const studentDoc = studentMap.get(studentId);
        if (!studentDoc) continue;
        const studentData = studentDoc as unknown as Record<string, unknown>;
        const studentName = `${studentData.firstName} ${studentData.lastName}`;

        const adminRecipients = admins.map((a) => ({
          userId: a._id.toString(),
          preferences: { inApp: true, email: false, sms: false } as const,
        }));

        await notify({
          schoolId,
          type: 'FEE_OVERDUE',
          title: 'Fee Overdue',
          message: `${studentName} — ${description} (${currency}${amount}) is overdue.`,
          data: { feeId, studentId, amount, description },
          recipients: adminRecipients,
        });

        const guardians = studentData.guardians as Array<Record<string, unknown>> | undefined;
        const guardian = guardians?.find((g: Record<string, unknown>) => g.email);
        if (guardian) {
          const daysOverdue = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
          const systemAddress = process.env.EMAIL_FROM_ADDRESS || 'noreply@schoolmanagement.com';
          await queueEmail({
            schoolId,
            to: [guardian.email as string],
            from: `"${schoolName}" <${systemAddress}>`,
            subject: `Fee Reminder — ${studentName}`,
            html: buildFeeReminderHtml({
              schoolName,
              studentName,
              description,
              amount,
              currency,
              dueDate: dueDate.toLocaleDateString(),
              daysOverdue: Math.max(daysOverdue, 0),
            }),
          });
        }

        notifiedCount++;
      }
    }

    return apiSuccess({ checked: true, overdue: overdueFees.length, notified: notifiedCount });
  } catch (error) {
    logger.error('cron', 'fee-overdue-check failed', error);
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
  return runFeeOverdueCheck(request);
}

/** Kept for manual invocation and for schedulers that can only POST. */
export async function POST(request: NextRequest) {
  return runFeeOverdueCheck(request);
}
