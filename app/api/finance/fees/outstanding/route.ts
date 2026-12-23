import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Fee from '@/lib/models/Fee';
import Class from '@/lib/models/Class';
import mongoose, { type PipelineStage } from 'mongoose';
import { outstandingQuerySchema } from '@/lib/validation/fee';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { searchParams } = request.nextUrl;
    const parsed = outstandingQuerySchema.safeParse({
      classId: searchParams.get('classId') || undefined,
      term: searchParams.get('term') || undefined,
      academicYear: searchParams.get('academicYear') || undefined,
      search: searchParams.get('search') || undefined,
      sortBy: searchParams.get('sortBy') || undefined,
      sortDir: searchParams.get('sortDir') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    });

    if (!parsed.success) return apiBadRequest('Invalid query parameters');

    const { classId, term, academicYear, search, sortBy, sortDir, page, limit } = parsed.data;

    await connectDB();

    const schoolObjId = new mongoose.Types.ObjectId(schoolId);
    const matchFilter: Record<string, unknown> = { schoolId: schoolObjId };

    if (classId) matchFilter.classId = new mongoose.Types.ObjectId(classId);
    if (term) matchFilter.term = term;
    if (academicYear) matchFilter.academicYear = academicYear;

    const sortStage: Record<string, 1 | -1> =
      sortBy === 'name' ? { studentFirstName: sortDir === 'desc' ? -1 : 1 } : { totalOwed: sortDir === 'desc' ? -1 : 1 };

    const pipeline: PipelineStage[] = [
      { $match: matchFilter as Record<string, unknown> },
      {
        $lookup: {
          from: 'students',
          let: { studentId: '$studentId' },
          pipeline: [
            { $match: { schoolId: schoolObjId, $expr: { $eq: ['$_id', '$$studentId'] } } },
          ],
          as: 'student',
        },
      },
      { $unwind: { path: '$student', preserveNullAndEmptyArrays: true } },
      ...(search
        ? [{ $match: { $or: [{ 'student.firstName': { $regex: search, $options: 'i' } }, { 'student.lastName': { $regex: search, $options: 'i' } }] } }]
        : []),
      { $sort: { dueDate: 1 } },
      {
        $group: {
          _id: '$studentId',
          fees: { $push: { _id: '$_id', status: '$status', dueDate: '$dueDate' } },
          studentFirstName: { $first: '$student.firstName' },
          studentLastName: { $first: '$student.lastName' },
          studentLevel: { $first: '$student.level' },
          studentClassId: { $first: '$student.classId' },
          totalInvoiced: { $sum: '$amount' },
          totalPaid: {
            $sum: {
              $reduce: {
                input: '$payments',
                initialValue: 0,
                in: { $add: ['$$value', '$$this.amount'] },
              },
            },
          },
          totalOwed: { $sum: { $subtract: ['$amount', { $reduce: { input: '$payments', initialValue: 0, in: { $add: ['$$value', '$$this.amount'] } } }] } },
          feeCount: { $sum: 1 },
          unpaidCount: { $sum: { $cond: [{ $ne: ['$status', 'PAID'] }, 1, 0] } },
        },
      },
      { $match: { totalOwed: { $gt: 0 } } as Record<string, unknown> },
      { $sort: sortStage },
    ];

    const countPipeline: PipelineStage[] = [...pipeline, { $count: 'total' }];
    const countResult = await Fee.aggregate(countPipeline);
    const total = countResult.length > 0 ? countResult[0].total : 0;

    const skip = (page - 1) * limit;

    const resultsPipeline: PipelineStage[] = [...pipeline, { $skip: skip }, { $limit: limit }];
    const results = await Fee.aggregate(resultsPipeline);

    // Populate class name for each summary
    const classIds = results
      .filter((r: Record<string, unknown>) => r.studentClassId)
      .map((r: Record<string, unknown>) => r.studentClassId as mongoose.Types.ObjectId);

    const classMap = new Map<string, string>();
    if (classIds.length > 0) {
      const classes = await Class.find({ _id: { $in: classIds }, schoolId })
        .select('name')
        .lean();
      for (const c of classes) {
        classMap.set(c._id.toString(), (c as unknown as { name: string }).name);
      }
    }

    const summaries = results.map((r: Record<string, unknown>) => ({
      studentId: r._id,
      feeId: (r.fees as Array<{ _id: unknown; status: string }> | undefined)?.find((f) => f.status !== 'PAID')?._id,
      firstName: r.studentFirstName,
      lastName: r.studentLastName,
      level: r.studentLevel,
      classId: r.studentClassId,
      className: classMap.get((r.studentClassId as string)?.toString() ?? '') ?? '',
      totalInvoiced: r.totalInvoiced ?? 0,
      totalPaid: r.totalPaid ?? 0,
      totalOwed: r.totalOwed,
      balance: r.totalOwed as number,
      feeCount: r.feeCount,
      unpaidCount: r.unpaidCount,
    }));

    return apiSuccess({
      summaries,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    logger.error('finance/fees', 'GET /api/finance/fees/outstanding failed', error);
    return apiServerError();
  }
}
