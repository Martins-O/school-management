import mongoose, { Schema, Document } from 'mongoose';
import type { ITermRemark } from '@/types/termRemark';

export interface TermRemarkDocument extends Omit<ITermRemark, '_id'>, Document {}

const TermRemarkSchema = new Schema(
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
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
    },
    term: { type: String, required: true },
    academicYear: { type: String, required: true },
    remarks: { type: String, default: '' },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

TermRemarkSchema.index(
  { schoolId: 1, studentId: 1, term: 1, academicYear: 1 },
  { unique: true }
);
TermRemarkSchema.index(
  { schoolId: 1, classId: 1, term: 1, academicYear: 1 }
);

const TermRemark =
  (mongoose.models.TermRemark as mongoose.Model<TermRemarkDocument>) ||
  mongoose.model<TermRemarkDocument>('TermRemark', TermRemarkSchema);

export default TermRemark;
