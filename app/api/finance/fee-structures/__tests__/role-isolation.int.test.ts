import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

import { getServerSession } from 'next-auth';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import {
  seedSchool,
  seedAdmin,
  seedTeacher,
  seedFeeStructure,
  insertDocuments,
} from '@/tests/helpers/seed';
import {
  adminSession,
  teacherSession,
  createGetRequest,
  createPostRequest,
  createPatchRequest,
  createDeleteRequest,
} from '@/tests/helpers/int-utils';
import FeeStructure from '@/lib/models/FeeStructure';
import { GET, POST } from '../route';
import { PATCH, DELETE } from '../[id]/route';

describe('Fee structures — role and tenant write isolation', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let adminA: ReturnType<typeof seedAdmin>;
  let teacherA: ReturnType<typeof seedTeacher>;

  beforeAll(async () => {
    await startMemoryServer();
    await connectTestDb();
  });

  afterAll(async () => {
    await stopMemoryServer();
  });

  beforeEach(async () => {
    await clearTestDb();
    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    adminA = seedAdmin(schoolA._id, { email: 'admin-a@test.edu' });
    teacherA = seedTeacher(schoolA._id, { email: 'teacher-a@test.edu' });
    await insertDocuments('users', [adminA, teacherA]);

    vi.mocked(getServerSession).mockResolvedValue(adminSession(schoolA._id.toString()));
  });

  const validBody = {
    name: 'Tuition',
    amount: 50000,
    applicableTo: 'ALL',
    term: 'Term 1',
    academicYear: '2025/2026',
  };

  it('lets an admin create a fee structure scoped to their school', async () => {
    const res = await POST(createPostRequest('http://localhost/api/finance/fee-structures', validBody));
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(String(body.data.structure.schoolId)).toBe(schoolA._id.toString());
    expect(body.data.structure.currency).toBe(schoolA.currency);
    expect(await FeeStructure.countDocuments({ schoolId: schoolA._id.toString() })).toBe(1);
  });

  it('forbids a teacher from creating a fee structure', async () => {
    vi.mocked(getServerSession).mockResolvedValue(
      teacherSession(schoolA._id.toString(), teacherA._id.toString())
    );

    const res = await POST(createPostRequest('http://localhost/api/finance/fee-structures', validBody));

    expect(res.status).toBe(403);
    expect(await FeeStructure.countDocuments({})).toBe(0);
  });

  it('lists only the admin\'s own school fee structures', async () => {
    const structureA = seedFeeStructure(schoolA._id, { name: 'A Tuition' });
    const structureB = seedFeeStructure(schoolB._id, { name: 'B Tuition' });
    await insertDocuments('feestructures', [
      structureA as unknown as Record<string, unknown>,
      structureB as unknown as Record<string, unknown>,
    ]);

    const res = await GET(createGetRequest('http://localhost/api/finance/fee-structures'));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.structures).toHaveLength(1);
    expect(body.data.structures[0].name).toBe('A Tuition');
  });

  it('will not update or deactivate another school\'s fee structure', async () => {
    const structureB = seedFeeStructure(schoolB._id, { name: 'B Tuition' });
    await insertDocuments('feestructures', [structureB as unknown as Record<string, unknown>]);

    const patch = await PATCH(
      createPatchRequest(`http://localhost/api/finance/fee-structures/${structureB._id}`, {
        name: 'Hijacked',
      }),
      { params: Promise.resolve({ id: structureB._id.toString() }) }
    );
    const del = await DELETE(
      createDeleteRequest(`http://localhost/api/finance/fee-structures/${structureB._id}`),
      { params: Promise.resolve({ id: structureB._id.toString() }) }
    );

    expect(patch.status).toBe(404);
    expect(del.status).toBe(404);

    const stored = await FeeStructure.findOne({ _id: structureB._id }).lean();
    expect(stored?.name).toBe('B Tuition');
    expect(stored?.isActive).toBe(true);
  });

  it('forbids a teacher from updating or deleting a fee structure', async () => {
    const structureA = seedFeeStructure(schoolA._id);
    await insertDocuments('feestructures', [structureA as unknown as Record<string, unknown>]);
    vi.mocked(getServerSession).mockResolvedValue(
      teacherSession(schoolA._id.toString(), teacherA._id.toString())
    );

    const patch = await PATCH(
      createPatchRequest(`http://localhost/api/finance/fee-structures/${structureA._id}`, {
        name: 'Changed',
      }),
      { params: Promise.resolve({ id: structureA._id.toString() }) }
    );
    const del = await DELETE(
      createDeleteRequest(`http://localhost/api/finance/fee-structures/${structureA._id}`),
      { params: Promise.resolve({ id: structureA._id.toString() }) }
    );

    expect(patch.status).toBe(403);
    expect(del.status).toBe(403);
  });
});
