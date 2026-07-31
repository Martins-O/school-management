import mongoose from 'mongoose';

export interface ApiKeyRecord {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  name: string;
  keyHash: string;
  keyPrefix: string;
  permissions: string[];
  expiresAt?: Date;
  lastUsedAt?: Date;
  isActive: boolean;
  createdAt: Date;
}

const apiKeySchema = new mongoose.Schema<ApiKeyRecord>(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    name: { type: String, required: true },
    keyHash: { type: String, required: true, unique: true },
    keyPrefix: { type: String, required: true },
    permissions: [{ type: String }],
    expiresAt: { type: Date },
    lastUsedAt: { type: Date },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

apiKeySchema.index({ schoolId: 1, isActive: 1 });
apiKeySchema.index({ keyHash: 1 });

export const ApiKey =
  mongoose.models.ApiKey || mongoose.model<ApiKeyRecord>('ApiKey', apiKeySchema);

export async function validateApiKey(keyHash: string): Promise<ApiKeyRecord | null> {
  const key = await ApiKey.findOne({ keyHash, isActive: true });
  if (!key) return null;
  if (key.expiresAt && key.expiresAt < new Date()) return null;

  await ApiKey.updateOne({ _id: key._id }, { lastUsedAt: new Date() });
  return key;
}

export async function revokeApiKey(keyHash: string): Promise<boolean> {
  const result = await ApiKey.updateOne({ keyHash }, { isActive: false });
  return result.modifiedCount > 0;
}
