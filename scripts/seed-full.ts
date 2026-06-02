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
  'Yemi', 'Zainab', 'Amara', 'Benedict', 'Chidera', 'Daniel'
];

const LAST_NAMES = [
  'Johnson', 'Smith', 'Okafor', 'Williams', 'Adebayo', 'Martins', 'Okonkwo',
  'Brown', 'Nwosu', 'Doe', 'Akinlade', 'Taylor', 'James', 'Eze', 'Ogunlade',
  'Pan', 'Udeh', 'Roe', 'Okoro', 'Bakare', 'Ike', 'Adebisi', 'Nnadi'
];

const GUARDIAN_RELATIONSHIPS = ['Father', 'Mother', 'Guardian'] as const;

interface SchoolConfig {
  name: string;
  slug: string;
  type: 'PRIMARY' | 'SECONDARY' | 'BOTH';
  currency: string;
  gradingMode: 'PERCENTAGE' | 'LETTER';
  gradingBoundaries?: { label: string; min: number; max: number }[];
  terms: { name: string; startDate: string; endDate: string }[];
  classes: { name: string; level: 'PRIMARY' | 'SECONDARY' }[];
  subjects: { name: string; code: string; level: 'PRIMARY' | 'SECONDARY' }[];
  academicYear: string;
}

const SCHOOL_A: SchoolConfig = {
  name: 'Evergreen International Academy',
  slug: 'evergreen',
  type: 'BOTH',
  currency: 'NGN',
  gradingMode: 'PERCENTAGE',
  terms: [
    { name: 'Term 1', startDate: '2025-09-01', endDate: '2025-12-20' },
    { name: 'Term 2', startDate: '2026-01-05', endDate: '2026-04-10' },
    { name: 'Term 3', startDate: '2026-04-27', endDate: '2026-07-31' },
  ],
  classes: [
    { name: 'Primary 1A', level: 'PRIMARY' },
    { name: 'Primary 2A', level: 'PRIMARY' },
    { name: 'Primary 3A', level: 'PRIMARY' },
    { name: 'JSS 1A', level: 'SECONDARY' },
    { name: 'JSS 2A', level: 'SECONDARY' },
    { name: 'SSS 1A', level: 'SECONDARY' },
  ],
  subjects: [
    { name: 'Basic Mathematics', code: 'MATH-P', level: 'PRIMARY' },
    { name: 'Basic English', code: 'ENG-P', level: 'PRIMARY' },
    { name: 'Basic Science', code: 'SCI-P', level: 'PRIMARY' },
    { name: 'Social Studies', code: 'SOC-P', level: 'PRIMARY' },
    { name: 'Mathematics', code: 'MATH', level: 'SECONDARY' },
    { name: 'English Language', code: 'ENG', level: 'SECONDARY' },
    { name: 'Physics', code: 'PHY', level: 'SECONDARY' },
    { name: 'Chemistry', code: 'CHEM', level: 'SECONDARY' },
    { name: 'Biology', code: 'BIO', level: 'SECONDARY' },
  ],
  academicYear: '2025/2026',
};

async function seedSchool(config: SchoolConfig) {
  const db = mongoose.connection.db!;
  const now = new Date();

  const schoolResult = await db.collection('schools').insertOne({
    name: config.name,
    slug: config.slug,
    type: config.type,
    address: '123 Excellence Avenue, Educational City',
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
  const schoolId = schoolResult.insertedId;
  console.log(`  Created school: ${config.name} (${config.slug})`);

  const adminEmail = `admin@${config.slug}.edu`;
  const adminPassword = 'Admin@123';

  const adminHash = await bcrypt.hash(adminPassword, SALT_ROUNDS);
  const teacherHash = await bcrypt.hash('Teacher@123', SALT_ROUNDS);

  const adminResult = await db.collection('users').insertOne({
    schoolId,
    firstName: 'James',
    lastName: 'Administrator',
    email: adminEmail,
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
    firstName: 'Sarah',
    lastName: 'Primary Teacher',
    email: `primary_teacher@${config.slug}.edu`,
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
    firstName: 'David',
    lastName: 'Secondary Teacher',
    email: `secondary_teacher@${config.slug}.edu`,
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

  const classDocs = config.classes.map((cls) => ({
    schoolId,
    name: cls.name,
    level: cls.level,
    academicYear: config.academicYear,
    teacherId: new mongoose.Types.ObjectId(cls.level === 'PRIMARY' ? teacher1Id : teacher2Id),
    studentIds: [],
    createdAt: now,
    updatedAt: now,
  }));
  const classResult = await db.collection('classes').insertMany(classDocs);
  const classIds = Object.values(classResult.insertedIds).map((id) => id.toString());
  console.log(`  Created ${classIds.length} classes`);

  await db.collection('users').updateOne(
    { _id: new mongoose.Types.ObjectId(teacher1Id) },
    { $set: { assignedClassIds: classDocs.map((c, i) => c.level === 'PRIMARY' ? new mongoose.Types.ObjectId(classIds[i]) : null).filter(Boolean) as mongoose.Types.ObjectId[] } }
  );
  await db.collection('users').updateOne(
    { _id: new mongoose.Types.ObjectId(teacher2Id) },
    { $set: { assignedClassIds: classDocs.map((c, i) => c.level === 'SECONDARY' ? new mongoose.Types.ObjectId(classIds[i]) : null).filter(Boolean) as mongoose.Types.ObjectId[] } }
  );

  const subjectDocs = config.subjects.map((s) => ({
    schoolId,
    name: s.name,
    code: s.code,
    level: s.level,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }));
  const subjectResult = await db.collection('subjects').insertMany(subjectDocs);
  const subjectIds = Object.values(subjectResult.insertedIds).map((id) => id.toString());
  console.log(`  Created ${subjectIds.length} subjects`);

  await db.collection('users').updateOne(
    { _id: new mongoose.Types.ObjectId(teacher1Id) },
    { $set: { assignedSubjectIds: subjectDocs.map((s, i) => s.level === 'PRIMARY' ? new mongoose.Types.ObjectId(subjectIds[i]) : null).filter(Boolean) as mongoose.Types.ObjectId[] } }
  );
  await db.collection('users').updateOne(
    { _id: new mongoose.Types.ObjectId(teacher2Id) },
    { $set: { assignedSubjectIds: subjectDocs.map((s, i) => s.level === 'SECONDARY' ? new mongoose.Types.ObjectId(subjectIds[i]) : null).filter(Boolean) as mongoose.Types.ObjectId[] } }
  );

  let firstNameIdx = 0;
  const studentDocs: Record<string, unknown>[] = [];
  
  // Create mix of student statuses: ACTIVE, WITHDRAWN, GRADUATED
  const studentStatuses = ['ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'WITHDRAWN', 'GRADUATED'];
  
  for (let ci = 0; ci < classIds.length; ci++) {
    const classLevel = config.classes[ci].level;
    for (let si = 0; si < 12; si++) {
      const firstName = STUDENT_FIRST_NAMES[firstNameIdx % STUDENT_FIRST_NAMES.length];
      const lastName = LAST_NAMES[firstNameIdx % LAST_NAMES.length];
      firstNameIdx++;
      const gender = si % 2 === 0 ? 'MALE' : 'FEMALE';
      
      const status = studentStatuses[si % studentStatuses.length];
      
      studentDocs.push({
        schoolId,
        firstName,
        lastName,
        dateOfBirth: new Date(classLevel === 'PRIMARY' ? 2015 : 2010 + randomInt(0, 3), randomInt(0, 11), randomInt(1, 28)),
        gender,
        level: classLevel,
        classId: new mongoose.Types.ObjectId(classIds[ci]),
        enrollmentDate: new Date(2025, 8, 1),
        status,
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
  console.log(`  Created ${studentIds.length} students (with diverse statuses)`);

  const termName = config.terms[0].name;
  const weekdays = getWeekdays(30);

  const attendanceDocs: Record<string, unknown>[] = [];
  const attendanceStatuses = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'];
  for (const studentId of studentIds) {
    const studentObj = studentDocs.find((s) => s._id?.toString() === studentId || s.firstName === studentDocs[studentIds.indexOf(studentId)].firstName);
    const teacherId = studentObj?.level === 'PRIMARY' ? teacher1Id : teacher2Id;

    for (let d = 0; d < weekdays.length; d++) {
      const date = weekdays[d];
      const status = attendanceStatuses[d % attendanceStatuses.length];
      
      attendanceDocs.push({
        schoolId,
        studentId: new mongoose.Types.ObjectId(studentId),
        classId: new mongoose.Types.ObjectId(classIds[Math.floor(studentIds.indexOf(studentId) / 12)]),
        date,
        status,
        recordedBy: new mongoose.Types.ObjectId(teacherId),
        note: status !== 'PRESENT' ? `Student was ${status.toLowerCase()}` : '',
        createdAt: now,
        updatedAt: now,
      });
    }
  }
  const attendanceResult = await db.collection('attendances').insertMany(attendanceDocs, { ordered: false });
  console.log(`  Created ${attendanceResult.insertedCount} attendance records`);

  const gradeDocs: Record<string, unknown>[] = [];
  for (const studentId of studentIds) {
    const classIdx = Math.floor(studentIds.indexOf(studentId) / 12);
    const classId = classIds[classIdx];
    const classLevel = config.classes[classIdx].level;
    
    // Only grade subjects for the student's level
    for (let pi = 0; pi < subjectIds.length; pi++) {
      if (config.subjects[pi].level !== classLevel) continue;
      
      gradeDocs.push({
        schoolId,
        studentId: new mongoose.Types.ObjectId(studentId),
        subjectId: new mongoose.Types.ObjectId(subjectIds[pi]),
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

  const feeStructureDocs: Record<string, unknown>[] = [
    { schoolId, name: 'Tuition Fee (Primary)', amount: 150000, currency: config.currency, applicableTo: 'ALL', classId: null, term: termName, academicYear: config.academicYear, isActive: true, createdAt: now, updatedAt: now },
    { schoolId, name: 'Tuition Fee (Secondary)', amount: 250000, currency: config.currency, applicableTo: 'ALL', classId: null, term: termName, academicYear: config.academicYear, isActive: true, createdAt: now, updatedAt: now },
    { schoolId, name: 'Development Levy', amount: 50000, currency: config.currency, applicableTo: 'ALL', classId: null, term: termName, academicYear: config.academicYear, isActive: true, createdAt: now, updatedAt: now },
  ];
  const fsResult = await db.collection('feestructures').insertMany(feeStructureDocs);
  const feeStructureIds = Object.values(fsResult.insertedIds).map((id) => id.toString());
  console.log(`  Created ${feeStructureIds.length} fee structures`);

  const feeDocs: Record<string, unknown>[] = [];
  const dueDate = new Date('2025-10-01');
  const feeStatuses = ['UNPAID', 'PARTIAL', 'PAID'];
  let feeIdx = 0;

  for (let si = 0; si < studentIds.length; si++) {
    const studentId = studentIds[si];
    const classLevel = config.classes[Math.floor(si / 12)].level;

    for (let fi = 0; fi < feeStructureIds.length; fi++) {
      const fsId = feeStructureIds[fi];
      const fsName = feeStructureDocs[fi].name as string;
      
      if (fsName.includes('Primary') && classLevel !== 'PRIMARY') continue;
      if (fsName.includes('Secondary') && classLevel !== 'SECONDARY') continue;

      const amount = feeStructureDocs[fi].amount as number;
      const status = feeStatuses[feeIdx % feeStatuses.length];
      feeIdx++;
      
      let payments: any[] = [];
      if (status === 'PAID') {
        payments = [{ amount, paidAt: now, recordedBy: new mongoose.Types.ObjectId(adminId) }];
      } else if (status === 'PARTIAL') {
        payments = [{ amount: Math.floor(amount / 2), paidAt: now, recordedBy: new mongoose.Types.ObjectId(adminId) }];
      }
      
      feeDocs.push({
        schoolId,
        studentId: new mongoose.Types.ObjectId(studentId),
        feeStructureId: new mongoose.Types.ObjectId(fsId),
        description: fsName,
        amount,
        currency: config.currency,
        dueDate,
        status,
        payments,
        term: termName,
        academicYear: config.academicYear,
        createdAt: now,
        updatedAt: now,
      });
    }
  }
  const feeResult = await db.collection('fees').insertMany(feeDocs, { ordered: false });
  console.log(`  Created ${feeResult.insertedCount} fee invoices (with diverse UNPAID/PARTIAL/PAID statuses)`);

  const timetableDocs: Record<string, unknown>[] = [];
  const periods = [
    { start: '08:00', end: '08:45' },
    { start: '08:50', end: '09:35' },
    { start: '09:40', end: '10:25' },
    { start: '10:40', end: '11:25' },
    { start: '11:30', end: '12:15' },
  ];
  for (let ci = 0; ci < classIds.length; ci++) {
    const classLevel = config.classes[ci].level;
    const validSubjects = subjectIds.filter((id, i) => config.subjects[i].level === classLevel);
    const teacherId = classLevel === 'PRIMARY' ? teacher1Id : teacher2Id;

    for (let day = 0; day < 5; day++) {
      for (let pi = 0; pi < validSubjects.length && pi < periods.length; pi++) {
        const subjectId = validSubjects[pi];
        const period = periods[pi];
        timetableDocs.push({
          schoolId,
          classId: new mongoose.Types.ObjectId(classIds[ci]),
          subjectId: new mongoose.Types.ObjectId(subjectId),
          teacherId: new mongoose.Types.ObjectId(teacherId),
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
  console.log(`  ADMIN:    ${adminEmail} / ${adminPassword}`);
  console.log(`  PRIMARY TEACHER:   primary_teacher@${config.slug}.edu / Teacher@123`);
  console.log(`  SECONDARY TEACHER: secondary_teacher@${config.slug}.edu / Teacher@123`);
  console.log(`  Login at: http://${config.slug}.localhost:3000/auth/login`);
}

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is not set in environment');
    console.error('Run with: npx tsx --env-file=.env.local scripts/seed-full.ts');
    process.exit(1);
  }

  console.log(`Connecting to ${uri}...`);
  await mongoose.connect(uri);
  console.log('Connected to MongoDB');
  
  console.log('Dropping the database completely...');
  await mongoose.connection.db!.dropDatabase();
  console.log('Database dropped successfully.\n');

  console.log('=== School: Evergreen International Academy ===');
  await seedSchool(SCHOOL_A);
  console.log();

  console.log('=== Seed complete ===');
  console.log('Login URL:');
  console.log('  http://evergreen.localhost:3000/auth/login');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
