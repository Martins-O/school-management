import type { NotificationType } from '@/types/notification';

export interface NotifyRecipient {
  userId: string;
  email?: string;
  phone?: string;
  preferences?: {
    inApp?: boolean;
    email?: boolean;
    sms?: boolean;
  };
}

export interface NotifyOptions {
  schoolId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  recipients: NotifyRecipient[];
  email?: {
    subject: string;
    html: string;
    text?: string;
  };
  sms?: {
    message: string;
  };
}

export interface NotificationChannel {
  name: string;
  send(recipient: NotifyRecipient, options: NotifyOptions): Promise<void>;
}
