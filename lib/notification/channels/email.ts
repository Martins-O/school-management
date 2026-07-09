import connectDB from '@/lib/db/connect';
import School from '@/lib/models/School';
import { queueEmail } from '@/lib/email/sendEmail';
import type { NotificationChannel, NotifyRecipient, NotifyOptions } from '../types';

const schoolNameCache = new Map<string, string>();

async function getSchoolName(schoolId: string): Promise<string> {
  const cached = schoolNameCache.get(schoolId);
  if (cached) return cached;

  await connectDB();
  const school = await School.findById(schoolId).select('name').lean();
  if (!school) return 'School';

  const name = (school as unknown as Record<string, unknown>).name as string;
  schoolNameCache.set(schoolId, name);
  return name;
}

export const emailChannel: NotificationChannel = {
  name: 'email',

  async send(recipient: NotifyRecipient, options: NotifyOptions): Promise<void> {
    if (recipient.preferences?.email === false) return;
    if (!recipient.email) return;
    if (!options.email) return;

    const schoolName = await getSchoolName(options.schoolId);
    const systemAddress = process.env.EMAIL_FROM_ADDRESS || 'noreply@schoolmanagement.com';
    const from = `"${schoolName}" <${systemAddress}>`;

    await queueEmail({
      schoolId: options.schoolId,
      to: [recipient.email],
      from,
      subject: options.email.subject,
      html: options.email.html,
      text: options.email.text,
    });
  },
};
