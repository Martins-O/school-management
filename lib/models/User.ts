import mongoose, { Schema, Document } from 'mongoose';
import type { IUser, UserRole } from '@/types/user';

export interface UserDocument extends Omit<IUser, '_id'>, Document {}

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
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      required: true,
      enum: ['ADMIN', 'TEACHER'] satisfies UserRole[],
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
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

UserSchema.index({ schoolId: 1, email: 1 }, { unique: true });

const User =
  (mongoose.models.User as mongoose.Model<UserDocument>) ||
  mongoose.model<UserDocument>('User', UserSchema);

export default User;
