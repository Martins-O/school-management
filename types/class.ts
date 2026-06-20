import type { SchoolLevel } from './student';

export interface IClass {
  _id: string;
  schoolId: string;
  name: string;
  level: SchoolLevel;
  academicYear: string;
  teacherId: string;
  studentIds: string[];
  createdAt: Date;
  updatedAt: Date;
}
