import mongoose, { Schema, Document } from 'mongoose';
import type { INotification, NotificationType } from '@/types/notification';

export interface NotificationDocument extends Omit<INotification, '_id' | 'createdAt'>, Document {}

const NotificationSchema = new Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        'FEE_OVERDUE', 'FEE_REMINDER', 'PAYMENT_RECEIVED',
        'STUDENT_ENROLLED', 'STUDENT_WITHDRAWN', 'STAFF_CREATED',
        'GRADE_ENTERED', 'REPORT_CARD_READY', 'LOW_ATTENDANCE',
        'CLASS_REMINDER', 'WELCOME', 'PASSWORD_RESET',
      ] satisfies NotificationType[],
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    data: { type: Schema.Types.Mixed, default: {} },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

NotificationSchema.index({ schoolId: 1, recipientId: 1, createdAt: -1 });
NotificationSchema.index({ schoolId: 1, recipientId: 1, isRead: 1 });

const Notification =
  (mongoose.models.Notification as mongoose.Model<NotificationDocument>) ||
  mongoose.model<NotificationDocument>('Notification', NotificationSchema);

export default Notification;
