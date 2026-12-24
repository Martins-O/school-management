import mongoose, { Schema, Document } from 'mongoose';
import type { IEmailQueue } from '@/types/notification';

export interface EmailQueueDocument extends Omit<IEmailQueue, '_id' | 'createdAt'>, Document {}

const EmailQueueSchema = new Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    from: { type: String },
    to: { type: [String], required: true },
    subject: { type: String, required: true },
    html: { type: String, required: true },
    text: { type: String },
    status: {
      type: String,
      required: true,
      enum: ['PENDING', 'SENT', 'FAILED'],
      default: 'PENDING',
    },
    error: { type: String },
    retryCount: { type: Number, default: 0 },
    maxRetries: { type: Number, default: 3 },
    scheduledAt: { type: Date, default: Date.now },
    sentAt: { type: Date },
  },
  { timestamps: true }
);

EmailQueueSchema.index({ schoolId: 1, status: 1, scheduledAt: 1 });
EmailQueueSchema.index({ status: 1, scheduledAt: 1 });
EmailQueueSchema.index({ createdAt: 1 }, { expireAfterSeconds: 604800 });

const EmailQueue =
  (mongoose.models.EmailQueue as mongoose.Model<EmailQueueDocument>) ||
  mongoose.model<EmailQueueDocument>('EmailQueue', EmailQueueSchema);

export default EmailQueue;
