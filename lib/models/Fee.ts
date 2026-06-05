import mongoose, { Schema, Document } from 'mongoose';
import type { IFee, FeeStatus } from '@/types/fee';

export interface FeeDocument extends Omit<IFee, '_id' | 'createdAt'>, Document {}

const PaymentSchema = new Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    paidAt: { type: Date, required: true },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { _id: true, timestamps: false }
);

const FeeSchema = new Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      default: null,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    feeStructureId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FeeStructure',
      required: true,
    },
    description: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true },
    dueDate: { type: Date, required: true },
    status: {
      type: String,
      required: true,
      enum: ['UNPAID', 'PARTIAL', 'PAID'] satisfies FeeStatus[],
      default: 'UNPAID',
    },
    payments: { type: [PaymentSchema], default: [] },
    term: { type: String, required: true },
    academicYear: { type: String, required: true },
  },
  { timestamps: true }
);

FeeSchema.index({ schoolId: 1, studentId: 1, academicYear: 1, term: 1 });
FeeSchema.index(
  { schoolId: 1, feeStructureId: 1, studentId: 1, term: 1, academicYear: 1 },
  { unique: true }
);
FeeSchema.index({ schoolId: 1, status: 1 });

const Fee =
  (mongoose.models.Fee as mongoose.Model<FeeDocument>) ||
  mongoose.model<FeeDocument>('Fee', FeeSchema);

export default Fee;
