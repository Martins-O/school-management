import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    response: { type: mongoose.Schema.Types.Mixed, required: true },
    status: { type: Number, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

describe('IdempotencyCache schema', () => {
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

  it('requires key', () => {
    expect(validate({ response: {}, status: 200, expiresAt: new Date() })).toContain('key is required');
  });

  it('requires response', () => {
    expect(validate({ key: 'abc', status: 200, expiresAt: new Date() })).toContain('response is required');
  });

  it('requires status', () => {
    expect(validate({ key: 'abc', response: {}, expiresAt: new Date() })).toContain('status is required');
  });

  it('requires expiresAt', () => {
    expect(validate({ key: 'abc', response: {}, status: 200 })).toContain('expiresAt is required');
  });

  it('accepts a valid document', () => {
    expect(validate({ key: 'k', response: { ok: true }, status: 200, expiresAt: new Date() })).toHaveLength(0);
  });

  it('has unique index on key', () => {
    expect(schema.indexes().some((i) => (i[0] as Record<string, unknown>)?.key === 1 && !(i[1] as Record<string, unknown>)?.expireAfterSeconds)).toBe(true);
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
