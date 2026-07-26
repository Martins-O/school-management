import mongoose, { Schema, Document } from 'mongoose';
import type {
  ISchool,
  SchoolType,
  GradingMode,
  ITerm,
  IGradeBoundary,
  IAcademicYearConfig,
  IGradingConfig,
  IRateLimitConfig,
} from '@/types/school';

export interface SchoolDocument extends Omit<ISchool, '_id'>, Document {}

const TermSchema = new Schema<ITerm>(
  {
    name: { type: String, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
  },
  { _id: false }
);

const GradeBoundarySchema = new Schema<IGradeBoundary>(
  {
    label: { type: String, required: true },
    min: { type: Number, required: true },
    max: { type: Number, required: true },
  },
  { _id: false }
);

const AcademicYearConfigSchema = new Schema<IAcademicYearConfig>(
  {
    currentYear: { type: String, required: true },
    terms: { type: [TermSchema], required: true },
  },
  { _id: false }
);

const GradingConfigSchema = new Schema<IGradingConfig>(
  {
    mode: {
      type: String,
      required: true,
      enum: ['PERCENTAGE', 'LETTER'] satisfies GradingMode[],
    },
    boundaries: { type: [GradeBoundarySchema], default: undefined },
  },
  { _id: false }
);

const RateLimitConfigSchema = new Schema<IRateLimitConfig>(
  {
    requestsPerMinute: { type: Number, default: 120, min: 10, max: 10000 },
    burstLimit: { type: Number, default: 20, min: 1, max: 500 },
  },
  { _id: false }
);

const SchoolSchema = new Schema<SchoolDocument>(
  {
    name: { type: String, required: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: ['PRIMARY', 'SECONDARY', 'BOTH'] satisfies SchoolType[],
    },
    address: { type: String, required: true },
    contactEmail: { type: String, required: true },
    currency: { type: String, required: true },
    academicYearConfig: { type: AcademicYearConfigSchema, required: true },
    gradingConfig: { type: GradingConfigSchema, required: true },
    studentIdPrefix: { type: String, default: 'STU' },
    rateLimitConfig: { type: RateLimitConfigSchema, default: undefined },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

SchoolSchema.pre('save', async function () {
  if (!this.isNew && this.isModified('slug')) {
    throw new Error('Slug cannot be modified after creation');
  }
});

const School =
  (mongoose.models.School as mongoose.Model<SchoolDocument>) ||
  mongoose.model<SchoolDocument>('School', SchoolSchema);

export default School;
