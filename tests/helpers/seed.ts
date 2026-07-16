import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const SALT = bcrypt.genSaltSync(10);

export function objectId(hex?: string): mongoose.Types.ObjectId {
  return new mongoose.Types.ObjectId(hex);
}

export interface SeedSchool {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  type: 'PRIMARY' | 'SECONDARY' | 'BOTH';
  address: string;
  contactEmail: string;
  currency: string;
  academicYearConfig: {
    currentYear: string;
    terms: { name: string; startDate: Date; endDate: Date }[];
  };
  gradingConfig: {
    mode: 'PERCENTAGE' | 'LETTER';
    boundaries?: { label: string; min: number; max: number }[];
  };
  isActive: boolean;
  [key: string]: unknown;
}

export function seedSchool(overrides: Partial<SeedSchool> = {}): SeedSchool {
  return {
    _id: new mongoose.Types.ObjectId(),
    name: 'Sunshine Academy',
    slug: 'sunshine-academy',
    type: 'PRIMARY',
    address: '123 School St',
    contactEmail: 'info@sunshine.edu',
    currency: 'GBP',
    academicYearConfig: {
      currentYear: '2025/2026',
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
    ...overrides,
  };
}

export interface SeedUser {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  role: 'ADMIN' | 'TEACHER' | 'SUPER_ADMIN';
  assignedClassIds: mongoose.Types.ObjectId[];
  assignedSubjectIds: mongoose.Types.ObjectId[];
  notificationPreferences: {
    defaults: { inApp: boolean; email: boolean; sms: boolean };
    overrides: Record<string, { inApp: boolean; email: boolean; sms: boolean }>;
  };
  isActive: boolean;
  [key: string]: unknown;
}

export function seedAdmin(schoolId: mongoose.Types.ObjectId, overrides: Partial<SeedUser> = {}): SeedUser {
  return {
    _id: new mongoose.Types.ObjectId(),
    schoolId,
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@sunshine.edu',
    passwordHash: bcrypt.hashSync('password123', SALT),
    role: 'ADMIN',
    assignedClassIds: [],
    assignedSubjectIds: [],
    notificationPreferences: {
      defaults: { inApp: true, email: true, sms: false },
      overrides: {},
    },
    isActive: true,
    ...overrides,
  };
}

export function seedTeacher(schoolId: mongoose.Types.ObjectId, overrides: Partial<SeedUser> = {}): SeedUser {
  return {
    _id: new mongoose.Types.ObjectId(),
    schoolId,
    firstName: 'Teacher',
    lastName: 'User',
    email: 'teacher@sunshine.edu',
    passwordHash: bcrypt.hashSync('password123', SALT),
    role: 'TEACHER',
    assignedClassIds: [],
    assignedSubjectIds: [],
    notificationPreferences: {
      defaults: { inApp: true, email: true, sms: false },
      overrides: {},
    },
    isActive: true,
    ...overrides,
  };
}

export interface SeedClass {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  name: string;
  level: 'PRIMARY' | 'SECONDARY';
  academicYear: string;
  teacherId: mongoose.Types.ObjectId | null;
  studentIds: mongoose.Types.ObjectId[];
  [key: string]: unknown;
}

export function seedClass(schoolId: mongoose.Types.ObjectId, overrides: Partial<SeedClass> = {}): SeedClass {
  return {
    _id: new mongoose.Types.ObjectId(),
    schoolId,
    name: 'Year 7A',
    level: 'PRIMARY',
    academicYear: '2025/2026',
    teacherId: null,
    studentIds: [],
    ...overrides,
  };
}

export interface SeedStudent {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  level: 'PRIMARY' | 'SECONDARY';
  classId: mongoose.Types.ObjectId;
  enrollmentDate: Date;
  status: 'ACTIVE' | 'WITHDRAWN' | 'GRADUATED';
  guardians: { name: string; relationship: string; phone: string; email: string }[];
  [key: string]: unknown;
}

export function seedStudent(
  schoolId: mongoose.Types.ObjectId,
  classId: mongoose.Types.ObjectId,
  overrides: Partial<SeedStudent> = {},
): SeedStudent {
  return {
    _id: new mongoose.Types.ObjectId(),
    schoolId,
    firstName: 'John',
    lastName: 'Doe',
    dateOfBirth: new Date('2010-05-15'),
    gender: 'MALE',
    level: 'PRIMARY',
    classId,
    enrollmentDate: new Date('2025-09-01'),
    status: 'ACTIVE',
    guardians: [
      { name: 'Jane Doe', relationship: 'Mother', phone: '+2348012345678', email: 'jane@email.com' },
    ],
    ...overrides,
  };
}

export interface SeedSubject {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  name: string;
  code: string;
  level: 'PRIMARY' | 'SECONDARY';
  isActive: boolean;
  [key: string]: unknown;
}

export function seedSubject(schoolId: mongoose.Types.ObjectId, overrides: Partial<SeedSubject> = {}): SeedSubject {
  return {
    _id: new mongoose.Types.ObjectId(),
    schoolId,
    name: 'Mathematics',
    code: 'MATH',
    level: 'PRIMARY',
    isActive: true,
    ...overrides,
  };
}

export interface SeedAttendance {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  classId: mongoose.Types.ObjectId;
  date: Date;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  recordedBy: mongoose.Types.ObjectId;
  note?: string;
  [key: string]: unknown;
}

export function seedAttendance(
  schoolId: mongoose.Types.ObjectId,
  studentId: mongoose.Types.ObjectId,
  classId: mongoose.Types.ObjectId,
  recordedBy: mongoose.Types.ObjectId,
  overrides: Partial<SeedAttendance> = {},
): SeedAttendance {
  return {
    _id: new mongoose.Types.ObjectId(),
    schoolId,
    studentId,
    classId,
    date: new Date('2025-09-15'),
    status: 'PRESENT',
    recordedBy,
    note: '',
    ...overrides,
  };
}

export interface SeedGrade {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  subjectId: mongoose.Types.ObjectId;
  classId: mongoose.Types.ObjectId;
  term: string;
  academicYear: string;
  score: number;
  maxScore: number;
  gradedBy: mongoose.Types.ObjectId;
  [key: string]: unknown;
}

export function seedGrade(
  schoolId: mongoose.Types.ObjectId,
  studentId: mongoose.Types.ObjectId,
  subjectId: mongoose.Types.ObjectId,
  classId: mongoose.Types.ObjectId,
  gradedBy: mongoose.Types.ObjectId,
  overrides: Partial<SeedGrade> = {},
): SeedGrade {
  return {
    _id: new mongoose.Types.ObjectId(),
    schoolId,
    studentId,
    subjectId,
    classId,
    term: 'Term 1',
    academicYear: '2025/2026',
    score: 85,
    maxScore: 100,
    gradedBy,
    ...overrides,
  };
}

export interface SeedFeeStructure {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  name: string;
  amount: number;
  currency: string;
  applicableTo: 'ALL' | 'CLASS';
  classId: mongoose.Types.ObjectId | null;
  term: string;
  academicYear: string;
  isActive: boolean;
}

export function seedFeeStructure(schoolId: mongoose.Types.ObjectId, overrides: Partial<SeedFeeStructure> = {}): SeedFeeStructure {
  return {
    _id: new mongoose.Types.ObjectId(),
    schoolId,
    name: 'Tuition Fee',
    amount: 50000,
    currency: 'GBP',
    applicableTo: 'ALL',
    classId: null,
    term: 'Term 1',
    academicYear: '2025/2026',
    isActive: true,
    ...overrides,
  };
}

export interface SeedFee {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  feeStructureId: mongoose.Types.ObjectId;
  description: string;
  amount: number;
  currency: string;
  dueDate: Date;
  status: 'UNPAID' | 'PARTIAL' | 'PAID';
  term: string;
  academicYear: string;
  payments: { amount: number; paidAt: Date; recordedBy: mongoose.Types.ObjectId }[];
}

export function seedFee(
  schoolId: mongoose.Types.ObjectId,
  studentId: mongoose.Types.ObjectId,
  feeStructureId: mongoose.Types.ObjectId,
  recordedBy: mongoose.Types.ObjectId,
  overrides: Partial<SeedFee> = {},
): SeedFee {
  return {
    _id: new mongoose.Types.ObjectId(),
    schoolId,
    studentId,
    feeStructureId,
    description: 'Tuition Fee - Term 1',
    amount: 50000,
    currency: 'GBP',
    dueDate: new Date('2025-10-01'),
    status: 'UNPAID',
    term: 'Term 1',
    academicYear: '2025/2026',
    payments: [],
    ...overrides,
  };
}

export async function insertDocuments(collection: string, docs: Record<string, unknown>[]): Promise<void> {
  if (docs.length === 0) return;
  await mongoose.connection.collection(collection).insertMany(docs);
}

export async function seedSchoolAndDefaults(): Promise<{
  school: SeedSchool;
  admin: SeedUser;
  teacher: SeedUser;
  classObj: SeedClass;
  student: SeedStudent;
  subject: SeedSubject;
}> {
  const school = seedSchool();
  await insertDocuments('schools', [school]);

  const admin = seedAdmin(school._id, { email: 'admin@test.edu' });
  const teacher = seedTeacher(school._id, { email: 'teacher@test.edu' });
  await insertDocuments('users', [admin, teacher]);

  const classObj = seedClass(school._id);
  await insertDocuments('classes', [classObj]);

  const student = seedStudent(school._id, classObj._id);
  await insertDocuments('students', [student]);

  const subject = seedSubject(school._id);
  await insertDocuments('subjects', [subject]);

  return { school, admin, teacher, classObj, student, subject };
}

export async function seedGrades(
  schoolId: mongoose.Types.ObjectId,
  studentId: mongoose.Types.ObjectId,
  subjectIds: mongoose.Types.ObjectId[],
  classId: mongoose.Types.ObjectId,
  gradedBy: mongoose.Types.ObjectId,
): Promise<SeedGrade[]> {
  const grades = subjectIds.map((subjectId) =>
    seedGrade(schoolId, studentId, subjectId, classId, gradedBy, {
      score: Math.floor(Math.random() * 41) + 40,
    })
  );
  await insertDocuments('grades', grades);
  return grades;
}
