import { logger } from '@/lib/logger';
import type { NotifyOptions } from './types';
import { inAppChannel } from './channels/in-app';
import { emailChannel } from './channels/email';
import { smsChannel } from './channels/sms';
import { processEmailQueue } from '@/lib/email/processQueue';

const channels = [inAppChannel, emailChannel, smsChannel];

function resolvePreferences(recipient: NotifyOptions['recipients'][number]) {
  return {
    inApp: recipient.preferences?.inApp ?? true,
    email: recipient.preferences?.email ?? true,
    sms: recipient.preferences?.sms ?? false,
  };
}

function hasPayload(channelName: string, options: NotifyOptions): boolean {
  if (channelName === 'inApp') return true;
  if (channelName === 'email') return !!options.email;
  if (channelName === 'sms') return !!options.sms;
  return false;
}

export async function notify(options: NotifyOptions): Promise<void> {
  const results = await Promise.allSettled(
    options.recipients.map(async (recipient) => {
      const prefs = resolvePreferences(recipient);

      await Promise.allSettled(
        channels.map(async (channel) => {
          const enabled = prefs[channel.name as keyof typeof prefs];
          if (!enabled) return;
          if (!hasPayload(channel.name, options)) return;

          try {
            await channel.send(recipient, options);
          } catch (err) {
            logger.error(
              'notification',
              `Channel ${channel.name} failed for recipient ${recipient.userId}`,
              err
            );
          }
        })
      );
    })
  );

  for (const result of results) {
    if (result.status === 'rejected') {
      logger.error('notification', 'Recipient processing failed', result.reason);
    }
  }

  try {
    await processEmailQueue();
  } catch (err) {
    logger.error('notification', 'Email queue processing failed', err);
  }
}
