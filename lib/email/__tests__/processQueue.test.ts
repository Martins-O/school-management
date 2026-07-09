import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockFind = vi.hoisted(() => vi.fn());
const mockCreateTransporter = vi.hoisted(() => vi.fn());
const mockLogger = vi.hoisted(() => ({ error: vi.fn(), warn: vi.fn(), info: vi.fn() }));

vi.mock('@/lib/db/connect', () => ({ default: vi.fn() }));
vi.mock('@/lib/logger', () => ({ logger: mockLogger }));
vi.mock('@/lib/models/EmailQueue', () => ({ default: { find: mockFind } }));
vi.mock('@/lib/email/transporter', () => ({
  createTransporter: mockCreateTransporter,
  getSystemFromAddress: () => '"System" <noreply@school.com>',
}));

import { processEmailQueue } from '../processQueue';

function makeQueryMock(emails: Record<string, unknown>[]) {
  return {
    sort: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(emails),
  };
}

function makePendingEmail(overrides: Record<string, unknown> = {}) {
  const save = vi.fn().mockResolvedValue(undefined);
  return {
    _id: 'email1',
    schoolId: 'school1',
    from: '"Sunshine Academy" <noreply@school.com>',
    to: ['parent@school.com'],
    subject: 'Fee Reminder',
    html: '<p>Fee due</p>',
    text: 'Fee due',
    status: 'PENDING' as const,
    scheduledAt: new Date(),
    retryCount: 0,
    maxRetries: 3,
    error: null,
    sentAt: null,
    save,
    ...overrides,
  };
}

describe('processEmailQueue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns skipped=true when SMTP is not configured', async () => {
    mockCreateTransporter.mockReturnValueOnce(null);

    const result = await processEmailQueue();
    expect(result).toEqual({ processed: 0, skipped: true });
    expect(mockLogger.warn).toHaveBeenCalledWith('email', 'SMTP not configured — skipping email queue');
  });

  it('returns processed=0 when no pending emails', async () => {
    mockCreateTransporter.mockReturnValue({ sendMail: vi.fn() });
    mockFind.mockReturnValue(makeQueryMock([]));

    const result = await processEmailQueue();
    expect(result).toEqual({ processed: 0 });
  });

  it('sends pending emails and marks them SENT', async () => {
    const sendMail = vi.fn().mockResolvedValueOnce(true);
    mockCreateTransporter.mockReturnValue({ sendMail });
    const email = makePendingEmail();
    mockFind.mockReturnValue(makeQueryMock([email]));

    const result = await processEmailQueue();
    expect(result).toEqual({ processed: 1, sent: 1, failed: 0 });
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: '"Sunshine Academy" <noreply@school.com>',
        to: 'parent@school.com',
        subject: 'Fee Reminder',
      })
    );
    expect(email.save).toHaveBeenCalled();
  });

  it('increments retryCount on failure and marks FAILED after max retries', async () => {
    const sendMail = vi.fn().mockRejectedValueOnce(new Error('SMTP timeout'));
    mockCreateTransporter.mockReturnValue({ sendMail });
    const email = makePendingEmail({ retryCount: 2, maxRetries: 3 });
    mockFind.mockReturnValue(makeQueryMock([email]));

    const result = await processEmailQueue();
    expect(result).toEqual({ processed: 1, sent: 0, failed: 1 });
    expect(email.retryCount).toBe(3);
    expect(email.status).toBe('FAILED');
    expect(email.error).toBe('SMTP timeout');
    expect(mockLogger.error).toHaveBeenCalledWith('email', 'Failed to send email', expect.any(Object));
  });

  it('keeps email PENDING if retries remain', async () => {
    const sendMail = vi.fn().mockRejectedValueOnce(new Error('Temporary error'));
    mockCreateTransporter.mockReturnValue({ sendMail });
    const email = makePendingEmail({ retryCount: 0, maxRetries: 3 });
    mockFind.mockReturnValue(makeQueryMock([email]));

    const result = await processEmailQueue();
    expect(result).toEqual({ processed: 1, sent: 0, failed: 1 });
    expect(email.retryCount).toBe(1);
    expect(email.status).toBe('PENDING');
  });

  it('processes up to BATCH_SIZE emails', async () => {
    const sendMail = vi.fn().mockResolvedValue(true);
    mockCreateTransporter.mockReturnValue({ sendMail });
    const emails = Array.from({ length: 25 }, (_, i) =>
      makePendingEmail({ _id: `email${i}`, save: vi.fn() })
    );
    mockFind.mockReturnValue(makeQueryMock(emails.slice(0, 20)));

    const result = await processEmailQueue();
    expect(result.processed).toBe(20);
  });

  it('queries only emails scheduledAt <= now', async () => {
    mockCreateTransporter.mockReturnValue({ sendMail: vi.fn() });
    const queryMock = makeQueryMock([]);
    mockFind.mockReturnValue(queryMock);

    await processEmailQueue();

    expect(mockFind).toHaveBeenCalledWith({
      status: 'PENDING',
      scheduledAt: { $lte: expect.any(Date) },
    });
  });
});
