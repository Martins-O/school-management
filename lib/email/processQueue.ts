import connectDB from '@/lib/db/connect';
import EmailQueue from '@/lib/models/EmailQueue';
import { logger } from '@/lib/logger';
import { createTransporter, getSystemFromAddress } from './transporter';

const BATCH_SIZE = 20;

export async function processEmailQueue() {
  await connectDB();

  const transporter = createTransporter();

  if (!transporter) {
    logger.warn('email', 'SMTP not configured — skipping email queue');
    return { processed: 0, skipped: true };
  }

  const pending = await EmailQueue.find({
    status: 'PENDING',
    scheduledAt: { $lte: new Date() },
  })
    .sort({ scheduledAt: 1 })
    .limit(BATCH_SIZE);

  if (pending.length === 0) return { processed: 0 };

  let sentCount = 0;
  let failedCount = 0;

  for (const item of pending) {
    try {
      await transporter.sendMail({
        from: item.from || getSystemFromAddress(),
        to: item.to.join(', '),
        subject: item.subject,
        html: item.html,
        text: item.text,
      });
      item.status = 'SENT';
      item.sentAt = new Date();
      await item.save();
      sentCount++;
    } catch (err) {
      item.retryCount = (item.retryCount || 0) + 1;
      item.error = err instanceof Error ? err.message : 'Unknown error';

      if (item.retryCount >= (item.maxRetries || 3)) {
        item.status = 'FAILED';
      }

      await item.save();
      failedCount++;
      logger.error('email', 'Failed to send email', { emailId: item._id, error: item.error, retry: item.retryCount });
    }
  }

  return { processed: pending.length, sent: sentCount, failed: failedCount };
}
