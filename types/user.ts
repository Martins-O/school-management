export type UserRole = 'ADMIN' | 'TEACHER';

export interface IUser {
  _id: string;
  schoolId: string;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  assignedClassIds: string[];
  assignedSubjectIds: string[];
  isActive: boolean;
  createdAt: Date;
}
