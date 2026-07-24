import mongoose, { Schema, Document } from 'mongoose';
import type { IFeatureFlag } from '@/types/featureFlag';

export interface FeatureFlagDocument extends Omit<IFeatureFlag, '_id'>, Document {}

const FeatureFlagSchema = new Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    enabled: { type: Boolean, default: false },
    rolloutPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    allowedSchoolIds: [
      { type: mongoose.Schema.Types.ObjectId, ref: 'School' },
    ],
    deniedSchoolIds: [
      { type: mongoose.Schema.Types.ObjectId, ref: 'School' },
    ],
  },
  { timestamps: true }
);

FeatureFlagSchema.index({ key: 1 }, { unique: true });

const FeatureFlag =
  (mongoose.models.FeatureFlag as mongoose.Model<FeatureFlagDocument>) ||
  mongoose.model<FeatureFlagDocument>('FeatureFlag', FeatureFlagSchema);

export default FeatureFlag;
