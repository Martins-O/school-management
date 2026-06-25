import connectDB from '@/lib/db/connect';
import Notification from '@/lib/models/Notification';
import type { NotificationType } from '@/types/notification';

export async function createNotification(params: {
  schoolId: string;
  recipientId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
}) {
  await connectDB();
  return Notification.create({
    schoolId: params.schoolId,
    recipientId: params.recipientId,
    type: params.type,
    title: params.title,
    message: params.message,
    data: params.data ?? {},
    isRead: false,
  });
}

export function buildLoginUrl(slug: string): string {
  const domain = process.env.NEXT_PUBLIC_APP_DOMAIN || 'localhost:3000';
  return `${slug}.${domain}/auth/login`;
}
