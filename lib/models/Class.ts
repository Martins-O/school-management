import mongoose, { Schema, Document } from 'mongoose';
import type { IClass } from '@/types/class';
import type { SchoolLevel } from '@/types/student';

export interface ClassDocument extends Omit<IClass, '_id'>, Document {}

const ClassSchema = new Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    level: {
      type: String,
      required: true,
      enum: ['PRIMARY', 'SECONDARY'] satisfies SchoolLevel[],
    },
    academicYear: { type: String, required: true },
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    studentIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
      },
    ],
  },
  { timestamps: true }
);

ClassSchema.index({ schoolId: 1, academicYear: 1 });
ClassSchema.index({ schoolId: 1, level: 1 });

const Class =
  (mongoose.models.Class as mongoose.Model<ClassDocument>) ||
  mongoose.model<ClassDocument>('Class', ClassSchema);

export default Class;
