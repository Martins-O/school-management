import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import {
  dateString,
  formatZodError,
  getFieldErrors,
  validateSchema,
} from '@/lib/validation/index';

describe('dateString', () => {
  it('accepts a valid ISO date', () => {
    expect(dateString.safeParse('2025-09-01').success).toBe(true);
  });

  it('accepts a full ISO datetime', () => {
    expect(dateString.safeParse('2025-09-01T10:30:00Z').success).toBe(true);
  });

  it('rejects an empty string', () => {
    expect(dateString.safeParse('').success).toBe(false);
  });

  it('rejects a malformed date', () => {
    expect(dateString.safeParse('01-09-2025').success).toBe(false);
  });

  it('rejects an impossible date', () => {
    expect(dateString.safeParse('2025-13-40').success).toBe(false);
  });
});

describe('formatZodError', () => {
  const schema = z.object({
    firstName: z.string().min(1, 'First name is required'),
    classId: z.string().min(1, 'Select a class'),
  });

  it('formats issues into labelled parts', () => {
    const result = schema.safeParse({ firstName: '', classId: '' });
    expect(result.success).toBe(false);
    if (!result.success) {
      const msg = formatZodError(result.error);
      expect(msg).toContain('First name: First name is required');
      expect(msg).toContain('Class: Select a class');
    }
  });

  it('truncates beyond maxIssues and appends a count', () => {
    const many = z.object({
      a: z.string().min(1, 'req'),
      b: z.string().min(1, 'req'),
      c: z.string().min(1, 'req'),
      d: z.string().min(1, 'req'),
      e: z.string().min(1, 'req'),
      f: z.string().min(1, 'req'),
      g: z.string().min(1, 'req'),
    });
    const result = many.safeParse({});
    expect(result.success).toBe(false);
    if (!result.success) {
      const msg = formatZodError(result.error, 2);
      expect(msg).toContain('and 5 more problem(s)');
    }
  });

  it('uses the path when no label mapping exists', () => {
    const s = z.object({ unknownField: z.string().min(1, 'req') });
    const result = s.safeParse({ unknownField: '' });
    expect(result.success).toBe(false);
    if (!result.success) {
      const msg = formatZodError(result.error);
      expect(msg).toContain('unknownField: req');
    }
  });

  it('returns the message when there is no path', () => {
    const s = z.string().min(5, 'too short');
    const result = s.safeParse('ab');
    expect(result.success).toBe(false);
    if (!result.success) {
      const msg = formatZodError(result.error);
      expect(msg.length).toBeGreaterThan(0);
    }
  });
});

describe('getFieldErrors', () => {
  it('returns the first message per field', () => {
    const schema = z.object({
      name: z.string().min(1, 'Name is required'),
      age: z.number().min(0, 'Age must be positive'),
    });
    const result = schema.safeParse({ name: '', age: -1 });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = getFieldErrors(result.error);
      expect(errors.name).toBe('Name is required');
      expect(errors.age).toBe('Age must be positive');
    }
  });

  it('uses _root for top-level errors', () => {
    const schema = z.string().min(3, 'too short');
    const result = schema.safeParse('ab');
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = getFieldErrors(result.error);
      expect(errors._root).toBe('too short');
    }
  });
});

describe('validateSchema', () => {
  const schema = z.object({ name: z.string().min(1, 'Name is required') });

  it('returns success with data when valid', () => {
    const result = validateSchema(schema, { name: 'Alice' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ name: 'Alice' });
    }
  });

  it('returns errors when invalid', () => {
    const result = validateSchema(schema, { name: '' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.name).toEqual(['Name is required']);
    }
  });

  it('groups multiple issues under the same path', () => {
    const s = z.object({ name: z.string().min(3, 'too short').max(5, 'too long') });
    const result = validateSchema(s, { name: 'ab' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.name).toContain('too short');
    }
  });

  it('uses _root for top-level validation', () => {
    const s = z.string().min(3, 'too short');
    const result = validateSchema(s, 'ab');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors._root).toEqual(['too short']);
    }
  });
});