import type { NotificationType } from '@/types/notification';

export type UserRole = 'ADMIN' | 'TEACHER' | 'SUPER_ADMIN';

export interface NotificationChannelPrefs {
  inApp: boolean;
  email: boolean;
  sms: boolean;
}

export interface UserNotificationPreferences {
  defaults: NotificationChannelPrefs;
  overrides: Partial<Record<NotificationType, Partial<NotificationChannelPrefs>>>;
}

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
  notificationPreferences: UserNotificationPreferences;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
