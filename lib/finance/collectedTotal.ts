import mongoose from 'mongoose';

import connectDB from '@/lib/db/connect';
import Fee from '@/lib/models/Fee';

/**
 * Sum of all recorded payments for a school, optionally scoped to one academic year.
 *
 * Single source of truth for "collected" totals so the finance overview and the
 * dashboard cannot drift apart.
 */
export async function getCollectedTotal(
  schoolId: string,
  academicYear?: string,
): Promise<number> {
  await connectDB();

  const match: Record<string, unknown> = {
    schoolId: new mongoose.Types.ObjectId(schoolId),
  };
  if (academicYear) {
    match.academicYear = academicYear;
  }

  const result = await Fee.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalCollected: {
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
  ]);

  return (result[0]?.totalCollected as number) ?? 0;
}
