export type SchoolLevel = 'PRIMARY' | 'SECONDARY';
export type StudentGender = 'MALE' | 'FEMALE' | 'OTHER';
export type StudentStatus = 'ACTIVE' | 'WITHDRAWN' | 'GRADUATED';

export interface Guardian {
  name: string;
  relationship: string;
  phone: string;
  email: string;
}

export interface IStudent {
  _id: string;
  schoolId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  gender: StudentGender;
  level: SchoolLevel;
  classId: string;
  enrollmentDate: Date;
  studentNumber?: string;
  photoData?: string;
  status: StudentStatus;
  guardians: Guardian[];
  createdAt: Date;
  updatedAt: Date;
}
