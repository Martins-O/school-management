import { NextRequest } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import mongoose from 'mongoose';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Timetable from '@/lib/models/Timetable';
import User from '@/lib/models/User';
import School from '@/lib/models/School';
// Imported so the schema is registered before `.populate('subjectId')` runs.
// Without it Mongoose throws MissingSchemaError and the job 500s.
import Subject from '@/lib/models/Subject';
import Class from '@/lib/models/Class';
import TimetableReminder from '@/lib/models/TimetableReminder';
import { createNotification } from '@/lib/email/notificationHelpers';
import { queueEmail } from '@/lib/email/sendEmail';
import { buildClassReminderHtml } from '@/lib/email/templates/classReminder';
import {
  apiServerError,
  apiSuccess,
} from '@/lib/api/response';
import { verifyCronRequest } from '@/lib/api/cronAuth';

const REMINDER_WINDOW_MINUTES = 30;
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Mongoose resolves `.populate()` targets through the global model registry, so
 * the referenced schemas have to be registered in this module's graph.
 * A plain `import Subject from ...` that nothing else reads is dropped by the
 * bundler, which brought the job back with `MissingSchemaError`. Referencing
 * the models from a function that is actually called keeps the dependency real.
 */
function referencedModels() {
  return [Subject, Class];
}

async function runTimetableReminders(request: NextRequest) {
  const denied = verifyCronRequest(request);
  if (denied) return denied;

  try {
    await connectDB();
    referencedModels();

    const now = new Date();
    const currentDay = now.getDay();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const windowEndMinutes = currentMinutes + REMINDER_WINDOW_MINUTES;

    const BATCH_SIZE = 200;
    let remindedCount = 0;
    let skip = 0;
    let hasMore = true;

    while (hasMore) {
      // tenant-scope-ignore: cron scans all tenants, then scopes each lookup below
      const batch = await Timetable.find()
        .populate('subjectId', 'name')
        .populate('classId', 'name')
        .skip(skip)
        .limit(BATCH_SIZE)
        .lean();

      if (batch.length < BATCH_SIZE) hasMore = false;
      skip += BATCH_SIZE;

      for (const entry of batch) {
      const raw = entry as unknown as Record<string, unknown>;
      const dayOfWeek = raw.dayOfWeek as number;
      const startTime = raw.startTime as string;
      const teacherId = (raw.teacherId as mongoose.Types.ObjectId)?.toString();
      const schoolId = (raw.schoolId as mongoose.Types.ObjectId)?.toString();
      const entryId = (raw._id as mongoose.Types.ObjectId).toString();

      if (dayOfWeek !== currentDay || !teacherId || !schoolId) continue;

      const [h, m] = startTime.split(':').map(Number);
      const entryMinutes = h * 60 + m;

      if (entryMinutes < currentMinutes || entryMinutes > windowEndMinutes) continue;

      const alreadyNotified = await TimetableReminder.findOne({
        schoolId,
        timetableEntryId: entryId,
        teacherId,
        method: 'IN_APP',
      }).lean();

      if (alreadyNotified) continue;

      const subject = raw.subjectId as unknown as { name: string } | null;
      const cls = raw.classId as unknown as { name: string } | null;

      const subjectName = subject?.name ?? 'Subject';
      const className = cls?.name ?? 'Class';

      await createNotification({
        schoolId,
        recipientId: teacherId,
        type: 'CLASS_REMINDER',
        title: 'Upcoming Class',
        message: `Your ${subjectName} lesson for ${className} starts at ${startTime}.`,
      });

      const teacher = await User.findOne({ _id: teacherId, schoolId })
        .select('firstName lastName email')
        .lean();

      const alreadyEmailed = await TimetableReminder.findOne({
        schoolId,
        timetableEntryId: entryId,
        teacherId,
        method: 'EMAIL',
      }).lean();

      if (teacher && !alreadyEmailed && process.env.SMTP_HOST) {
        const school = await School.findById(schoolId).select('name').lean();
        const schoolName = (school as unknown as Record<string, unknown>)?.name as string ?? 'School';
        const emailFrom = `"${schoolName}" <${process.env.EMAIL_FROM_ADDRESS || 'noreply@schoolmanagement.com'}>`;
        const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

        await queueEmail({
          schoolId,
          to: [teacher.email],
          from: emailFrom,
          subject: `Reminder: ${subjectName} class starts at ${startTime}`,
          html: buildClassReminderHtml({
            teacherName: `${teacher.firstName} ${teacher.lastName}`,
            subject: subjectName,
            className,
            startTime,
            day: DAY_NAMES[currentDay],
            date: dateStr,
          }),
        });
      }

      await TimetableReminder.create({
        timetableEntryId: entryId,
        teacherId,
        schoolId,
        reminderTime: now,
        method: 'IN_APP',
      });

      if (teacher && !alreadyEmailed) {
        await TimetableReminder.create({
          timetableEntryId: entryId,
          teacherId,
          schoolId,
          reminderTime: now,
          method: 'EMAIL',
        });
      }

      remindedCount++;
      }
    }

    return apiSuccess({ reminded: remindedCount });
  } catch (error) {
    logger.error('cron', 'timetable-reminders failed', error);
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
  return runTimetableReminders(request);
}

/** Kept for manual invocation and for schedulers that can only POST. */
export async function POST(request: NextRequest) {
  return runTimetableReminders(request);
}
