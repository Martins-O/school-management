import type { ObjectId } from 'mongoose';

export interface IRefreshToken {
  _id: ObjectId;
  schoolId: ObjectId;
  userId: ObjectId;
  token: string;
  expiresAt: Date;
  rememberMe: boolean;
  userAgent?: string;
  ipAddress?: string;
  isRevoked: boolean;
  revokedAt?: Date;
  replacedBy?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
