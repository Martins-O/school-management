import type { SchoolLevel } from './student';

/** A subject can target one stream, or both streams. */
export type SubjectLevel = SchoolLevel | 'BOTH';

export interface ISubject {
  _id: string;
  schoolId: string;
  name: string;
  code: string;
  level: SubjectLevel;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
