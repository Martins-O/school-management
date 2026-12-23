import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Fee from '@/lib/models/Fee';
import School from '@/lib/models/School';

import {
  apiSuccess,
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

    await connectDB();

    const school = await School.findById(schoolId).select('academicYearConfig currency').lean();
    if (!school) return apiServerError('School not found');

    const currentYear = (school as unknown as { academicYearConfig?: { currentYear: string } })?.academicYearConfig?.currentYear;
    const currency = (school as unknown as { currency: string })?.currency;

    const schoolObjId = new mongoose.Types.ObjectId(schoolId);
    const matchFilter: Record<string, unknown> = { schoolId: schoolObjId };
    if (currentYear) {
      matchFilter.academicYear = currentYear;
    }

    const overviewPipeline = [
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          totalInvoiced: { $sum: '$amount' },
          totalPaidAmount: {
            $sum: {
              $reduce: {
                input: '$payments',
                initialValue: 0,
                in: { $add: ['$$value', '$$this.amount'] },
              },
            },
          },
          feeCount: { $sum: 1 },
          overdueCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$status', 'PAID'] },
                    { $lt: ['$dueDate', new Date()] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ];

    const overviewResult = await Fee.aggregate(overviewPipeline);
    const stats = overviewResult[0] || { totalInvoiced: 0, totalPaidAmount: 0, feeCount: 0, overdueCount: 0 };
    const outstandingAmount = stats.totalInvoiced - stats.totalPaidAmount;

    const recentOutstanding = await Fee.aggregate([
      { $match: { ...matchFilter, status: { $ne: 'PAID' } } },
      { $sort: { dueDate: 1 } },
      { $limit: 20 },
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
          _id: 1,
          studentId: '$student._id',
          studentName: {
            $concat: ['$student.firstName', ' ', '$student.lastName'],
          },
          className: '$class.name',
          description: 1,
          amount: 1,
          dueDate: 1,
          status: 1,
          currency: 1,
          totalPaid: {
            $reduce: {
              input: '$payments',
              initialValue: 0,
              in: { $add: ['$$value', '$$this.amount'] },
            },
          },
        },
      },
    ]);

    return apiSuccess({
      totalInvoiced: stats.totalInvoiced,
      totalCollected: stats.totalPaidAmount,
      outstandingAmount,
      overdueCount: stats.overdueCount,
      currency,
      recentOutstanding,
    });
  } catch (error) {
    logger.error('finance/overview', 'GET /api/finance/overview failed', error);
    return apiServerError();
  }
}
