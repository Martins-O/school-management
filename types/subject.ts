import type { SchoolLevel } from './student';

export interface ISubject {
  _id: string;
  schoolId: string;
  name: string;
  code: string;
  level: SchoolLevel;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
