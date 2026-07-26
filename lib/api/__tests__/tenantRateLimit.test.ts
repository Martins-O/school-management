import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/db/connect', () => ({
  default: vi.fn(),
}));

vi.mock('@/lib/models/RateLimit', () => ({
  default: {
    findOne: vi.fn(),
    create: vi.fn(),
    deleteMany: vi.fn(),
  },
}));

import { tenantRateLimit, tenantRateLimitDb } from '../rateLimit';
import RateLimit from '@/lib/models/RateLimit';

const mockFindOne = vi.mocked(RateLimit.findOne);
const mockCreate = vi.mocked(RateLimit.create);
const mockDeleteMany = vi.mocked(RateLimit.deleteMany);

describe('tenantRateLimit (in-memory)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows first request for a school', () => {
    const result = tenantRateLimit('school1', 5);
    expect(result).toBeNull();
  });

  it('blocks after exceeding max requests', () => {
    for (let i = 0; i < 5; i++) {
      tenantRateLimit('school2', 5);
    }

    const result = tenantRateLimit('school2', 5);
    expect(result).not.toBeNull();
    expect(result!.status).toBe(429);
  });

  it('tracks schools independently', () => {
    for (let i = 0; i < 5; i++) {
      tenantRateLimit('schoolA', 5);
    }

    const blocked = tenantRateLimit('schoolA', 5);
    expect(blocked).not.toBeNull();

    const allowed = tenantRateLimit('schoolB', 5);
    expect(allowed).toBeNull();
  });

  it('returns null for empty schoolId', () => {
    const result = tenantRateLimit('', 5);
    expect(result).toBeNull();
  });

  it('returns TENANT_RATE_LIMIT code on 429', () => {
    for (let i = 0; i < 3; i++) {
      tenantRateLimit('school3', 3);
    }

    const result = tenantRateLimit('school3', 3);
    expect(result).not.toBeNull();
    result!.json().then((body: Record<string, unknown>) => {
      expect(body.code).toBe('TENANT_RATE_LIMIT');
    });
  });
});

describe('tenantRateLimitDb', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows first request and creates record', async () => {
    mockDeleteMany.mockResolvedValue({ deletedCount: 0 } as never);
    mockFindOne.mockResolvedValue(null);

    const result = await tenantRateLimitDb('school1', 10);
    expect(result).toBeNull();
    expect(mockCreate).toHaveBeenCalled();
  });

  it('blocks after exceeding max', async () => {
    mockDeleteMany.mockResolvedValue({ deletedCount: 0 } as never);
    mockFindOne.mockResolvedValue({ count: 10 } as never);

    const result = await tenantRateLimitDb('school1', 10);
    expect(result).not.toBeNull();
    expect(result!.status).toBe(429);
  });

  it('increments count on valid request', async () => {
    mockDeleteMany.mockResolvedValue({ deletedCount: 0 } as never);
    const mockDoc = { count: 5, save: vi.fn() };
    mockFindOne.mockResolvedValue(mockDoc as never);

    const result = await tenantRateLimitDb('school1', 10);
    expect(result).toBeNull();
    expect(mockDoc.count).toBe(6);
    expect(mockDoc.save).toHaveBeenCalled();
  });

  it('returns null for empty schoolId', async () => {
    const result = await tenantRateLimitDb('', 10);
    expect(result).toBeNull();
  });
});
