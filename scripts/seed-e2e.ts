/**
 * Seed a minimal, idempotent tenant for Playwright E2E tests.
 *
 * CI runs this after starting a MongoDB service and before `npm run test:e2e`.
 * Credentials come from TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD /
 * TEST_SCHOOL_SLUG, the same variables the Playwright helpers read.
 */
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export interface E2eSeedOptions {
  slug: string;
  email: string;
  password: string;
  schoolName?: string;
}

export interface E2eSeedResult {
  schoolId: string;
  adminId: string;
  classId: string;
  studentId: string;
}

export async function seedE2eTenant(options: E2eSeedOptions): Promise<E2eSeedResult> {
  const db = mongoose.connection.db;
  if (!db) throw new Error('MongoDB is not connected');

  const { slug, email, password } = options;
  const schoolName = options.schoolName ?? 'E2E Test School';
  const now = new Date();
  const academicYear = '2025/2026';

  const schoolCollection = db.collection('schools');
  const existingSchool = await schoolCollection.findOne({ slug });
  const schoolId = existingSchool?._id ?? new mongoose.Types.ObjectId();

  await schoolCollection.updateOne(
    { _id: schoolId },
    {
      $set: {
        name: schoolName,
        slug,
        type: 'BOTH',
        address: '1 Test Street',
        contactEmail: 'office@e2e.test',
        currency: 'GBP',
        academicYearConfig: {
          currentYear: academicYear,
          terms: [
            { name: 'Term 1', startDate: new Date('2025-09-01'), endDate: new Date('2025-12-20') },
            { name: 'Term 2', startDate: new Date('2026-01-06'), endDate: new Date('2026-04-10') },
            { name: 'Term 3', startDate: new Date('2026-04-21'), endDate: new Date('2026-07-18') },
          ],
        },
        gradingConfig: {
          mode: 'PERCENTAGE',
          boundaries: [
            { label: 'A', min: 70, max: 100 },
            { label: 'B', min: 60, max: 69 },
            { label: 'C', min: 50, max: 59 },
            { label: 'D', min: 40, max: 49 },
            { label: 'F', min: 0, max: 39 },
          ],
        },
        isActive: true,
        updatedAt: now,
        createdAt: existingSchool?.createdAt ?? now,
      },
    },
    { upsert: true }
  );

  const passwordHash = await bcrypt.hash(password, 12);
  const userCollection = db.collection('users');
  const existingAdmin = await userCollection.findOne({ schoolId, email });
  const adminId = existingAdmin?._id ?? new mongoose.Types.ObjectId();

  await userCollection.updateOne(
    { _id: adminId },
    {
      $set: {
        schoolId,
        firstName: 'E2E',
        lastName: 'Admin',
        email,
        passwordHash,
        role: 'ADMIN',
        assignedClassIds: [],
        assignedSubjectIds: [],
        notificationPreferences: {
          defaults: { inApp: true, email: false, sms: false },
          overrides: {},
        },
        isActive: true,
        updatedAt: now,
        createdAt: existingAdmin?.createdAt ?? now,
      },
    },
    { upsert: true }
  );

  const classCollection = db.collection('classes');
  const existingClass = await classCollection.findOne({
    schoolId,
    name: 'Year 7A',
    academicYear,
  });
  const classId = existingClass?._id ?? new mongoose.Types.ObjectId();

  const studentCollection = db.collection('students');
  const existingStudent = await studentCollection.findOne({
    schoolId,
    studentNumber: 'STU-E2E-0001',
  });
  const studentId = existingStudent?._id ?? new mongoose.Types.ObjectId();

  await studentCollection.updateOne(
    { _id: studentId },
    {
      $set: {
        schoolId,
        studentNumber: 'STU-E2E-0001',
        firstName: 'E2E',
        lastName: 'Student',
        dateOfBirth: new Date('2012-05-15'),
        gender: 'MALE',
        level: 'PRIMARY',
        classId,
        enrollmentDate: new Date('2025-09-01'),
        status: 'ACTIVE',
        guardians: [
          {
            name: 'E2E Guardian',
            relationship: 'Parent',
            phone: '+440000000000',
            email: 'guardian@e2e.test',
          },
        ],
        updatedAt: now,
        createdAt: existingStudent?.createdAt ?? now,
      },
    },
    { upsert: true }
  );

  await classCollection.updateOne(
    { _id: classId },
    {
      $set: {
        schoolId,
        name: 'Year 7A',
        level: 'PRIMARY',
        academicYear,
        teacherId: null,
        studentIds: [studentId],
        updatedAt: now,
        createdAt: existingClass?.createdAt ?? now,
      },
    },
    { upsert: true }
  );

  return {
    schoolId: schoolId.toString(),
    adminId: adminId.toString(),
    classId: classId.toString(),
    studentId: studentId.toString(),
  };
}

async function main(): Promise<void> {
  const slug = process.env.TEST_SCHOOL_SLUG;
  const email = process.env.TEST_ADMIN_EMAIL;
  const password = process.env.TEST_ADMIN_PASSWORD;

  if (!slug || !email || !password) {
    throw new Error('Set TEST_SCHOOL_SLUG, TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD before seeding E2E data');
  }

  const mongoUri = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/schoolmanagement';
  await mongoose.connect(mongoUri);

  const result = await seedE2eTenant({ slug, email, password });

  console.log('E2E tenant seeded:', { slug, email, ...result });

  await mongoose.disconnect();
}

if (process.argv[1] && process.argv[1].endsWith('seed-e2e.ts')) {
  main().catch((error) => {
    console.error('E2E seed failed:', error);
    process.exit(1);
  });
}
