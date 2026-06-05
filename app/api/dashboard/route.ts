import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import User from '@/lib/models/User';
import Attendance from '@/lib/models/Attendance';
import Fee from '@/lib/models/Fee';
import Timetable from '@/lib/models/Timetable';
import School from '@/lib/models/School';
import '@/lib/models/Subject';
import '@/lib/models/Class';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const schoolId = session.user.schoolId;

    await connectDB();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const dateFilter = { $gte: today, $lt: tomorrow } as Record<string, unknown>;

    const [
      studentCount,
      staffCount,
      attendanceToday,
      attendanceTotal,
      feeAggregation,
      schoolData,
      recentAttendanceRaw,
      timetableEntries,
    ] = await Promise.all([
      Student.countDocuments({ schoolId, status: 'ACTIVE' }),
      User.countDocuments({ schoolId, isActive: true }),
      Attendance.countDocuments({
        schoolId,
        date: dateFilter,
        status: 'PRESENT',
      } as Record<string, unknown>),
      Attendance.countDocuments({
        schoolId,
        date: dateFilter,
      } as Record<string, unknown>),
      Fee.aggregate([
        { $match: { schoolId: new mongoose.Types.ObjectId(schoolId), status: { $ne: 'PAID' } } },
        { $group: { _id: null, totalOwed: { $sum: '$amount' } } },
      ]),
      School.findById(schoolId).select('currency name').lean(),
      Attendance.find({
        schoolId,
        date: dateFilter,
      } as Record<string, unknown>)
        .populate('studentId', 'firstName lastName')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Timetable.find({
        schoolId,
        ...(session.user.role !== 'ADMIN' ? { teacherId: session.user.id } : {}),
      })
        .populate('subjectId', 'name')
        .populate('classId', 'name')
        .sort({ dayOfWeek: 1, startTime: 1 })
        .limit(10)
        .lean(),
    ]);

    const outstandingFees = feeAggregation.length > 0 ? feeAggregation[0].totalOwed : 0;
    const currency = (schoolData as unknown as Record<string, unknown>)?.currency as string ?? 'USD';

    const recentAttendance = (recentAttendanceRaw as unknown as Record<string, unknown>[]).map((a) => {
      const student = a.studentId as Record<string, unknown> | null;
      return {
        name: student ? `${student.firstName} ${student.lastName}` : 'Unknown',
        status: a.status as string,
        date: (a.date as Date).toLocaleDateString(),
      };
    });

    const upcomingTimetable = (timetableEntries as unknown as Record<string, unknown>[]).map((t) => {
      const subject = t.subjectId as Record<string, unknown> | null;
      const cls = t.classId as Record<string, unknown> | null;
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return {
        day: days[t.dayOfWeek as number] ?? 'Unknown',
        time: `${t.startTime} - ${t.endTime}`,
        subject: subject ? (subject.name as string) : 'Unknown',
        class: cls ? (cls.name as string) : '',
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        totalStudents: studentCount,
        totalStaff: staffCount,
        attendanceToday: attendanceToday,
        attendanceTotal: attendanceTotal,
        outstandingFees,
        currency,
        recentAttendance,
        upcomingTimetable,
      },
    });
  } catch (error: unknown) {
    logger.error('dashboard', 'Dashboard GET failed', error);
    return NextResponse.json({ success: false, error: 'Failed to load dashboard' }, { status: 500 });
  }
}
