import { ObjectId } from 'mongodb';

export function createSchoolId(): ObjectId {
  return new ObjectId();
}

export function createUserId(): ObjectId {
  return new ObjectId();
}

export function createStudentId(): ObjectId {
  return new ObjectId();
}

export function createClassId(): ObjectId {
  return new ObjectId();
}

export function createSubjectId(): ObjectId {
  return new ObjectId();
}

export function getTestEmail(): string {
  return `test-${Date.now()}@example.com`;
}

export function getTestSchoolSlug(): string {
  return `test-school-${Date.now()}`;
}

export const VALID_STUDENT = {
  firstName: 'John',
  lastName: 'Doe',
  dateOfBirth: '2010-05-15',
  gender: 'MALE',
  enrollmentDate: '2025-09-01',
  guardians: [
    {
      name: 'Jane Doe',
      relationship: 'Mother',
      phone: '+1234567890',
      email: 'jane@example.com',
    },
  ],
};

export const VALID_CLASS = {
  name: 'Year 7A',
  level: 'Year 7',
  academicYear: '2025/2026',
};

export const VALID_SUBJECT = {
  name: 'Mathematics',
  code: 'MATH',
  level: 'Year 7',
};

export const VALID_GRADE = {
  score: 85,
  maxScore: 100,
  term: 'Term 1',
  academicYear: '2025/2026',
};

export const VALID_ATTENDANCE = {
  date: '2025-09-15',
  status: 'PRESENT' as const,
};

export const INVALID_INPUTS = {
  missingField: { firstName: 'John' },
  invalidEmail: { email: 'not-an-email' },
  invalidDate: { dateOfBirth: 'not-a-date' },
  emptyName: { firstName: '' },
};
