import mongoose from 'mongoose';

export interface SecurityConfig {
  maxLoginAttempts: number;
  lockoutDurationMinutes: number;
  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireLowercase: boolean;
  passwordRequireNumber: boolean;
  passwordRequireSpecial: boolean;
  sessionTimeoutMinutes: number;
  maxConcurrentSessions: number;
  requireEmailVerification: boolean;
  allowPasswordReset: boolean;
  mfaEnabled: boolean;
}

const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  maxLoginAttempts: 5,
  lockoutDurationMinutes: 30,
  passwordMinLength: 8,
  passwordRequireUppercase: true,
  passwordRequireLowercase: true,
  passwordRequireNumber: true,
  passwordRequireSpecial: true,
  sessionTimeoutMinutes: 1440,
  maxConcurrentSessions: 5,
  requireEmailVerification: true,
  allowPasswordReset: true,
  mfaEnabled: false,
};

const securityConfigSchema = new mongoose.Schema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, unique: true },
  config: { type: mongoose.Schema.Types.Mixed, default: DEFAULT_SECURITY_CONFIG },
}, { timestamps: true });

export const SecurityConfigModel =
  mongoose.models.SecurityConfig || mongoose.model('SecurityConfig', securityConfigSchema);

export async function getSecurityConfig(schoolId: mongoose.Types.ObjectId): Promise<SecurityConfig> {
  const record = await SecurityConfigModel.findOne({ schoolId }).lean();
  return { ...DEFAULT_SECURITY_CONFIG, ...(record?.config || {}) };
}

export async function updateSecurityConfig(
  schoolId: mongoose.Types.ObjectId,
  updates: Partial<SecurityConfig>,
): Promise<SecurityConfig> {
  const config = await getSecurityConfig(schoolId);
  const merged = { ...config, ...updates };

  await SecurityConfigModel.findOneAndUpdate(
    { schoolId },
    { config: merged },
    { upsert: true },
  );

  return merged;
}

export function getDefaultSecurityConfig(): SecurityConfig {
  return { ...DEFAULT_SECURITY_CONFIG };
}
