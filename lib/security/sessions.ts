import mongoose from 'mongoose';

export interface SessionRecord {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  token: string;
  ipAddress: string;
  userAgent: string;
  expiresAt: Date;
  createdAt: Date;
  revokedAt?: Date;
}

const sessionSchema = new mongoose.Schema<SessionRecord>(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    token: { type: String, required: true, unique: true, index: true },
    ipAddress: { type: String, required: true },
    userAgent: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    revokedAt: { type: Date },
  },
  { timestamps: true },
);

sessionSchema.index({ userId: 1, revokedAt: 1 });
sessionSchema.index({ token: 1, revokedAt: 1 });

export const Session =
  mongoose.models.Session || mongoose.model<SessionRecord>('Session', sessionSchema);

export async function createSession(
  data: Omit<SessionRecord, '_id' | 'createdAt' | 'revokedAt'>,
): Promise<SessionRecord> {
  return Session.create(data);
}

export async function revokeSession(token: string): Promise<boolean> {
  const result = await Session.updateOne({ token }, { revokedAt: new Date() });
  return result.modifiedCount > 0;
}

export async function revokeAllUserSessions(userId: mongoose.Types.ObjectId): Promise<number> {
  const result = await Session.updateMany({ userId, revokedAt: null }, { revokedAt: new Date() });
  return result.modifiedCount;
}

export async function isSessionValid(token: string): Promise<boolean> {
  const session = await Session.findOne({
    token,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });
  return !!session;
}

export async function getActiveSessions(userId: mongoose.Types.ObjectId): Promise<SessionRecord[]> {
  return Session.find({ userId, revokedAt: null, expiresAt: { $gt: new Date() } })
    .sort({ createdAt: -1 })
    .lean();
}
