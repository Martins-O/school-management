import connectDB from '@/lib/db/connect';
import EmailQueue from '@/lib/models/EmailQueue';

export async function queueEmail(params: {
  schoolId: string;
  to: string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  scheduledAt?: Date;
}) {
  await connectDB();
  return EmailQueue.create({
    schoolId: params.schoolId,
    from: params.from,
    to: params.to,
    subject: params.subject,
    html: params.html,
    text: params.text,
    status: 'PENDING',
    scheduledAt: params.scheduledAt ?? new Date(),
  });
}
