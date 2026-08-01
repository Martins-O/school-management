import mongoose from 'mongoose';

export interface AlertRule {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  name: string;
  metric: string;
  condition: 'gt' | 'lt' | 'eq' | 'gte' | 'lte';
  threshold: number;
  windowMinutes: number;
  enabled: boolean;
  lastTriggeredAt?: Date;
  createdAt: Date;
}

const alertRuleSchema = new mongoose.Schema<AlertRule>(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    name: { type: String, required: true },
    metric: { type: String, required: true },
    condition: { type: String, enum: ['gt', 'lt', 'eq', 'gte', 'lte'], required: true },
    threshold: { type: Number, required: true },
    windowMinutes: { type: Number, default: 5 },
    enabled: { type: Boolean, default: true },
    lastTriggeredAt: { type: Date },
  },
  { timestamps: true },
);

export const AlertRuleModel =
  mongoose.models.AlertRule || mongoose.model<AlertRule>('AlertRule', alertRuleSchema);

export interface AlertRecord {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  ruleId: mongoose.Types.ObjectId;
  message: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  resolvedAt?: Date;
  createdAt: Date;
}

const alertRecordSchema = new mongoose.Schema<AlertRecord>(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    ruleId: { type: mongoose.Schema.Types.ObjectId, ref: 'AlertRule', required: true },
    message: { type: String, required: true },
    severity: { type: String, enum: ['INFO', 'WARNING', 'CRITICAL'], required: true },
    resolvedAt: { type: Date },
  },
  { timestamps: true },
);

alertRecordSchema.index({ schoolId: 1, resolvedAt: 1 });

export const AlertRecord =
  mongoose.models.AlertRecord || mongoose.model<AlertRecord>('AlertRecord', alertRecordSchema);

export function evaluateCondition(
  value: number,
  condition: AlertRule['condition'],
  threshold: number,
): boolean {
  switch (condition) {
    case 'gt': return value > threshold;
    case 'lt': return value < threshold;
    case 'eq': return value === threshold;
    case 'gte': return value >= threshold;
    case 'lte': return value <= threshold;
  }
}

export async function getActiveAlerts(
  schoolId: mongoose.Types.ObjectId,
): Promise<AlertRecord[]> {
  return AlertRecord.find({ schoolId, resolvedAt: null })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
}
