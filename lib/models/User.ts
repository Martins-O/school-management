import mongoose, { Schema, Document } from 'mongoose';
import type { IUser, UserRole, NotificationChannelPrefs, UserNotificationPreferences } from '@/types/user';
import bcrypt from 'bcryptjs';

export interface UserDocument extends Omit<IUser, '_id'>, Document {}

const NotificationChannelPrefsSchema = new Schema<NotificationChannelPrefs>(
  {
    inApp: { type: Boolean, required: true, default: true },
    email: { type: Boolean, required: true, default: true },
    sms: { type: Boolean, required: true, default: false },
  },
  { _id: false }
);

const NotificationPreferencesSchema = new Schema<UserNotificationPreferences>(
  {
    defaults: { type: NotificationChannelPrefsSchema, required: true, default: () => ({ inApp: true, email: true, sms: false }) },
    overrides: { type: Map, of: NotificationChannelPrefsSchema, default: {} },
  },
  { _id: false }
);

const UserSchema = new Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      required: true,
      enum: ['ADMIN', 'TEACHER', 'SUPER_ADMIN'] satisfies UserRole[],
    },
    assignedClassIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Class',
      },
    ],
    assignedSubjectIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject',
      },
    ],
    notificationPreferences: { type: NotificationPreferencesSchema, required: true, default: () => ({
      defaults: { inApp: true, email: true, sms: false },
      overrides: {},
    })},
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

UserSchema.index({ schoolId: 1, email: 1 }, { unique: true });

// Defence in depth: `select: false` keeps the hash out of query results, and this
// transform guarantees it can never reach an API response even if a caller loads
// it explicitly (e.g. for password verification) and serialises the whole document.
UserSchema.set('toJSON', {
  transform: (_doc, ret: Record<string, unknown>) => {
    delete ret.passwordHash;
    return ret;
  },
});

const SALT_ROUNDS = 12;

UserSchema.pre('save', async function () {
  if (!this.isModified('passwordHash')) return;
  this.passwordHash = await bcrypt.hash(this.passwordHash, SALT_ROUNDS);
});

const User =
  (mongoose.models.User as mongoose.Model<UserDocument>) ||
  mongoose.model<UserDocument>('User', UserSchema);

export default User;
