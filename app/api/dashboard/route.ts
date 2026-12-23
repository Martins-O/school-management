import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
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
import { apiSuccess, apiUnauthorized, apiForbidden, apiServerError } from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { getCollectedTotal } from '@/lib/finance/collectedTotal';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    await connectDB();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const dateFilter = { $gte: today, $lt: tomorrow } as Record<string, unknown>;
    const yesterdayFilter = { $gte: yesterday, $lt: today } as Record<string, unknown>;

    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const sixtyDaysAgo = new Date(today);
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    const isAdmin = session.user.role === 'ADMIN';
    const isTeacher = session.user.role === 'TEACHER';

    let teacherClassIds: mongoose.Types.ObjectId[] = [];
    let teacherSubjectCount = 0;

    if (isTeacher) {
      const teacher = await User.findOne({ _id: session.user.id, schoolId }).select('assignedClassIds assignedSubjectIds').lean();
      if (teacher) {
        teacherClassIds = (teacher.assignedClassIds ?? []).map((id: string) => new mongoose.Types.ObjectId(id));
        teacherSubjectCount = (teacher.assignedSubjectIds ?? []).length;
      }
    }

    // Role-based filters
    const studentFilter: Record<string, unknown> = { schoolId, status: 'ACTIVE' };
    const attendanceFilter: Record<string, unknown> = { schoolId, date: dateFilter };
    const yesterdayAttendanceFilter: Record<string, unknown> = { schoolId, date: yesterdayFilter };

    if (isTeacher) {
      studentFilter.classId = { $in: teacherClassIds };
      attendanceFilter.classId = { $in: teacherClassIds };
      yesterdayAttendanceFilter.classId = { $in: teacherClassIds };
    }

    const schoolData = await School.findById(schoolId).select('currency name academicYearConfig').lean();
    const currentYear = (schoolData as unknown as { academicYearConfig?: { currentYear: string } })?.academicYearConfig?.currentYear;
    const currency = (schoolData as unknown as { currency?: string })?.currency;

    const [
      studentCount,
      previousStudentCount,
      staffCount,
      previousStaffCount,
      attendanceToday,
      attendanceTotal,
      attendanceYesterday,
      attendanceYesterdayTotal,
      feeAggregation,
      previousFeeAggregation,
      recentAttendanceRaw,
      timetableEntries,
      collectedAggregation,
    ] = await Promise.all([
      Student.countDocuments(studentFilter),
      Student.countDocuments({ ...studentFilter, createdAt: { $lte: thirtyDaysAgo } } as Record<string, unknown>),
      isTeacher
        ? Promise.resolve(teacherClassIds.length)
        : User.countDocuments({ schoolId, role: 'TEACHER', isActive: true }),
      isTeacher
        ? Promise.resolve(teacherClassIds.length)
        : User.countDocuments({ schoolId, role: 'TEACHER', createdAt: { $lte: thirtyDaysAgo }, isActive: true }),
      Attendance.countDocuments({
        ...attendanceFilter,
        status: 'PRESENT',
      }),
      Attendance.countDocuments(attendanceFilter),
      Attendance.countDocuments({
        ...yesterdayAttendanceFilter,
        status: 'PRESENT',
      }),
      Attendance.countDocuments(yesterdayAttendanceFilter),
      isAdmin ? Fee.aggregate([
        { $match: { schoolId: new mongoose.Types.ObjectId(schoolId), status: { $ne: 'PAID' } } },
        { $group: { _id: null, totalOwed: { $sum: '$amount' } } },
      ]) : [],
      isAdmin ? Fee.aggregate([
        { $match: { schoolId: new mongoose.Types.ObjectId(schoolId), status: { $ne: 'PAID' }, createdAt: { $lte: thirtyDaysAgo } } },
        { $group: { _id: null, totalOwed: { $sum: '$amount' } } },
      ]) : [],
      Attendance.find(attendanceFilter)
        .populate('studentId', 'firstName lastName')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Timetable.find({
        schoolId,
        ...(isTeacher ? { teacherId: session.user.id } : {}),
      })
        .populate('subjectId', 'name')
        .populate('classId', 'name')
        .sort({ dayOfWeek: 1, startTime: 1 })
        .limit(10)
        .lean(),
      isAdmin ? getCollectedTotal(schoolId, currentYear) : Promise.resolve(0),
    ]);

    const outstandingFees = isAdmin && feeAggregation.length > 0 ? feeAggregation[0].totalOwed : 0;
    const previousOutstandingFees = isAdmin && previousFeeAggregation.length > 0 ? previousFeeAggregation[0].totalOwed : 0;
    const collectedThisTerm = isAdmin ? (collectedAggregation as unknown as number) : 0;

    const computeTrend = (current: number, previous: number): number => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return Math.round(((current - previous) / previous) * 100);
    };

    const studentTrend = computeTrend(studentCount, previousStudentCount);
    const staffTrend = computeTrend(staffCount, previousStaffCount);
    const attendanceTodayRate = attendanceTotal > 0 ? attendanceToday / attendanceTotal : 0;
    const attendanceYesterdayRate = attendanceYesterdayTotal > 0 ? attendanceYesterday / attendanceYesterdayTotal : 0;
    const attendanceTrend = Math.round((attendanceTodayRate - attendanceYesterdayRate) * 100);
    const feeTrend = computeTrend(outstandingFees, previousOutstandingFees);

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

    return apiSuccess({
      totalStudents: studentCount,
      totalStaff: staffCount,
      assignedClassCount: isTeacher ? teacherClassIds.length : 0,
      totalSubjects: isTeacher ? teacherSubjectCount : 0,
      attendanceToday: attendanceToday,
      attendanceTotal: attendanceTotal,
      outstandingFees,
      collectedThisTerm,
      currency,
      recentAttendance,
      upcomingTimetable,
      trends: {
        students: studentTrend,
        staff: staffTrend,
        attendance: attendanceTrend,
        fees: feeTrend,
      },
    });
  } catch (error: unknown) {
    logger.error('dashboard', 'Dashboard GET failed', error);
    return apiServerError('Failed to load dashboard');
  }
}
