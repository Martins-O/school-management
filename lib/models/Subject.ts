import mongoose, { Schema, Document } from 'mongoose';
import type { ISubject } from '@/types/subject';
import type { SchoolLevel } from '@/types/student';

export interface SubjectDocument extends Omit<ISubject, '_id'>, Document {}

const SubjectSchema = new Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    code: { type: String, required: true },
    level: {
      type: String,
      required: true,
      enum: ['PRIMARY', 'SECONDARY'] satisfies SchoolLevel[],
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

SubjectSchema.index({ schoolId: 1, code: 1 }, { unique: true });

const Subject =
  (mongoose.models.Subject as mongoose.Model<SubjectDocument>) ||
  mongoose.model<SubjectDocument>('Subject', SubjectSchema);

export default Subject;
