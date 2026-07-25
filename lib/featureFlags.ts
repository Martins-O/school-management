import connectDB from '@/lib/db/connect';
import FeatureFlag from '@/lib/models/FeatureFlag';
import { logger } from '@/lib/logger';

interface CachedFlag {
  enabled: boolean;
  rolloutPercentage: number;
  allowedSchoolIds: string[];
  deniedSchoolIds: string[];
  fetchedAt: number;
}

const CACHE_TTL_MS = 60_000;
const flagCache = new Map<string, CachedFlag>();

function deterministicHash(schoolId: string): number {
  let hash = 0;
  for (let i = 0; i < schoolId.length; i++) {
    hash = (hash * 31 + schoolId.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 100;
}

async function fetchFlag(key: string): Promise<CachedFlag | null> {
  const cached = flagCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }

  try {
    await connectDB();
    const doc = await FeatureFlag.findOne({ key }).lean();
    if (!doc) {
      flagCache.set(key, {
        enabled: false,
        rolloutPercentage: 0,
        allowedSchoolIds: [],
        deniedSchoolIds: [],
        fetchedAt: Date.now(),
      });
      return flagCache.get(key)!;
    }

    const entry: CachedFlag = {
      enabled: doc.enabled,
      rolloutPercentage: doc.rolloutPercentage,
      allowedSchoolIds: doc.allowedSchoolIds.map((id) => id.toString()),
      deniedSchoolIds: doc.deniedSchoolIds.map((id) => id.toString()),
      fetchedAt: Date.now(),
    };
    flagCache.set(key, entry);
    return entry;
  } catch (error) {
    logger.error('featureFlags', `Failed to fetch flag "${key}"`, error);
    return null;
  }
}

export function clearFlagCache(key?: string): void {
  if (key) {
    flagCache.delete(key);
  } else {
    flagCache.clear();
  }
}

export async function isFeatureEnabled(
  schoolId: string | undefined,
  flagKey: string
): Promise<boolean> {
  const flag = await fetchFlag(flagKey);
  if (!flag) return false;
  if (!flag.enabled) return false;

  if (schoolId) {
    if (flag.deniedSchoolIds.includes(schoolId)) return false;
    if (flag.allowedSchoolIds.includes(schoolId)) return true;
  }

  if (flag.rolloutPercentage >= 100) return true;
  if (flag.rolloutPercentage <= 0) return false;

  if (!schoolId) return flag.rolloutPercentage > 0;

  return deterministicHash(schoolId) < flag.rolloutPercentage;
}
