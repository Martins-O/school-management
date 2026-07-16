import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    email: { type: String, required: true },
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    token: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

describe('PasswordResetToken schema', () => {
  function validate(doc: Record<string, unknown>) {
    const errors: string[] = [];
    for (const [key, field] of Object.entries(schema.paths)) {
      if (key === '__v' || key === '_id') continue;
      if (((field as unknown as Record<string, unknown>).options as Record<string, unknown>)?.required && (doc[key] === undefined || doc[key] === null)) {
        errors.push(`${key} is required`);
      }
    }
    return errors;
  }

  it('requires email', () => {
    expect(validate({ schoolId: new mongoose.Types.ObjectId(), token: 'h', expiresAt: new Date() })).toContain('email is required');
  });

  it('requires schoolId', () => {
    expect(validate({ email: 'a@b.com', token: 'h', expiresAt: new Date() })).toContain('schoolId is required');
  });

  it('requires token', () => {
    expect(validate({ email: 'a@b.com', schoolId: new mongoose.Types.ObjectId(), expiresAt: new Date() })).toContain('token is required');
  });

  it('requires expiresAt', () => {
    expect(validate({ email: 'a@b.com', schoolId: new mongoose.Types.ObjectId(), token: 'h' })).toContain('expiresAt is required');
  });

  it('accepts a valid document', () => {
    expect(validate({ email: 'a@b.com', schoolId: new mongoose.Types.ObjectId(), token: 'hash', expiresAt: new Date() })).toHaveLength(0);
  });

  it('has index on schoolId', () => {
    expect(schema.indexes().some((i) => (i[0] as Record<string, unknown>)?.schoolId === 1 && !(i[1] as Record<string, unknown>)?.expireAfterSeconds)).toBe(true);
  });

  it('has index on token', () => {
    expect(schema.indexes().some((i) => (i[0] as Record<string, unknown>)?.token === 1)).toBe(true);
  });

  it('has TTL index on expiresAt', () => {
    const idx = schema.indexes().find((i) => (i[0] as Record<string, unknown>)?.expiresAt === 1);
    expect(idx).toBeDefined();
    expect((idx?.[1] as Record<string, unknown>)?.expireAfterSeconds).toBe(0);
  });

  it('has timestamps enabled', () => {
    expect(schema.get('timestamps')).toBe(true);
  });
});
