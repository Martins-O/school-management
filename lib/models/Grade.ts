import mongoose, { Schema, Document } from 'mongoose';
import type { IGrade } from '@/types/grade';

export interface GradeDocument extends Omit<IGrade, '_id'>, Document {}

const GradeSchema = new Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
    },
    term: { type: String, required: true },
    academicYear: { type: String, required: true },
    // Bounded so a negative or absurd score cannot enter a legally-required
    // record. `score <= maxScore` is enforced in Zod (lib/validation/grade.ts),
    // which is the layer that can see both fields.
    score: { type: Number, required: true, min: 0, max: 100000 },
    maxScore: { type: Number, required: true, min: 1, max: 100000 },
    remarks: { type: String, default: '', maxlength: 2000 },
    gradedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

GradeSchema.index({ schoolId: 1, studentId: 1, subjectId: 1, term: 1, academicYear: 1 }, { unique: true });
GradeSchema.index({ schoolId: 1, classId: 1, subjectId: 1, term: 1 });
GradeSchema.index({ schoolId: 1, studentId: 1, term: 1, academicYear: 1 });

const Grade =
  (mongoose.models.Grade as mongoose.Model<GradeDocument>) ||
  mongoose.model<GradeDocument>('Grade', GradeSchema);

export default Grade;
