import { describe, it, expect } from 'vitest';
import { catalogForLevel, suggestSubjectCode, SUBJECT_CATALOG } from '@/lib/academic/subjectCatalog';

describe('SUBJECT_CATALOG', () => {
  it('is non-empty', () => {
    expect(SUBJECT_CATALOG.length).toBeGreaterThan(0);
  });
});

describe('catalogForLevel', () => {
  it('returns all subjects for BOTH', () => {
    expect(catalogForLevel('BOTH')).toHaveLength(SUBJECT_CATALOG.length);
  });

  it('filters primary subjects for PRIMARY', () => {
    const res = catalogForLevel('PRIMARY');
    expect(res.every((s) => s.level === 'PRIMARY' || s.level === 'BOTH')).toBe(true);
    expect(res.length).toBeLessThan(SUBJECT_CATALOG.length);
  });

  it('filters secondary subjects for SECONDARY', () => {
    const res = catalogForLevel('SECONDARY');
    expect(res.every((s) => s.level === 'SECONDARY' || s.level === 'BOTH')).toBe(true);
  });
});

describe('suggestSubjectCode', () => {
  it('uses first letters of words', () => {
    expect(suggestSubjectCode('Mathematics')).toBe('MATH');
  });

  it('builds acronym from multiple words', () => {
    expect(suggestSubjectCode('English Language')).toBe('EL');
  });

  it('ignores stop words', () => {
    expect(suggestSubjectCode('Introduction to Physics')).toBe('IP');
  });

  it('avoids collisions with existing codes', () => {
    const code = suggestSubjectCode('Mathematics', ['MATH']);
    expect(code).toBe('MATH2');
  });

  it('falls back to SUBJ for empty input', () => {
    expect(suggestSubjectCode('')).toBe('SUBJ');
  });

  it('truncates to 20 chars max', () => {
    const code = suggestSubjectCode('A'.repeat(50));
    expect(code.length).toBeLessThanOrEqual(20);
  });
});
