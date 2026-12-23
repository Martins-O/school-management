import mongoose, { Schema, Document } from 'mongoose'
import type { ISystemAdmin } from '@/types/systemAdmin'

export interface SystemAdminDocument extends Omit<ISystemAdmin, '_id'>, Document {}

const SystemAdminSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

const SystemAdmin =
  (mongoose.models.SystemAdmin as mongoose.Model<SystemAdminDocument>) ||
  mongoose.model<SystemAdminDocument>('SystemAdmin', SystemAdminSchema)

export default SystemAdmin
