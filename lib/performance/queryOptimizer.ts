import mongoose from 'mongoose';

interface QueryPlan {
  collection: string;
  indexUsed: boolean;
  scanCount: number;
  duration: number;
}

export async function analyzeQuery<T>(
  model: mongoose.Model<T>,
  filter: Record<string, unknown>,
  options?: { explain?: boolean },
): Promise<QueryPlan> {
  const startTime = Date.now();

  const cursor = model.find(filter).cursor();
  let scanCount = 0;

  await new Promise<void>((resolve, reject) => {
    cursor.on('data', () => { scanCount++; });
    cursor.on('end', resolve);
    cursor.on('error', reject);
  });

  const duration = Date.now() - startTime;

  return {
    collection: model.collection.name,
    indexUsed: scanCount < 100,
    scanCount,
    duration,
  };
}

export async function ensureIndexes(
  models: mongoose.Model<unknown>[],
): Promise<{ model: string; status: string }[]> {
  const results: { model: string; status: string }[] = [];

  for (const model of models) {
    try {
      await model.ensureIndexes();
      results.push({ model: model.modelName, status: 'ok' });
    } catch (error) {
      results.push({
        model: model.modelName,
        status: `error: ${error instanceof Error ? error.message : 'unknown'}`,
      });
    }
  }

  return results;
}

export async function getCollectionStats(
  collectionName: string,
): Promise<{
  count: number;
  size: number;
  avgObjSize: number;
  indexes: number;
} | null> {
  try {
    const db = mongoose.connection.db;
    if (!db) return null;

    const stats = await db.command({ collStats: collectionName });
    return {
      count: stats.count || 0,
      size: stats.size || 0,
      avgObjSize: stats.avgObjSize || 0,
      indexes: stats.nindexes || 0,
    };
  } catch {
    return null;
  }
}

export function buildPaginationMeta(total: number, page: number, limit: number) {
  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
}
