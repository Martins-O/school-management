import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is not set in environment');
    console.error('Run with: tsx --env-file .env.local scripts/seed.ts');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  const db = mongoose.connection.db!;

  const schoolSlug = 'demo-school';
  const existingSchool = await db.collection('schools').findOne({ slug: schoolSlug });
  if (existingSchool) {
    console.log(`School "${schoolSlug}" already exists, dropping its data...`);
    const schoolId = existingSchool._id.toString();
    const collections = ['users', 'students', 'classes', 'subjects', 'timetables', 'attendances', 'grades', 'feestructures', 'fees', 'reportcardtemplates'];
    for (const col of collections) {
      const result = await db.collection(col).deleteMany({ schoolId });
      if (result.deletedCount > 0) console.log(`  Cleared ${result.deletedCount} documents from ${col}`);
    }
    await db.collection('schools').deleteOne({ _id: existingSchool._id });
    console.log('  Deleted school document\n');
  }

  const now = new Date();
  const termStart = new Date('2025-09-01');
  const termEnd = new Date('2025-12-20');

  const schoolResult = await db.collection('schools').insertOne({
    name: 'Demo International School',
    slug: schoolSlug,
    type: 'BOTH',
    address: '123 Education Avenue, Learning City',
    contactEmail: 'admin@demoschool.edu',
    currency: 'NGN',
    academicYearConfig: {
      currentYear: '2025/2026',
      terms: [
        { name: 'Term 1', startDate: termStart, endDate: termEnd },
        { name: 'Term 2', startDate: new Date('2026-01-05'), endDate: new Date('2026-04-10') },
        { name: 'Term 3', startDate: new Date('2026-04-27'), endDate: new Date('2026-07-31') },
      ],
    },
    gradingConfig: {
      mode: 'LETTER',
      boundaries: [
        { label: 'A', min: 70, max: 100 },
        { label: 'B', min: 60, max: 69 },
        { label: 'C', min: 50, max: 59 },
        { label: 'D', min: 40, max: 49 },
        { label: 'F', min: 0, max: 39 },
      ],
    },
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
  const schoolId = schoolResult.insertedId.toString();
  console.log(`Created school: Demo International School (ID: ${schoolId})`);

  const adminPassword = 'Admin@123';
  const adminHash = await bcrypt.hash(adminPassword, SALT_ROUNDS);
  const adminResult = await db.collection('users').insertOne({
    schoolId,
    firstName: 'James',
    lastName: 'Admin',
    email: 'admin@demoschool.edu',
    passwordHash: adminHash,
    role: 'ADMIN',
    assignedClassIds: [],
    assignedSubjectIds: [],
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
  const adminId = adminResult.insertedId.toString();

  const teacherPassword = 'Teacher@123';
  const teacherHash = await bcrypt.hash(teacherPassword, SALT_ROUNDS);
  const teacherResult = await db.collection('users').insertOne({
    schoolId,
    firstName: 'Sarah',
    lastName: 'Teacher',
    email: 'teacher@demoschool.edu',
    passwordHash: teacherHash,
    role: 'TEACHER',
    assignedClassIds: [],
    assignedSubjectIds: [],
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
  const teacherId = teacherResult.insertedId.toString();

  console.log('\n--- Credentials ---');
  console.log(`  Admin:  admin@demoschool.edu / ${adminPassword}`);
  console.log(`  Teacher: teacher@demoschool.edu / ${teacherPassword}`);

  const classResult = await db.collection('classes').insertMany([
    { schoolId, name: 'Primary 5A', level: 'PRIMARY', academicYear: '2025/2026', teacherId, studentIds: [], createdAt: now, updatedAt: now },
    { schoolId, name: 'Primary 5B', level: 'PRIMARY', academicYear: '2025/2026', teacherId: null, studentIds: [], createdAt: now, updatedAt: now },
    { schoolId, name: 'JSS 1A', level: 'SECONDARY', academicYear: '2025/2026', teacherId, studentIds: [], createdAt: now, updatedAt: now },
    { schoolId, name: 'JSS 1B', level: 'SECONDARY', academicYear: '2025/2026', teacherId: null, studentIds: [], createdAt: now, updatedAt: now },
    { schoolId, name: 'SSS 1A', level: 'SECONDARY', academicYear: '2025/2026', teacherId: null, studentIds: [], createdAt: now, updatedAt: now },
  ]);
  const classIds = Object.values(classResult.insertedIds).map((id) => id.toString());
  console.log(`Created ${classIds.length} classes`);

  await db.collection('users').updateOne(
    { _id: new mongoose.Types.ObjectId(teacherId) },
    { $set: { assignedClassIds: [new mongoose.Types.ObjectId(classIds[0]), new mongoose.Types.ObjectId(classIds[2])] } }
  );

  const studentNames = [
    ['Alice', 'Johnson'], ['Bob', 'Smith'], ['Chioma', 'Okafor'], ['David', 'Williams'],
    ['Esther', 'Adebayo'], ['Felix', 'Martins'], ['Grace', 'Okonkwo'], ['Henry', 'Brown'],
    ['Ifeanyi', 'Nwosu'], ['Jane', 'Doe'], ['Kemi', 'Akinlade'], ['Lucas', 'Taylor'],
    ['Mary', 'James'], ['Ngozi', 'Eze'], ['Oluwaseun', 'Ogunlade'], ['Peter', 'Pan'],
    ['Queen', 'Udeh'], ['Richard', 'Roe'], ['Susan', 'Okoro'], ['Tunde', 'Bakare'],
    ['Uche', 'Ike'], ['Victor', 'Okafor'], ['Wumi', 'Adebisi'], ['Xavier', 'Nnadi'],
    ['Yemi', 'Alade'], ['Zainab', 'Bello'], ['Amara', 'Nwachukwu'], ['Benedict', 'Okeke'],
    ['Chidera', 'Onyema'], ['Daniel', 'Kalu'],
  ];

  const genders = ['MALE', 'FEMALE'] as const;
  const levels = ['PRIMARY', 'SECONDARY'] as const;

  const studentDocs = studentNames.map(([firstName, lastName], i) => ({
    schoolId,
    firstName,
    lastName,
    dateOfBirth: new Date(2008 + Math.floor(i / 6), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
    gender: genders[i % 2],
    classId: new mongoose.Types.ObjectId(classIds[i % classIds.length]),
    level: i < 10 ? 'PRIMARY' : 'SECONDARY',
    enrollmentDate: new Date(2025, 8, 1),
    status: 'ACTIVE',
    guardians: [
      { name: `Mr. ${lastName}`, relationship: 'Father', phone: `+234801${String(1000000 + i).slice(0, 7)}`, email: `mr.${lastName.toLowerCase()}@email.com` },
      { name: `Mrs. ${lastName}`, relationship: 'Mother', phone: `+234802${String(1000000 + i).slice(0, 7)}`, email: `mrs.${lastName.toLowerCase()}@email.com` },
    ],
    createdAt: now,
    updatedAt: now,
  }));

  const studentResult = await db.collection('students').insertMany(studentDocs);
  const studentIds = Object.values(studentResult.insertedIds).map((id) => id.toString());
  console.log(`Created ${studentIds.length} students`);

  const subjectsResult = await db.collection('subjects').insertMany([
    { schoolId, name: 'Mathematics', code: 'MATH', level: 'PRIMARY', isActive: true, createdAt: now, updatedAt: now },
    { schoolId, name: 'English Language', code: 'ENG', level: 'PRIMARY', isActive: true, createdAt: now, updatedAt: now },
    { schoolId, name: 'Basic Science', code: 'SCI', level: 'PRIMARY', isActive: true, createdAt: now, updatedAt: now },
    { schoolId, name: 'Mathematics', code: 'MATH', level: 'SECONDARY', isActive: true, createdAt: now, updatedAt: now },
    { schoolId, name: 'English Language', code: 'ENG', level: 'SECONDARY', isActive: true, createdAt: now, updatedAt: now },
    { schoolId, name: 'Physics', code: 'PHY', level: 'SECONDARY', isActive: true, createdAt: now, updatedAt: now },
    { schoolId, name: 'Chemistry', code: 'CHEM', level: 'SECONDARY', isActive: true, createdAt: now, updatedAt: now },
    { schoolId, name: 'Biology', code: 'BIO', level: 'SECONDARY', isActive: true, createdAt: now, updatedAt: now },
  ]);
  const subjectIds = Object.values(subjectsResult.insertedIds).map((id) => id.toString());
  console.log(`Created ${subjectIds.length} subjects`);

  const secondarySubjectIds = subjectIds.filter((_, i) => i >= 3);
  await db.collection('users').updateOne(
    { _id: new mongoose.Types.ObjectId(teacherId) },
    { $set: { assignedSubjectIds: secondarySubjectIds.map((id) => new mongoose.Types.ObjectId(id)) } }
  );

  await db.collection('feestructures').insertMany([
    { schoolId, name: 'Tuition Fee', amount: 150000, currency: 'NGN', applicableTo: 'ALL', classId: null, term: 'Term 1', academicYear: '2025/2026', isActive: true, createdAt: now, updatedAt: now },
    { schoolId, name: 'Sports Fee', amount: 25000, currency: 'NGN', applicableTo: 'ALL', classId: null, term: 'Term 1', academicYear: '2025/2026', isActive: true, createdAt: now, updatedAt: now },
    { schoolId, name: 'Science Lab Fee', amount: 35000, currency: 'NGN', applicableTo: 'CLASS', classId: new mongoose.Types.ObjectId(classIds[2]), term: 'Term 1', academicYear: '2025/2026', isActive: true, createdAt: now, updatedAt: now },
    { schoolId, name: 'Library Fee', amount: 15000, currency: 'NGN', applicableTo: 'ALL', classId: null, term: 'Term 1', academicYear: '2025/2026', isActive: true, createdAt: now, updatedAt: now },
  ]);
  console.log('Created 4 fee structures');

  console.log('\n--- Seed complete ---');
  console.log(`Sign in at http://demo-school.localhost:3000/auth/login\n`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
