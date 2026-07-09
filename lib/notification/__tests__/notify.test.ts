import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}));

vi.mock('../channels/in-app', () => ({
  inAppChannel: { name: 'inApp', send: vi.fn() },
}));
vi.mock('../channels/email', () => ({
  emailChannel: { name: 'email', send: vi.fn() },
}));
vi.mock('../channels/sms', () => ({
  smsChannel: { name: 'sms', send: vi.fn() },
}));

import { logger } from '@/lib/logger';
import { notify } from '../notify';
import type { NotifyOptions } from '../types';
import { inAppChannel } from '../channels/in-app';
import { emailChannel } from '../channels/email';
import { smsChannel } from '../channels/sms';

const baseOptions: NotifyOptions = {
  schoolId: 'school1',
  type: 'PAYMENT_RECEIVED',
  title: 'Payment Received',
  message: 'A payment has been recorded.',
  recipients: [
    {
      userId: 'user1',
      email: 'user@school.com',
      phone: '+2348012345678',
    },
  ],
  email: {
    subject: 'Payment Confirmation',
    html: '<p>Thank you for your payment.</p>',
  },
  sms: {
    message: 'Your payment was received.',
  },
};

type MockSendFn = ReturnType<typeof vi.fn>;

describe('notify()', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function inAppSend(): MockSendFn {
    return vi.mocked(inAppChannel.send);
  }

  function emailSend(): MockSendFn {
    return vi.mocked(emailChannel.send);
  }

  function smsSend(): MockSendFn {
    return vi.mocked(smsChannel.send);
  }

  it('calls in-app channel send by default', async () => {
    await notify(baseOptions);
    expect(inAppSend()).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user1' }),
      expect.objectContaining({ type: 'PAYMENT_RECEIVED' })
    );
  });

  it('calls email channel send when email payload is provided', async () => {
    await notify(baseOptions);
    expect(emailSend()).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user1' }),
      expect.objectContaining({ email: expect.objectContaining({ subject: 'Payment Confirmation' }) })
    );
  });

  it('calls SMS channel send when SMS is opted in and payload provided', async () => {
    await notify({
      ...baseOptions,
      recipients: [{ ...baseOptions.recipients[0], preferences: { sms: true } }],
    });
    expect(smsSend()).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user1' }),
      expect.objectContaining({ sms: expect.objectContaining({ message: 'Your payment was received.' }) })
    );
  });

  it('skips email channel when no email payload', async () => {
    const { email: _, ...noEmail } = baseOptions;
    void _;
    await notify(noEmail as NotifyOptions);
    expect(emailSend()).not.toHaveBeenCalled();
  });

  it('skips SMS when no sms payload even if opted in', async () => {
    await notify({
      ...baseOptions,
      sms: undefined,
      recipients: [{ ...baseOptions.recipients[0], preferences: { sms: true } }],
    });
    expect(smsSend()).not.toHaveBeenCalled();
  });

  it('respects recipient preferences — disables in-app', async () => {
    await notify({
      ...baseOptions,
      recipients: [{ ...baseOptions.recipients[0], preferences: { inApp: false } }],
    });
    expect(inAppSend()).not.toHaveBeenCalled();
  });

  it('respects recipient preferences — disables email', async () => {
    await notify({
      ...baseOptions,
      recipients: [{ ...baseOptions.recipients[0], preferences: { email: false } }],
    });
    expect(emailSend()).not.toHaveBeenCalled();
  });

  it('respects recipient preferences — disables SMS', async () => {
    await notify({
      ...baseOptions,
      recipients: [{ ...baseOptions.recipients[0], preferences: { sms: false } }],
    });
    expect(smsSend()).not.toHaveBeenCalled();
  });

  it('handles multiple recipients', async () => {
    const recipients = [
      { userId: 'user1', email: 'a@school.com', phone: '+2348012345678' },
      { userId: 'user2', email: 'b@school.com', phone: '+2348098765432' },
    ];
    await notify({ ...baseOptions, recipients });
    expect(inAppSend()).toHaveBeenCalledTimes(2);
    expect(emailSend()).toHaveBeenCalledTimes(2);
  });

  it('handles channel send errors gracefully (logs, does not throw)', async () => {
    const send = vi.mocked(inAppChannel.send);
    send.mockRejectedValueOnce(new Error('In-app channel down'));

    await expect(notify(baseOptions)).resolves.toBeUndefined();

    expect(logger.error).toHaveBeenCalledWith(
      'notification',
      expect.stringContaining('Channel inApp failed'),
      expect.any(Error)
    );
  });

  it('defaults in-app and email to true, SMS to false when no preferences set', async () => {
    await notify({
      ...baseOptions,
      sms: undefined,
      recipients: [{ userId: 'user1', email: 'a@school.com', phone: '+2348012345678' }],
    });
    expect(inAppSend()).toHaveBeenCalled();
    expect(emailSend()).toHaveBeenCalled();
    expect(smsSend()).not.toHaveBeenCalled();
  });
});
