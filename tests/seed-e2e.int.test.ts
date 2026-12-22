import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedE2eTenant } from '@/scripts/seed-e2e';
import School from '@/lib/models/School';
import User from '@/lib/models/User';
import Class from '@/lib/models/Class';
import Student from '@/lib/models/Student';

describe('E2E tenant seed', () => {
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

  it('creates a school, admin, class and student', async () => {
    const password = `pw-${randomUUID()}`;
    const result = await seedE2eTenant({
      slug: 'e2e-school',
      email: 'admin@e2e.test',
      password,
    });

    const school = await School.findOne({ slug: 'e2e-school' }).lean();
    const admin = await User.findOne({ schoolId: result.schoolId, email: 'admin@e2e.test' })
      .select('+passwordHash')
      .lean();
    const classDoc = await Class.findOne({ _id: result.classId }).lean();
    const student = await Student.findOne({ _id: result.studentId }).lean();

    expect(school).not.toBeNull();
    expect(admin?.role).toBe('ADMIN');
    expect(admin?.schoolId.toString()).toBe(result.schoolId);
    expect(await bcrypt.compare(password, admin!.passwordHash as string)).toBe(true);
    expect(classDoc?.schoolId.toString()).toBe(result.schoolId);
    expect(classDoc?.studentIds.map(String)).toContain(result.studentId);
    expect(student?.schoolId.toString()).toBe(result.schoolId);
    expect(student?.studentNumber).toBe('STU-E2E-0001');
  });

  it('is idempotent and updates the admin password on re-run', async () => {
    const firstPassword = `pw-${randomUUID()}`;
    const secondPassword = `pw-${randomUUID()}`;
    const first = await seedE2eTenant({
      slug: 'e2e-school',
      email: 'admin@e2e.test',
      password: firstPassword,
    });
    const second = await seedE2eTenant({
      slug: 'e2e-school',
      email: 'admin@e2e.test',
      password: secondPassword,
    });

    expect(second.schoolId).toBe(first.schoolId);
    expect(second.adminId).toBe(first.adminId);
    expect(second.classId).toBe(first.classId);
    expect(second.studentId).toBe(first.studentId);
    expect(await School.countDocuments({ slug: 'e2e-school' })).toBe(1);
    expect(await User.countDocuments({ email: 'admin@e2e.test' })).toBe(1);
    expect(await Student.countDocuments({ schoolId: first.schoolId })).toBe(1);

    const admin = await User.findOne({ _id: second.adminId }).select('+passwordHash').lean();
    expect(await bcrypt.compare(secondPassword, admin!.passwordHash as string)).toBe(true);
    expect(await bcrypt.compare(firstPassword, admin!.passwordHash as string)).toBe(false);
  });
});
