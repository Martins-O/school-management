import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

const ALL_COLLECTIONS = [
  'users', 'students', 'classes', 'subjects', 'timetables',
  'attendances', 'grades', 'feestructures', 'fees', 'reportcardtemplates',
] as const;

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getWeekdays(count: number): Date[] {
  const dates: Date[] = [];
  const d = new Date();
  d.setDate(d.getDate() - 1);
  while (dates.length < count) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) dates.push(new Date(d));
    d.setDate(d.getDate() - 1);
  }
  return dates;
}

const STUDENT_FIRST_NAMES = [
  'Alice', 'Bob', 'Chioma', 'David', 'Esther', 'Felix', 'Grace', 'Henry',
  'Ifeanyi', 'Jane', 'Kemi', 'Lucas', 'Mary', 'Ngozi', 'Oluwaseun', 'Peter',
  'Queen', 'Richard', 'Susan', 'Tunde', 'Uche', 'Victor', 'Wumi', 'Xavier',
  'Yemi', 'Zainab', 'Amara', 'Benedict', 'Chidera', 'Daniel',
  'Eve', 'Femi', 'Gloria', 'Hassan', 'Ibrahim', 'Joy', 'Kenneth', 'Linda',
  'Michael', 'Nancy', 'Obinna', 'Patience', 'Rashid', 'Sarah', 'Timothy',
  'Umar', 'Vivian', 'Walter', 'Yetunde',
];

const LAST_NAMES = [
  'Johnson', 'Smith', 'Okafor', 'Williams', 'Adebayo', 'Martins', 'Okonkwo',
  'Brown', 'Nwosu', 'Doe', 'Akinlade', 'Taylor', 'James', 'Eze', 'Ogunlade',
  'Pan', 'Udeh', 'Roe', 'Okoro', 'Bakare', 'Ike', 'Okafor', 'Adebisi',
  'Nnadi', 'Alade', 'Bello', 'Nwachukwu', 'Okeke', 'Onyema', 'Kalu',
  'Adams', 'Bamidele', 'Chukwu', 'Diop', 'Emenike', 'Fatimah', 'Garba',
  'Hassan', 'Ilo', 'Jibril', 'Kone', 'Lawal', 'Musa', 'Nkosi',
  'Okoro', 'Peters', 'Quadri', 'Raji', 'Suleiman',
];

const GUARDIAN_RELATIONSHIPS = ['Father', 'Mother', 'Guardian'] as const;

interface SchoolConfig {
  name: string;
  slug: string;
  type: 'PRIMARY' | 'SECONDARY';
  currency: string;
  gradingMode: 'PERCENTAGE' | 'LETTER';
  gradingBoundaries?: { label: string; min: number; max: number }[];
  terms: { name: string; startDate: string; endDate: string }[];
  classNames: string[];
  subjects: { name: string; code: string }[];
  academicYear: string;
}

const SCHOOL_A: SchoolConfig = {
  name: 'Greenfield Primary School',
  slug: 'greenfield',
  type: 'PRIMARY',
  currency: 'GBP',
  gradingMode: 'PERCENTAGE',
  terms: [
    { name: 'Term 1', startDate: '2025-09-01', endDate: '2025-12-20' },
    { name: 'Term 2', startDate: '2026-01-05', endDate: '2026-04-10' },
    { name: 'Term 3', startDate: '2026-04-27', endDate: '2026-07-31' },
  ],
  classNames: ['Primary 1A', 'Primary 2A', 'Primary 3A'],
  subjects: [
    { name: 'Mathematics', code: 'MATH' },
    { name: 'English Language', code: 'ENG' },
    { name: 'Basic Science', code: 'SCI' },
  ],
  academicYear: '2025/2026',
};

const SCHOOL_B: SchoolConfig = {
  name: 'Summit Secondary School',
  slug: 'summit',
  type: 'SECONDARY',
  currency: 'NGN',
  gradingMode: 'LETTER',
  gradingBoundaries: [
    { label: 'A', min: 70, max: 100 },
    { label: 'B', min: 60, max: 69 },
    { label: 'C', min: 50, max: 59 },
    { label: 'D', min: 40, max: 49 },
    { label: 'F', min: 0, max: 39 },
  ],
  terms: [
    { name: 'First Semester', startDate: '2025-09-15', endDate: '2026-01-30' },
    { name: 'Second Semester', startDate: '2026-02-16', endDate: '2026-07-15' },
  ],
  classNames: ['JSS 1A', 'JSS 2A', 'SSS 1A'],
  subjects: [
    { name: 'Mathematics', code: 'MATH' },
    { name: 'English Language', code: 'ENG' },
    { name: 'Physics', code: 'PHY' },
    { name: 'Chemistry', code: 'CHEM' },
    { name: 'Biology', code: 'BIO' },
  ],
  academicYear: '2025/2026',
};

const ATTENDANCE_STATUSES = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] as const;
const WEIGHTED_STATUSES: (typeof ATTENDANCE_STATUSES[number])[] = [
  'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT',
  'ABSENT',
  'LATE', 'LATE',
  'EXCUSED',
];

async function dropTenantData(schoolId: string) {
  const db = mongoose.connection.db!;
  let total = 0;
  for (const col of ALL_COLLECTIONS) {
    const result = await db.collection(col).deleteMany({ schoolId });
    total += result.deletedCount || 0;
  }
  await db.collection('schools').deleteOne({ _id: new mongoose.Types.ObjectId(schoolId) });
  return total;
}

async function seedSchool(config: SchoolConfig) {
  const db = mongoose.connection.db!;
  const now = new Date();

  const existingSchool = await db.collection('schools').findOne({ slug: config.slug });
  if (existingSchool) {
    const schoolId = existingSchool._id.toString();
    console.log(`  Dropping existing data for "${config.slug}"...`);
    const deleted = await dropTenantData(schoolId);
    console.log(`  Removed ${deleted} documents`);
  }

  const schoolResult = await db.collection('schools').insertOne({
    name: config.name,
    slug: config.slug,
    type: config.type,
    address: config.type === 'PRIMARY'
      ? '123 Primary Lane, Learning City'
      : '456 Secondary Avenue, Knowledge Town',
    contactEmail: `admin@${config.slug}.edu`,
    currency: config.currency,
    academicYearConfig: {
      currentYear: config.academicYear,
      terms: config.terms.map((t) => ({
        name: t.name,
        startDate: new Date(t.startDate),
        endDate: new Date(t.endDate),
      })),
    },
    gradingConfig: {
      mode: config.gradingMode,
      ...(config.gradingBoundaries ? { boundaries: config.gradingBoundaries } : {}),
    },
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
  const schoolId = schoolResult.insertedId.toString();
  console.log(`  Created school: ${config.name} (${config.slug})`);

  const adminHash = await bcrypt.hash('Admin@123', SALT_ROUNDS);
  const teacherHash = await bcrypt.hash('Teacher@123', SALT_ROUNDS);

  const adminResult = await db.collection('users').insertOne({
    schoolId,
    firstName: config.type === 'PRIMARY' ? 'James' : 'Grace',
    lastName: 'Administrator',
    email: `admin@${config.slug}.edu`,
    passwordHash: adminHash,
    role: 'ADMIN',
    assignedClassIds: [],
    assignedSubjectIds: [],
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
  const adminId = adminResult.insertedId.toString();

  const teacher1Result = await db.collection('users').insertOne({
    schoolId,
    firstName: config.type === 'PRIMARY' ? 'Sarah' : 'Michael',
    lastName: 'Teacher',
    email: `teacher1@${config.slug}.edu`,
    passwordHash: teacherHash,
    role: 'TEACHER',
    assignedClassIds: [],
    assignedSubjectIds: [],
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
  const teacher1Id = teacher1Result.insertedId.toString();

  const teacher2Result = await db.collection('users').insertOne({
    schoolId,
    firstName: config.type === 'PRIMARY' ? 'David' : 'Esther',
    lastName: 'Instructor',
    email: `teacher2@${config.slug}.edu`,
    passwordHash: teacherHash,
    role: 'TEACHER',
    assignedClassIds: [],
    assignedSubjectIds: [],
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
  const teacher2Id = teacher2Result.insertedId.toString();

  const teachers = [teacher1Id, teacher2Id];
  console.log(`  Created 3 users (1 ADMIN, 2 TEACHERS)`);

  const classDocs = config.classNames.map((name, i) => ({
    schoolId,
    name,
    level: config.type,
    academicYear: config.academicYear,
    teacherId: new mongoose.Types.ObjectId(teachers[i % 2]),
    studentIds: [],
    createdAt: now,
    updatedAt: now,
  }));
  const classResult = await db.collection('classes').insertMany(classDocs);
  const classIds = Object.values(classResult.insertedIds).map((id) => id.toString());
  console.log(`  Created ${classIds.length} classes`);

  await db.collection('users').updateOne(
    { _id: new mongoose.Types.ObjectId(teacher1Id) },
    {
      $set: {
        assignedClassIds: [new mongoose.Types.ObjectId(classIds[0]), new mongoose.Types.ObjectId(classIds[1])],
      },
    }
  );
  await db.collection('users').updateOne(
    { _id: new mongoose.Types.ObjectId(teacher2Id) },
    {
      $set: {
        assignedClassIds: [new mongoose.Types.ObjectId(classIds[2])],
      },
    }
  );

  const subjectDocs = config.subjects.map((s) => ({
    schoolId,
    name: s.name,
    code: s.code,
    level: config.type,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }));
  const subjectResult = await db.collection('subjects').insertMany(subjectDocs);
  const subjectIds = Object.values(subjectResult.insertedIds).map((id) => id.toString());
  console.log(`  Created ${subjectIds.length} subjects`);

  await db.collection('users').updateOne(
    { _id: new mongoose.Types.ObjectId(teacher1Id) },
    {
      $set: {
        assignedSubjectIds: subjectIds.slice(0, Math.ceil(subjectIds.length / 2)).map((id) => new mongoose.Types.ObjectId(id)),
      },
    }
  );
  await db.collection('users').updateOne(
    { _id: new mongoose.Types.ObjectId(teacher2Id) },
    {
      $set: {
        assignedSubjectIds: subjectIds.slice(Math.ceil(subjectIds.length / 2)).map((id) => new mongoose.Types.ObjectId(id)),
      },
    }
  );

  let firstNameIdx = 0;
  const studentDocs: Record<string, unknown>[] = [];
  for (let ci = 0; ci < classIds.length; ci++) {
    for (let si = 0; si < 10; si++) {
      const firstName = STUDENT_FIRST_NAMES[firstNameIdx % STUDENT_FIRST_NAMES.length];
      const lastName = LAST_NAMES[firstNameIdx % LAST_NAMES.length];
      firstNameIdx++;
      const gender = si % 2 === 0 ? 'MALE' : 'FEMALE';
      studentDocs.push({
        schoolId,
        firstName,
        lastName,
        dateOfBirth: new Date(2010 + randomInt(0, 5), randomInt(0, 11), randomInt(1, 28)),
        gender,
        level: config.type,
        classId: new mongoose.Types.ObjectId(classIds[ci]),
        enrollmentDate: new Date(2025, 8, 1),
        status: 'ACTIVE',
        guardians: [
          {
            name: `${gender === 'MALE' ? 'Mr.' : 'Mrs.'} ${lastName}`,
            relationship: pick(GUARDIAN_RELATIONSHIPS),
            phone: `+234801${String(1000000 + firstNameIdx).slice(0, 7)}`,
            email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@email.com`,
          },
        ],
        createdAt: now,
        updatedAt: now,
      });
    }
  }
  const studentResult = await db.collection('students').insertMany(studentDocs);
  const studentIds = Object.values(studentResult.insertedIds).map((id) => id.toString());
  console.log(`  Created ${studentIds.length} students`);

  const termName = config.terms[0].name;
  const weekdays = getWeekdays(30);

  const attendanceDocs: Record<string, unknown>[] = [];
  for (const studentId of studentIds) {
    for (const date of weekdays) {
      attendanceDocs.push({
        schoolId,
        studentId: new mongoose.Types.ObjectId(studentId),
        classId: new mongoose.Types.ObjectId(classIds[Math.floor(studentIds.indexOf(studentId) / 10)]),
        date,
        status: pick(WEIGHTED_STATUSES),
        recordedBy: new mongoose.Types.ObjectId(pick(teachers)),
        note: '',
        createdAt: now,
        updatedAt: now,
      });
    }
  }
  const attendanceResult = await db.collection('attendances').insertMany(attendanceDocs, { ordered: false });
  const attendanceCount = attendanceResult.insertedCount;
  console.log(`  Created ${attendanceCount} attendance records`);

  const gradeDocs: Record<string, unknown>[] = [];
  for (const studentId of studentIds) {
    const classId = classIds[Math.floor(studentIds.indexOf(studentId) / 10)];
    for (const subjectId of subjectIds) {
      gradeDocs.push({
        schoolId,
        studentId: new mongoose.Types.ObjectId(studentId),
        subjectId: new mongoose.Types.ObjectId(subjectId),
        classId: new mongoose.Types.ObjectId(classId),
        term: termName,
        academicYear: config.academicYear,
        score: randomInt(30, 100),
        maxScore: 100,
        gradedBy: new mongoose.Types.ObjectId(adminId),
        createdAt: now,
        updatedAt: now,
      });
    }
  }
  const gradeResult = await db.collection('grades').insertMany(gradeDocs, { ordered: false });
  console.log(`  Created ${gradeResult.insertedCount} grade records`);

  const feeStructureDocs: Record<string, unknown>[] = config.type === 'PRIMARY'
    ? [
        { schoolId, name: 'Tuition Fee', amount: 5000, currency: config.currency, applicableTo: 'ALL', classId: null, term: termName, academicYear: config.academicYear, isActive: true, createdAt: now, updatedAt: now },
        { schoolId, name: 'Sports Fee', amount: 1000, currency: config.currency, applicableTo: 'ALL', classId: null, term: termName, academicYear: config.academicYear, isActive: true, createdAt: now, updatedAt: now },
        { schoolId, name: 'Library Fee', amount: 500, currency: config.currency, applicableTo: 'ALL', classId: null, term: termName, academicYear: config.academicYear, isActive: true, createdAt: now, updatedAt: now },
        { schoolId, name: 'Music & Arts Fee', amount: 800, currency: config.currency, applicableTo: 'ALL', classId: null, term: termName, academicYear: config.academicYear, isActive: true, createdAt: now, updatedAt: now },
      ]
    : [
        { schoolId, name: 'Tuition Fee', amount: 200000, currency: config.currency, applicableTo: 'ALL', classId: null, term: termName, academicYear: config.academicYear, isActive: true, createdAt: now, updatedAt: now },
        { schoolId, name: 'Science Lab Fee', amount: 35000, currency: config.currency, applicableTo: 'ALL', classId: null, term: termName, academicYear: config.academicYear, isActive: true, createdAt: now, updatedAt: now },
        { schoolId, name: 'Sports Fee', amount: 15000, currency: config.currency, applicableTo: 'ALL', classId: null, term: termName, academicYear: config.academicYear, isActive: true, createdAt: now, updatedAt: now },
        { schoolId, name: 'Library Fee', amount: 10000, currency: config.currency, applicableTo: 'ALL', classId: null, term: termName, academicYear: config.academicYear, isActive: true, createdAt: now, updatedAt: now },
      ];
  const fsResult = await db.collection('feestructures').insertMany(feeStructureDocs);
  const feeStructureIds = Object.values(fsResult.insertedIds).map((id) => id.toString());
  console.log(`  Created ${feeStructureIds.length} fee structures`);

  const feeDocs: Record<string, unknown>[] = [];
  const dueDate = new Date('2025-10-01');
  for (const studentId of studentIds) {
    for (const fsId of feeStructureIds) {
      feeDocs.push({
        schoolId,
        studentId: new mongoose.Types.ObjectId(studentId),
        feeStructureId: new mongoose.Types.ObjectId(fsId),
        description: feeStructureDocs[feeStructureIds.indexOf(fsId)].name as string,
        amount: feeStructureDocs[feeStructureIds.indexOf(fsId)].amount as number,
        currency: config.currency,
        dueDate,
        status: 'UNPAID',
        payments: [],
        term: termName,
        academicYear: config.academicYear,
        createdAt: now,
        updatedAt: now,
      });
    }
  }
  const feeResult = await db.collection('fees').insertMany(feeDocs, { ordered: false });
  console.log(`  Created ${feeResult.insertedCount} fee invoices`);

  const timetableDocs: Record<string, unknown>[] = [];
  const periods = [
    { start: '08:00', end: '08:45' },
    { start: '08:50', end: '09:35' },
    { start: '09:40', end: '10:25' },
    { start: '10:40', end: '11:25' },
    { start: '11:30', end: '12:15' },
  ];
  for (let ci = 0; ci < classIds.length; ci++) {
    for (let day = 0; day < 5; day++) {
      for (let pi = 0; pi < config.subjects.length; pi++) {
        const subjectId = subjectIds[pi % subjectIds.length];
        const period = periods[pi % periods.length];
        timetableDocs.push({
          schoolId,
          classId: new mongoose.Types.ObjectId(classIds[ci]),
          subjectId: new mongoose.Types.ObjectId(subjectId),
          teacherId: new mongoose.Types.ObjectId(teachers[pi % 2]),
          dayOfWeek: day + 1,
          startTime: period.start,
          endTime: period.end,
          term: termName,
          academicYear: config.academicYear,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
  }
  await db.collection('timetables').insertMany(timetableDocs, { ordered: false });
  console.log(`  Created ${timetableDocs.length} timetable entries`);

  await db.collection('reportcardtemplates').insertOne({
    schoolId,
    logoUrl: '',
    headerText: `${config.name} — Report Card`,
    footerText: 'This is a computer-generated document.',
    columnLabels: { subject: 'Subject', score: 'Score', grade: 'Grade', remarks: 'Remarks' },
    showAttendanceSummary: true,
    createdAt: now,
    updatedAt: now,
  });
  console.log('  Created report card template');

  console.log('  --- Credentials ---');
  console.log(`  ADMIN:    admin@${config.slug}.edu / Admin@123`);
  console.log(`  TEACHER 1: teacher1@${config.slug}.edu / Teacher@123`);
  console.log(`  TEACHER 2: teacher2@${config.slug}.edu / Teacher@123`);
  console.log(`  Login at: http://${config.slug}.localhost:3000/auth/login`);
}

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is not set in environment');
    console.error('Run with: tsx --env-file .env.local scripts/seed.ts');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB\n');

  console.log('=== School A: Greenfield Primary ===');
  await seedSchool(SCHOOL_A);
  console.log();

  console.log('=== School B: Summit Secondary ===');
  await seedSchool(SCHOOL_B);
  console.log();

  console.log('=== Seed complete ===');
  console.log('Login URLs:');
  console.log('  http://greenfield.localhost:3000/auth/login');
  console.log('  http://summit.localhost:3000/auth/login');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
