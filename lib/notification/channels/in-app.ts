import { createNotification } from '@/lib/email/notificationHelpers';
import type { NotificationChannel, NotifyRecipient, NotifyOptions } from '../types';

export const inAppChannel: NotificationChannel = {
  name: 'inApp',

  async send(recipient: NotifyRecipient, options: NotifyOptions): Promise<void> {
    if (recipient.preferences?.inApp === false) return;

    await createNotification({
      schoolId: options.schoolId,
      recipientId: recipient.userId,
      type: options.type,
      title: options.title,
      message: options.message,
      data: options.data,
    });
  },
};
