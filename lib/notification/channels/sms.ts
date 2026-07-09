import { logger } from '@/lib/logger';
import { sendSms } from '@/lib/sms';
import type { NotificationChannel, NotifyRecipient, NotifyOptions } from '../types';

export const smsChannel: NotificationChannel = {
  name: 'sms',

  async send(recipient: NotifyRecipient, options: NotifyOptions): Promise<void> {
    if (recipient.preferences?.sms === false) return;
    if (!recipient.phone) return;
    if (!options.sms) return;

    const result = await sendSms(recipient.phone, options.sms.message);

    if (!result.success) {
      logger.warn('notification', `SMS send failed for ${recipient.userId}`, {
        provider: result.provider,
        error: result.error,
      });
    }
  },
};
