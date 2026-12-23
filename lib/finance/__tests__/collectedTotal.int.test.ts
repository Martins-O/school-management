import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';

import mongoose from 'mongoose';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedFee, insertDocuments } from '@/tests/helpers/seed';
import { getCollectedTotal } from '@/lib/finance/collectedTotal';

describe('getCollectedTotal', () => {
  beforeAll(async () => {
    await startMemoryServer();
    await connectTestDb();
  });

  afterAll(async () => {
    await stopMemoryServer();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  it('returns 0 when no fees exist', async () => {
    const school = seedSchool({ slug: 's1' });
    await insertDocuments('schools', [school]);
    const total = await getCollectedTotal(school._id.toString());
    expect(total).toBe(0);
  });

  it('sums payments across fees for a school', async () => {
    const school = seedSchool({ slug: 's2' });
    await insertDocuments('schools', [school]);
    const recordedBy = new mongoose.Types.ObjectId();
    const fee1 = seedFee(school._id, new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId(), recordedBy, {
      payments: [{ amount: 100, paidAt: new Date(), recordedBy }],
      academicYear: '2025/2026',
    });
    const fee2 = seedFee(school._id, new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId(), recordedBy, {
      payments: [
        { amount: 50, paidAt: new Date(), recordedBy },
        { amount: 25, paidAt: new Date(), recordedBy },
      ],
      academicYear: '2025/2026',
    });
    await insertDocuments('fees', [fee1 as unknown as Record<string, unknown>, fee2 as unknown as Record<string, unknown>]);

    const total = await getCollectedTotal(school._id.toString(), '2025/2026');
    expect(total).toBe(175);
  });

  it('scopes by academicYear when provided', async () => {
    const school = seedSchool({ slug: 's3' });
    await insertDocuments('schools', [school]);
    const recordedBy = new mongoose.Types.ObjectId();
    const feeA = seedFee(school._id, new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId(), recordedBy, {
      payments: [{ amount: 100, paidAt: new Date(), recordedBy }],
      academicYear: '2025/2026',
    });
    const feeB = seedFee(school._id, new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId(), recordedBy, {
      payments: [{ amount: 40, paidAt: new Date(), recordedBy }],
      academicYear: '2024/2025',
    });
    await insertDocuments('fees', [feeA as unknown as Record<string, unknown>, feeB as unknown as Record<string, unknown>]);

    const totalCurrent = await getCollectedTotal(school._id.toString(), '2025/2026');
    expect(totalCurrent).toBe(100);

    const totalAll = await getCollectedTotal(school._id.toString());
    expect(totalAll).toBe(140);
  });

  it('does not include another school fees', async () => {
    const schoolA = seedSchool({ slug: 'sa' });
    const schoolB = seedSchool({ slug: 'sb' });
    await insertDocuments('schools', [schoolA, schoolB]);
    const recordedBy = new mongoose.Types.ObjectId();
    const feeA = seedFee(schoolA._id, new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId(), recordedBy, {
      payments: [{ amount: 100, paidAt: new Date(), recordedBy }],
    });
    const feeB = seedFee(schoolB._id, new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId(), recordedBy, {
      payments: [{ amount: 999, paidAt: new Date(), recordedBy }],
    });
    await insertDocuments('fees', [feeA as unknown as Record<string, unknown>, feeB as unknown as Record<string, unknown>]);

    const total = await getCollectedTotal(schoolA._id.toString());
    expect(total).toBe(100);
  });
});
