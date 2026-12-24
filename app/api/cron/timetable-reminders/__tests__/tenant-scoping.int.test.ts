import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));

import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import {
  seedSchool,
  seedClass,
  seedSubject,
  seedTeacher,
  insertDocuments,
} from '@/tests/helpers/seed';
import { createGetRequest } from '@/tests/helpers/int-utils';
import Notification from '@/lib/models/Notification';
import EmailQueue from '@/lib/models/EmailQueue';
import TimetableReminder from '@/lib/models/TimetableReminder';
import { GET } from '../route';

const CRON_SECRET = 'test-cron-secret';

// Tuesday 2026-12-22 09:00 local time; the cron window covers 09:00–09:30.
const FIXED_NOW = new Date(2026, 11, 22, 9, 0, 0);

describe('Tenant Isolation — Timetable reminder cron lookups', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let teacherA: ReturnType<typeof seedTeacher>;
  let teacherB: ReturnType<typeof seedTeacher>;

  beforeAll(async () => {
    process.env.CRON_SECRET = CRON_SECRET;
    await startMemoryServer();
    await connectTestDb();
  });

  afterAll(async () => {
    await stopMemoryServer();
  });

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(FIXED_NOW);
    delete process.env.SMTP_HOST;
    await clearTestDb();

    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    teacherB = seedTeacher(schoolB._id, { email: 'teacher-b@test.edu' });
    await insertDocuments('users', [teacherA, teacherB]);
  });

  afterEach(() => {
    vi.useRealTimers();
    delete process.env.SMTP_HOST;
  });

  function cronRequest() {
    return createGetRequest('http://localhost/api/cron/timetable-reminders', {
      Authorization: `Bearer ${CRON_SECRET}`,
    });
  }

  async function seedEntry(teacherId: ReturnType<typeof seedTeacher>['_id']) {
    const classObj = seedClass(schoolA._id, { name: 'Class A1' });
    const subject = seedSubject(schoolA._id, { name: 'Maths' });
    await insertDocuments('classes', [classObj]);
    await insertDocuments('subjects', [subject]);

    const entry = {
      _id: new (await import('mongoose')).default.Types.ObjectId(),
      schoolId: schoolA._id,
      classId: classObj._id,
      subjectId: subject._id,
      teacherId,
      dayOfWeek: 2,
      startTime: '09:05',
      endTime: '09:45',
      term: 'Term 1',
      academicYear: '2025/2026',
    };
    await insertDocuments('timetables', [entry as unknown as Record<string, unknown>]);
    return entry;
  }

  it('does not let a reminder row from another school suppress this school\'s reminder', async () => {
    const entry = await seedEntry(teacherA._id);

    await insertDocuments('timetablereminders', [
      {
        schoolId: schoolB._id,
        timetableEntryId: entry._id,
        teacherId: teacherA._id,
        reminderTime: FIXED_NOW,
        method: 'IN_APP',
      },
    ]);

    const res = await GET(cronRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.reminded).toBe(1);
    expect(await Notification.countDocuments({ schoolId: schoolA._id.toString(), type: 'CLASS_REMINDER' })).toBe(1);
    expect(
      await TimetableReminder.countDocuments({ schoolId: schoolA._id.toString(), method: 'IN_APP' })
    ).toBe(1);
  });

  it('does not email a teacher from another school referenced by a timetable entry', async () => {
    process.env.SMTP_HOST = 'smtp.test.local';
    await seedEntry(teacherB._id);

    const res = await GET(cronRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.reminded).toBe(1);
    expect(await EmailQueue.countDocuments({})).toBe(0);
    expect(
      await TimetableReminder.countDocuments({ schoolId: schoolA._id.toString(), method: 'EMAIL' })
    ).toBe(0);
  });
});
