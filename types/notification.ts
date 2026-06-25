export type NotificationType =
  | 'FEE_OVERDUE'
  | 'FEE_REMINDER'
  | 'PAYMENT_RECEIVED'
  | 'STUDENT_ENROLLED'
  | 'STUDENT_WITHDRAWN'
  | 'STAFF_CREATED'
  | 'GRADE_ENTERED'
  | 'REPORT_CARD_READY'
  | 'LOW_ATTENDANCE'
  | 'CLASS_REMINDER'
  | 'WELCOME'
  | 'PASSWORD_RESET';

export interface INotification {
  _id: string;
  schoolId: string;
  recipientId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IEmailQueue {
  _id: string;
  schoolId: string;
  from?: string;  // constructed as "School Name" <noreply@address.com>
  to: string[];
  subject: string;
  html: string;
  text?: string;
  status: 'PENDING' | 'SENT' | 'FAILED';
  error?: string;
  retryCount: number;
  maxRetries: number;
  scheduledAt: Date;
  sentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITimetableReminder {
  _id: string;
  timetableEntryId: string;
  teacherId: string;
  schoolId: string;
  reminderTime: Date;
  method: 'IN_APP' | 'EMAIL';
  createdAt: Date;
  updatedAt: Date;
}
