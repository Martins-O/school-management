import mongoose, { Schema, Document } from 'mongoose';
import type { IFeeStructure, FeeApplicableTo } from '@/types/feeStructure';

export interface FeeStructureDocument
  extends Omit<IFeeStructure, '_id' | 'createdAt'>,
    Document {}

const FeeStructureSchema = new Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true },
    applicableTo: {
      type: String,
      required: true,
      enum: ['ALL', 'CLASS', 'STUDENT'] satisfies FeeApplicableTo[],
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      default: null,
    },
    term: { type: String, required: true },
    academicYear: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

FeeStructureSchema.index({ schoolId: 1, isActive: 1 });
FeeStructureSchema.index({ schoolId: 1, term: 1, academicYear: 1 });

const FeeStructure =
  (mongoose.models.FeeStructure as mongoose.Model<FeeStructureDocument>) ||
  mongoose.model<FeeStructureDocument>('FeeStructure', FeeStructureSchema);

export default FeeStructure;
