import mongoose from 'mongoose';

export interface AuditLogEntry {
  schoolId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
}

const auditLogSchema = new mongoose.Schema<AuditLogEntry>(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, required: true, index: true },
    resource: { type: String, required: true, index: true },
    resourceId: { type: String },
    details: { type: mongoose.Schema.Types.Mixed },
    ipAddress: { type: String },
    userAgent: { type: String },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false },
);

auditLogSchema.index({ schoolId: 1, timestamp: -1 });
auditLogSchema.index({ schoolId: 1, action: 1, timestamp: -1 });
auditLogSchema.index({ schoolId: 1, resource: 1, resourceId: 1 });

export const AuditLog =
  mongoose.models.AuditLog || mongoose.model<AuditLogEntry>('AuditLog', auditLogSchema);

export async function logAudit(entry: Omit<AuditLogEntry, 'timestamp'>): Promise<void> {
  try {
    await AuditLog.create({ ...entry, timestamp: new Date() });
  } catch (error) {
    console.error('Audit log write failed:', error);
  }
}

export async function getAuditLogs(
  schoolId: mongoose.Types.ObjectId,
  filters: {
    userId?: mongoose.Types.ObjectId;
    action?: string;
    resource?: string;
    resourceId?: string;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  } = {},
): Promise<{ logs: AuditLogEntry[]; total: number }> {
  const query: Record<string, unknown> = { schoolId };

  if (filters.userId) query.userId = filters.userId;
  if (filters.action) query.action = filters.action;
  if (filters.resource) query.resource = filters.resource;
  if (filters.resourceId) query.resourceId = filters.resourceId;
  if (filters.startDate || filters.endDate) {
    query.timestamp = {};
    if (filters.startDate) (query.timestamp as Record<string, Date>).$gte = filters.startDate;
    if (filters.endDate) (query.timestamp as Record<string, Date>).$lte = filters.endDate;
  }

  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    AuditLog.find(query).sort({ timestamp: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(query),
  ]);

  return { logs, total };
}
