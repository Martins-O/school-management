import { logger } from '@/lib/logger';
import type { SMSProvider, SMSResult } from './provider';

const TWILIO_BASE = 'https://api.twilio.com/2010-04-01';

function getAuthHeader(): string | null {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) return null;
  return 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64');
}

export const twilioProvider: SMSProvider = {
  name: 'twilio',

  async send(to: string, message: string): Promise<SMSResult> {
    const from = process.env.TWILIO_FROM_NUMBER;
    const auth = getAuthHeader();
    if (!auth || !from) {
      return { success: false, provider: 'twilio', error: 'Twilio not configured' };
    }

    try {
      const body = new URLSearchParams({ To: to, From: from, Body: message });
      const res = await fetch(`${TWILIO_BASE}/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: auth,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      const data = await res.json() as Record<string, unknown>;

      if (!res.ok) {
        const errMsg = (data?.message as string) || (data?.code as string) || 'Unknown Twilio error';
        return { success: false, provider: 'twilio', error: errMsg };
      }

      return {
        success: true,
        provider: 'twilio',
        messageId: (data?.sid as string) || undefined,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Twilio request failed';
      logger.error('sms', 'Twilio send failed', { to, error: msg });
      return { success: false, provider: 'twilio', error: msg };
    }
  },
};
