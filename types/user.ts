export type UserRole = 'ADMIN' | 'TEACHER' | 'SUPER_ADMIN';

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
  updatedAt: Date;
}
