import { logger } from '@/lib/logger';
import type { SMSProvider, SMSResult } from './provider';

const AT_BASE = 'https://api.africastalking.com/version1';

function getApiKey(): string | null {
  return process.env.AT_API_KEY || null;
}

export const africastalkingProvider: SMSProvider = {
  name: 'africastalking',

  async send(to: string, message: string): Promise<SMSResult> {
    const username = process.env.AT_USERNAME;
    const apiKey = getApiKey();
    if (!username || !apiKey) {
      return { success: false, provider: 'africastalking', error: 'AfricasTalking not configured' };
    }

    try {
      const params: Record<string, string> = {
        username,
        to,
        message,
      };
      const from = process.env.AT_FROM;
      if (from) params.from = from;

      const body = new URLSearchParams(params);
      const res = await fetch(`${AT_BASE}/messaging`, {
        method: 'POST',
        headers: {
          apiKey,
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: body.toString(),
      });

      const data = await res.json() as Record<string, unknown>;
      const smsData = data?.SMSMessageData as Record<string, unknown> | undefined;

      if (!res.ok) {
        const errMsg = (smsData?.message as string) || 'Unknown AfricasTalking error';
        return { success: false, provider: 'africastalking', error: errMsg };
      }

      const recipients = smsData?.Recipients as Array<Record<string, unknown>> | undefined;
      const firstRecipient = recipients?.[0];

      return {
        success: firstRecipient?.status === 'Success',
        provider: 'africastalking',
        messageId: (firstRecipient?.messageId as string) || undefined,
        error: firstRecipient?.status !== 'Success' ? (firstRecipient?.failureReason as string) : undefined,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AfricasTalking request failed';
      logger.error('sms', 'AfricasTalking send failed', { to, error: msg });
      return { success: false, provider: 'africastalking', error: msg };
    }
  },
};
