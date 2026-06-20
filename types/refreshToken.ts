export interface IRefreshToken {
  _id: string;
  schoolId: string;
  userId: string;
  token: string;
  expiresAt: Date;
  rememberMe: boolean;
  userAgent?: string;
  ipAddress?: string;
  isRevoked: boolean;
  revokedAt?: Date;
  replacedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}
