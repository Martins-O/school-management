import mongoose, { Schema, Document } from 'mongoose';

export interface IRateLimit {
  key: string;
  count: number;
  resetAt: Date;
}

export interface RateLimitDocument extends IRateLimit, Document {}

const RateLimitSchema = new Schema({
  key: { type: String, required: true },
  count: { type: Number, required: true, default: 1 },
  resetAt: { type: Date, required: true },
});

// One bucket per key. The atomic upsert resets an expired window in place, so
// a unique key also makes concurrent first requests race-safe.
RateLimitSchema.index({ key: 1 }, { unique: true });
RateLimitSchema.index({ resetAt: 1 }, { expireAfterSeconds: 0 });

const RateLimit =
  (mongoose.models.RateLimit as mongoose.Model<RateLimitDocument>) ||
  mongoose.model<RateLimitDocument>('RateLimit', RateLimitSchema);

export default RateLimit;
