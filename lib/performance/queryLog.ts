import mongoose from 'mongoose';

export interface QueryLogEntry {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  collection: string;
  operation: string;
  query: Record<string, unknown>;
  duration: number;
  documentsReturned: number;
  indexUsed: boolean;
  timestamp: Date;
}

const queryLogSchema = new mongoose.Schema<QueryLogEntry>(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    collection: { type: String, required: true, index: true },
    operation: { type: String, required: true },
    query: { type: mongoose.Schema.Types.Mixed },
    duration: { type: Number, required: true },
    documentsReturned: { type: Number, default: 0 },
    indexUsed: { type: Boolean, default: false },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false },
);

queryLogSchema.index({ schoolId: 1, timestamp: -1 });
queryLogSchema.index({ schoolId: 1, duration: -1 });

export const QueryLog =
  mongoose.models.QueryLog || mongoose.model<QueryLogEntry>('QueryLog', queryLogSchema);

export async function logQuery(entry: Omit<QueryLogEntry, '_id' | 'timestamp'>): Promise<void> {
  try {
    await QueryLog.create({ ...entry, timestamp: new Date() });
  } catch (error) {
    console.error('Query log write failed:', error);
  }
}

export async function getSlowQueries(
  schoolId: mongoose.Types.ObjectId,
  thresholdMs: number = 500,
  limit: number = 50,
): Promise<QueryLogEntry[]> {
  return QueryLog.find({ schoolId, duration: { $gte: thresholdMs } })
    .sort({ duration: -1 })
    .limit(limit)
    .lean();
}

export async function getQueryStats(
  schoolId: mongoose.Types.ObjectId,
  startDate?: Date,
  endDate?: Date,
): Promise<{
  totalQueries: number;
  avgDuration: number;
  slowQueries: number;
  collectionBreakdown: Record<string, number>;
}> {
  const match: Record<string, unknown> = { schoolId };
  if (startDate || endDate) {
    match.timestamp = {};
    if (startDate) (match.timestamp as Record<string, Date>).$gte = startDate;
    if (endDate) (match.timestamp as Record<string, Date>).$lte = endDate;
  }

  const [stats] = await QueryLog.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalQueries: { $sum: 1 },
        avgDuration: { $avg: '$duration' },
        slowQueries: { $sum: { $cond: [{ $gte: ['$duration', 500] }, 1, 0] } },
      },
    },
  ]);

  const collectionStats = await QueryLog.aggregate([
    { $match: match },
    { $group: { _id: '$collection', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  const collectionBreakdown: Record<string, number> = {};
  for (const stat of collectionStats) {
    collectionBreakdown[stat._id] = stat.count;
  }

  return {
    totalQueries: stats?.totalQueries || 0,
    avgDuration: stats?.avgDuration || 0,
    slowQueries: stats?.slowQueries || 0,
    collectionBreakdown,
  };
}
