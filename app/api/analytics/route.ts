import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import mongoose from 'mongoose';
import Attendance from '@/lib/models/Attendance';
import Grade from '@/lib/models/Grade';
import Fee from '@/lib/models/Fee';
import Student from '@/lib/models/Student';
import User from '@/lib/models/User';
import School from '@/lib/models/School';
import { analyticsQuerySchema } from '@/lib/validation/analytics';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import type { IGradeBoundary } from '@/types/school';

interface SchoolConfig {
  academicYearConfig?: {
    currentYear: string;
    terms: { name: string; startDate: Date; endDate: Date }[];
  };
  gradingConfig?: {
    mode: string;
    boundaries?: IGradeBoundary[];
  };
  currency: string;
}

function buildGradeSwitch(boundaries: IGradeBoundary[]) {
  const sorted = [...boundaries].sort((a, b) => b.min - a.min);
  const branches = sorted.map((b) => ({
    case: {
      $and: [
        { $gte: ['$pct', b.min] },
        { $lte: ['$pct', b.max] },
      ],
    },
    then: b.label,
  }));
  return { branches, default: 'F' };
}

const defaultBoundaries: IGradeBoundary[] = [
  { label: 'A', min: 70, max: 100 },
  { label: 'B', min: 60, max: 69 },
  { label: 'C', min: 50, max: 59 },
  { label: 'D', min: 40, max: 49 },
  { label: 'F', min: 0, max: 39 },
];

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { searchParams } = request.nextUrl;
    const parsed = analyticsQuerySchema.safeParse({
      academicYear: searchParams.get('academicYear') || undefined,
      term: searchParams.get('term') || undefined,
      classId: searchParams.get('classId') || undefined,
      subjectId: searchParams.get('subjectId') || undefined,
    });
    if (!parsed.success) return apiBadRequest('Invalid query parameters');
    const { academicYear, term, classId, subjectId } = parsed.data;

    await connectDB();
    const schoolObjId = new mongoose.Types.ObjectId(schoolId);

    const school = await School.findById(schoolId)
      .select('academicYearConfig gradingConfig currency')
      .lean() as unknown as SchoolConfig | null;
    const currency = school?.currency;
    const boundaries = school?.gradingConfig?.boundaries?.length
      ? school.gradingConfig.boundaries
      : defaultBoundaries;

    const currentYear = school?.academicYearConfig?.currentYear ?? '2025/2026';
    const resolvedYear = academicYear || currentYear;
    const resolvedTerm = term || (school?.academicYearConfig?.terms?.slice(-1)[0]?.name ?? 'Term 1');

    const termConfig = school?.academicYearConfig?.terms?.find((t) => t.name === resolvedTerm);
    const dateFilter: Record<string, unknown> = {};
    if (termConfig) {
      dateFilter.$gte = new Date(termConfig.startDate);
      dateFilter.$lte = new Date(termConfig.endDate);
    }

    let teacherClassIds: mongoose.Types.ObjectId[] | undefined;
    let teacherSubjectIds: mongoose.Types.ObjectId[] | undefined;
    const isAdmin = session.user.role === 'ADMIN';

    if (!isAdmin) {
      // findOne with schoolId rather than findById — every tenant-scoped lookup
      // must carry the tenant (AGENTS.md §3.2).
      const user = await User.findOne({ _id: session.user.id, schoolId })
        .select('assignedClassIds assignedSubjectIds')
        .lean();

      const assignedClasses = user?.assignedClassIds ?? [];
      const assignedSubjects = user?.assignedSubjectIds ?? [];

      // Always defined for a teacher, even when empty. Previously these stayed
      // undefined for a teacher with no assignments, which made the
      // `else if (classId)` branches below apply the *teacher-supplied* class
      // with no ownership check.
      teacherClassIds = assignedClasses.map((id: unknown) => new mongoose.Types.ObjectId(id as string));
      teacherSubjectIds = assignedSubjects.map((id: unknown) => new mongoose.Types.ObjectId(id as string));

      // Reject a filter the teacher is not assigned to rather than silently
      // widening or ignoring it.
      if (classId && !assignedClasses.some((c: unknown) => String(c) === classId)) {
        return apiForbidden('You do not have access to this class');
      }
      if (subjectId && !assignedSubjects.some((s: unknown) => String(s) === subjectId)) {
        return apiForbidden('You do not have access to this subject');
      }
    }

    const gradeSwitch = buildGradeSwitch(boundaries);

    const baseMatch: Record<string, unknown> = { schoolId: schoolObjId };
    if (Object.keys(dateFilter).length > 0) {
      baseMatch.date = { ...dateFilter };
    }

    const attendanceMatch: Record<string, unknown> = { ...baseMatch };
    if (teacherClassIds) {
      attendanceMatch.classId = { $in: teacherClassIds };
    }

    const gradeMatch: Record<string, unknown> = { schoolId: schoolObjId, academicYear: resolvedYear, term: resolvedTerm };
    if (teacherClassIds) {
      gradeMatch.classId = { $in: teacherClassIds };
    }
    if (teacherSubjectIds) {
      gradeMatch.subjectId = { $in: teacherSubjectIds };
    }

    const feeMatch: Record<string, unknown> = { schoolId: schoolObjId, academicYear: resolvedYear, term: resolvedTerm };
    if (isAdmin && classId) feeMatch.classId = new mongoose.Types.ObjectId(classId);

    const studentMatch: Record<string, unknown> = { schoolId: schoolObjId };
    if (teacherClassIds) {
      studentMatch.classId = { $in: teacherClassIds };
    }

    const [attendanceResult, gradeResult, feeResult, enrollmentResult, classPerfResult, topPerfResult] =
      await Promise.allSettled([
        Attendance.aggregate([
          { $match: attendanceMatch },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
              present: { $sum: { $cond: [{ $eq: ['$status', 'PRESENT'] }, 1, 0] } },
              absent: { $sum: { $cond: [{ $eq: ['$status', 'ABSENT'] }, 1, 0] } },
              late: { $sum: { $cond: [{ $eq: ['$status', 'LATE'] }, 1, 0] } },
              excused: { $sum: { $cond: [{ $eq: ['$status', 'EXCUSED'] }, 1, 0] } },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        Grade.aggregate([
          { $match: gradeMatch },
          {
            $addFields: {
              pct: {
                $cond: [
                  { $gt: ['$maxScore', 0] },
                  { $round: [{ $multiply: [{ $divide: ['$score', '$maxScore'] }, 100] }, 0] },
                  0,
                ],
              },
            },
          },
          {
            $addFields: {
              letterGrade: { $switch: gradeSwitch },
            },
          },
          {
            $group: {
              _id: '$letterGrade',
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        isAdmin
          ? Fee.aggregate([
              { $match: feeMatch },
              {
                $group: {
                  _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
                  invoiced: { $sum: '$amount' },
                  collected: {
                    $sum: {
                      $reduce: {
                        input: '$payments',
                        initialValue: 0,
                        in: { $add: ['$$value', '$$this.amount'] },
                      },
                    },
                  },
                },
              },
              { $sort: { _id: 1 } },
            ])
          : Promise.resolve([]),
        Student.aggregate([
          { $match: studentMatch },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
              enrolled: { $sum: { $cond: [{ $eq: ['$status', 'ACTIVE'] }, 1, 0] } },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        Grade.aggregate([
          { $match: gradeMatch },
          {
            $group: {
              _id: '$classId',
              avgPct: {
                $avg: {
                  $cond: [
                    { $gt: ['$maxScore', 0] },
                    { $multiply: [{ $divide: ['$score', '$maxScore'] }, 100] },
                    0,
                  ],
                },
              },
              studentIds: { $addToSet: '$studentId' },
            },
          },
          {
            $addFields: {
              studentCount: { $size: '$studentIds' },
              averageScore: { $round: ['$avgPct', 1] },
            },
          },
          {
            $lookup: {
              from: 'classes',
              let: { classId: '$_id' },
              pipeline: [
                { $match: { schoolId: schoolObjId, $expr: { $eq: ['$_id', '$$classId'] } } },
              ],
              as: 'class',
            },
          },
          { $unwind: { path: '$class', preserveNullAndEmptyArrays: true } },
          {
            $project: {
              _id: 0,
              className: { $ifNull: ['$class.name', 'Unknown'] },
              averageScore: 1,
              studentCount: 1,
            },
          },
          { $sort: { averageScore: -1 } },
        ]),
        Grade.aggregate([
          { $match: gradeMatch },
          {
            $group: {
              _id: '$studentId',
              avgPct: {
                $avg: {
                  $cond: [
                    { $gt: ['$maxScore', 0] },
                    { $multiply: [{ $divide: ['$score', '$maxScore'] }, 100] },
                    0,
                  ],
                },
              },
            },
          },
          { $sort: { avgPct: -1 } },
          { $limit: 10 },
          {
            $lookup: {
              from: 'students',
              let: { studentId: '$_id' },
              pipeline: [
                { $match: { schoolId: schoolObjId, $expr: { $eq: ['$_id', '$$studentId'] } } },
              ],
              as: 'student',
            },
          },
          { $unwind: { path: '$student', preserveNullAndEmptyArrays: true } },
          {
            $lookup: {
              from: 'classes',
              let: { classId: '$student.classId' },
              pipeline: [
                { $match: { schoolId: schoolObjId, $expr: { $eq: ['$_id', '$$classId'] } } },
              ],
              as: 'class',
            },
          },
          { $unwind: { path: '$class', preserveNullAndEmptyArrays: true } },
          {
            $project: {
              _id: 0,
              studentId: '$_id',
              firstName: { $ifNull: ['$student.firstName', ''] },
              lastName: { $ifNull: ['$student.lastName', ''] },
              className: { $ifNull: ['$class.name', ''] },
              averageScore: { $round: ['$avgPct', 1] },
            },
          },
        ]),
      ]);

    const extractData = <T,>(result: PromiseSettledResult<T[]>, fallback: T[]): T[] =>
      result.status === 'fulfilled' ? result.value : fallback;

    const attendanceData = extractData<{ _id: string; present: number; absent: number; late: number; excused: number }>(attendanceResult, []);
    const gradeData = extractData<{ _id: string; count: number }>(gradeResult, []);
    const feeData = extractData<{ _id: string; invoiced: number; collected: number }>(feeResult, []);
    const enrollmentData = extractData<{ _id: string; enrolled: number }>(enrollmentResult, []);
    const classPerfData = extractData<{ className: string; averageScore: number; studentCount: number }>(classPerfResult, []);
    const topPerfData = extractData<{ studentId: string; firstName: string; lastName: string; className: string; averageScore: number }>(topPerfResult, []);

    const totalGradeCount = gradeData.reduce((sum, g) => sum + g.count, 0);
    const gradeDistribution = gradeData.map((g) => ({
      label: g._id,
      count: g.count,
      percentage: totalGradeCount > 0 ? Math.round((g.count / totalGradeCount) * 100) : 0,
    }));

    const feeCollectionTrend = feeData.map((f) => ({
      month: f._id,
      invoiced: Math.round(f.invoiced * 100) / 100,
      collected: Math.round(f.collected * 100) / 100,
      outstanding: Math.round((f.invoiced - f.collected) * 100) / 100,
    }));

    let runningTotal = 0;
    const enrollmentTrend = enrollmentData.map((e) => {
      runningTotal += e.enrolled;
      return { month: e._id, enrolled: e.enrolled, total: runningTotal };
    });

    return apiSuccess({
      attendanceTrend: attendanceData.map((a) => ({
        month: a._id,
        present: a.present,
        absent: a.absent,
        late: a.late,
        excused: a.excused,
      })),
      gradeDistribution,
      feeCollectionTrend,
      enrollmentTrend,
      classPerformance: classPerfData,
      topPerformers: topPerfData,
      currency,
    });
  } catch (error) {
    logger.error('analytics', 'GET /api/analytics failed', error);
    return apiServerError();
  }
}
