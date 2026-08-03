import crypto from 'crypto';
import { encrypt, decrypt, generateSecureToken } from './encryption';

interface TokenPayload {
  userId: string;
  schoolId: string;
  role: string;
  exp: number;
  iat: number;
}

const TOKEN_SECRET = process.env.TOKEN_SECRET || 'default-secret-change-me';

export function createAccessToken(payload: Omit<TokenPayload, 'exp' | 'iat'>): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: TokenPayload = {
    ...payload,
    iat: now,
    exp: now + 60 * 60 * 24,
  };
  return encrypt(JSON.stringify(fullPayload), TOKEN_SECRET);
}

export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    const decrypted = decrypt(token, TOKEN_SECRET);
    const payload = JSON.parse(decrypted) as TokenPayload;

    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function createRefreshToken(): { token: string; expiresAt: Date } {
  const token = generateSecureToken(64);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);
  return { token, expiresAt };
}

export function createPasswordResetToken(): { token: string; hashedToken: string; expiresAt: Date } {
  const token = generateSecureToken(32);
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 1);
  return { token, hashedToken, expiresAt };
}

export function createEmailVerificationToken(): { token: string; hashedToken: string; expiresAt: Date } {
  const token = generateSecureToken(32);
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);
  return { token, hashedToken, expiresAt };
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
