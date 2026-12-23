import mongoose, { Schema, Document } from 'mongoose';

export interface IdempotencyCacheDocument extends Document {
  schoolId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId | null;
  route: string;
  key: string;
  response: Record<string, unknown> | null;
  status: number;
  expiresAt: Date;
  createdAt: Date;
}

const IdempotencyCacheSchema = new Schema(
  {
    // Scoped so one tenant can never read another tenant's cached response
    // (AGENTS.md §3.2). `userId` is null for unauthenticated callers.
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    route: { type: String, required: true },
    // The client-supplied Idempotency-Key. Unique only *within* a
    // (schoolId, userId, route) scope — a global unique index here would let a
    // guessed key collide across tenants and leak the cached body.
    key: { type: String, required: true },
    // `response: null` + `status: 0` marks an in-flight request claim; the
    // handler fills them in when it finishes.
    response: { type: Schema.Types.Mixed, default: null },
    status: { type: Number, required: true, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

IdempotencyCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
IdempotencyCacheSchema.index({ schoolId: 1, userId: 1, route: 1, key: 1 }, { unique: true });

const IdempotencyCache =
  (mongoose.models.IdempotencyCache as mongoose.Model<IdempotencyCacheDocument>) ||
  mongoose.model<IdempotencyCacheDocument>('IdempotencyCache', IdempotencyCacheSchema);

export default IdempotencyCache;