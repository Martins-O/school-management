import { logger } from '@/lib/logger';
import { twilioProvider } from './twilio';
import { africastalkingProvider } from './africastalking';
import { isPhoneNumber } from './provider';
import type { SMSProvider, SMSResult } from './provider';

function getConfiguredProviders(): SMSProvider[] {
  const providers: SMSProvider[] = [];

  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER) {
    providers.push(twilioProvider);
  }

  if (process.env.AT_API_KEY && process.env.AT_USERNAME) {
    providers.push(africastalkingProvider);
  }

  return providers;
}

export async function sendSms(to: string, message: string): Promise<SMSResult> {
  const providers = getConfiguredProviders();

  if (providers.length === 0) {
    logger.warn('sms', 'No SMS providers configured — skipping send');
    return { success: false, provider: 'none', error: 'No SMS providers configured' };
  }

  if (!isPhoneNumber(to)) {
    return { success: false, provider: 'none', error: `Invalid phone number: ${to}` };
  }

  for (const provider of providers) {
    const result = await provider.send(to, message);
    if (result.success) return result;

    logger.warn('sms', `Provider ${provider.name} failed, trying next`, {
      to,
      error: result.error,
    });
  }

  return {
    success: false,
    provider: providers.map((p) => p.name).join(','),
    error: 'All SMS providers failed',
  };
}
