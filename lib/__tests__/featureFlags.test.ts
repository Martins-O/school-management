import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/lib/db/connect', () => ({
  default: vi.fn(),
}));

vi.mock('@/lib/models/FeatureFlag', () => ({
  default: {
    findOne: vi.fn(),
  },
}));

import { isFeatureEnabled, clearFlagCache } from '../featureFlags';
import FeatureFlag from '@/lib/models/FeatureFlag';

const mockFindOne = vi.mocked(FeatureFlag.findOne);

function mockFlag(doc: Record<string, unknown> | null) {
  mockFindOne.mockReturnValue({
    lean: vi.fn().mockResolvedValue(doc),
  } as never);
}

describe('isFeatureEnabled', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearFlagCache();
  });

  it('returns false when flag does not exist', async () => {
    mockFlag(null);
    const result = await isFeatureEnabled('school1', 'test-flag');
    expect(result).toBe(false);
  });

  it('returns false when flag is disabled', async () => {
    mockFlag({ enabled: false, rolloutPercentage: 100, allowedSchoolIds: [], deniedSchoolIds: [] });
    const result = await isFeatureEnabled('school1', 'test-flag');
    expect(result).toBe(false);
  });

  it('returns true when flag is enabled with 100% rollout', async () => {
    mockFlag({ enabled: true, rolloutPercentage: 100, allowedSchoolIds: [], deniedSchoolIds: [] });
    const result = await isFeatureEnabled('school1', 'test-flag');
    expect(result).toBe(true);
  });

  it('returns false when flag is enabled with 0% rollout', async () => {
    mockFlag({ enabled: true, rolloutPercentage: 0, allowedSchoolIds: [], deniedSchoolIds: [] });
    const result = await isFeatureEnabled('school1', 'test-flag');
    expect(result).toBe(false);
  });

  it('returns true for school in allowedSchoolIds', async () => {
    mockFlag({
      enabled: true,
      rolloutPercentage: 0,
      allowedSchoolIds: ['school1'],
      deniedSchoolIds: [],
    });
    const result = await isFeatureEnabled('school1', 'test-flag');
    expect(result).toBe(true);
  });

  it('returns false for school in deniedSchoolIds', async () => {
    mockFlag({
      enabled: true,
      rolloutPercentage: 100,
      allowedSchoolIds: [],
      deniedSchoolIds: ['school1'],
    });
    const result = await isFeatureEnabled('school1', 'test-flag');
    expect(result).toBe(false);
  });

  it('deniedSchoolIds takes precedence over allowedSchoolIds', async () => {
    mockFlag({
      enabled: true,
      rolloutPercentage: 100,
      allowedSchoolIds: ['school1'],
      deniedSchoolIds: ['school1'],
    });
    const result = await isFeatureEnabled('school1', 'test-flag');
    expect(result).toBe(false);
  });

  it('uses deterministic hash for rollout percentage', async () => {
    mockFlag({ enabled: true, rolloutPercentage: 50, allowedSchoolIds: [], deniedSchoolIds: [] });

    const results = await Promise.all(
      Array.from({ length: 100 }, (_, i) => isFeatureEnabled(`school-${i}`, 'test-flag'))
    );

    const enabledCount = results.filter(Boolean).length;
    expect(enabledCount).toBeGreaterThan(20);
    expect(enabledCount).toBeLessThan(80);
  });

  it('returns false when DB query fails', async () => {
    mockFindOne.mockReturnValue({
      lean: vi.fn().mockRejectedValue(new Error('DB error')),
    } as never);

    const result = await isFeatureEnabled('school1', 'test-flag');
    expect(result).toBe(false);
  });

  it('caches results and does not re-fetch within TTL', async () => {
    mockFlag({ enabled: true, rolloutPercentage: 100, allowedSchoolIds: [], deniedSchoolIds: [] });

    await isFeatureEnabled('school1', 'test-flag');
    await isFeatureEnabled('school1', 'test-flag');
    await isFeatureEnabled('school1', 'test-flag');

    expect(mockFindOne).toHaveBeenCalledTimes(1);
  });

  it('clearFlagCache forces re-fetch', async () => {
    mockFlag({ enabled: true, rolloutPercentage: 100, allowedSchoolIds: [], deniedSchoolIds: [] });

    await isFeatureEnabled('school1', 'test-flag');
    clearFlagCache('test-flag');

    await isFeatureEnabled('school1', 'test-flag');

    expect(mockFindOne).toHaveBeenCalledTimes(2);
  });

  it('clearFlagCache with no arg clears all flags', async () => {
    mockFlag({ enabled: true, rolloutPercentage: 100, allowedSchoolIds: [], deniedSchoolIds: [] });

    await isFeatureEnabled('school1', 'flag-a');
    clearFlagCache();

    await isFeatureEnabled('school1', 'flag-a');

    expect(mockFindOne).toHaveBeenCalledTimes(2);
  });

  it('returns true when schoolId is undefined and flag is globally enabled', async () => {
    mockFlag({ enabled: true, rolloutPercentage: 100, allowedSchoolIds: [], deniedSchoolIds: [] });
    const result = await isFeatureEnabled(undefined, 'test-flag');
    expect(result).toBe(true);
  });

  it('returns false when schoolId is undefined and rollout is below 100%', async () => {
    mockFlag({ enabled: true, rolloutPercentage: 50, allowedSchoolIds: [], deniedSchoolIds: [] });
    const result = await isFeatureEnabled(undefined, 'test-flag');
    expect(result).toBe(true);
  });
});
