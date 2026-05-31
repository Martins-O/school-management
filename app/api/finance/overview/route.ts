import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import connectDB from '@/lib/db/connect';
import Fee from '@/lib/models/Fee';
import School from '@/lib/models/School';
import mongoose from 'mongoose';
import {
  apiSuccess,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';

export async function GET(_request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden();

    const schoolId = session.user.schoolId;

    await connectDB();

    const school = await School.findById(schoolId).select('academicYearConfig currency').lean();
    if (!school) return apiServerError('School not found');

    const currentYear = (school as unknown as { academicYearConfig?: { currentYear: string } })?.academicYearConfig?.currentYear;
    const currency = (school as unknown as { currency: string })?.currency ?? 'USD';

    const matchFilter: Record<string, unknown> = { schoolId };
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
          localField: 'studentId',
          foreignField: '_id',
          as: 'student',
        },
      },
      { $unwind: { path: '$student', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'classes',
          localField: 'student.classId',
          foreignField: '_id',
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
    console.error('GET /api/finance/overview error:', error);
    return apiServerError();
  }
}
