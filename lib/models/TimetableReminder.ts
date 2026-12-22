import mongoose, { Schema, Document } from 'mongoose';
import type { ITimetableReminder } from '@/types/notification';

export interface TimetableReminderDocument extends Omit<ITimetableReminder, '_id' | 'createdAt'>, Document {}

const TimetableReminderSchema = new Schema(
  {
    timetableEntryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TimetableEntry',
      required: true,
    },
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
    },
    reminderTime: { type: Date, required: true },
    method: {
      type: String,
      required: true,
      enum: ['IN_APP', 'EMAIL'],
    },
  },
  { timestamps: true }
);

TimetableReminderSchema.index(
  { schoolId: 1, timetableEntryId: 1, teacherId: 1, method: 1 },
  { unique: true }
);
TimetableReminderSchema.index({ createdAt: 1 }, { expireAfterSeconds: 604800 });

const TimetableReminder =
  (mongoose.models.TimetableReminder as mongoose.Model<TimetableReminderDocument>) ||
  mongoose.model<TimetableReminderDocument>('TimetableReminder', TimetableReminderSchema);

export default TimetableReminder;
