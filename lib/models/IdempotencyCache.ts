import mongoose, { Schema, Document } from 'mongoose';

export interface IdempotencyCacheDocument extends Document {
  key: string;
  response: Record<string, unknown>;
  status: number;
  expiresAt: Date;
  createdAt: Date;
}

const IdempotencyCacheSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    response: { type: Schema.Types.Mixed, required: true },
    status: { type: Number, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

IdempotencyCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const IdempotencyCache =
  (mongoose.models.IdempotencyCache as mongoose.Model<IdempotencyCacheDocument>) ||
  mongoose.model<IdempotencyCacheDocument>('IdempotencyCache', IdempotencyCacheSchema);

export default IdempotencyCache;
