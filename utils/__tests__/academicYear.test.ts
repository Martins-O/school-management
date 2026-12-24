import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getAcademicYearOptions } from '../academicYear';

describe('getAcademicYearOptions', () => {
  it('returns four consecutive years starting from the default when no current year is given', () => {
    const now = new Date();
    const expectedStart = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
    const result = getAcademicYearOptions(null);
    expect(result).toContain(`${expectedStart}/${expectedStart + 1}`);
    expect(result).toHaveLength(4);
  });

  it('parses a valid slash-separated year and builds surrounding years', () => {
    const result = getAcademicYearOptions('2025/2026');
    expect(result).toContain('2024/2025');
    expect(result).toContain('2025/2026');
    expect(result).toContain('2026/2027');
    expect(result).toContain('2027/2028');
  });

  it('parses a hyphen-separated year', () => {
    const result = getAcademicYearOptions('2025-2026');
    expect(result).toContain('2025/2026');
  });

  it('tolerates surrounding whitespace in the current year', () => {
    const result = getAcademicYearOptions('  2025/2026  ');
    expect(result).toContain('2025/2026');
  });

  it('includes the raw current year even when it does not match the pattern', () => {
    const result = getAcademicYearOptions('not-a-year');
    expect(result).toContain('not-a-year');
  });

  it('ignores empty/whitespace-only extra values', () => {
    const result = getAcademicYearOptions('2025/2026', ['', '   ']);
    expect(result).not.toContain('');
  });

  it('adds trimmed extra values', () => {
    const result = getAcademicYearOptions('2025/2026', ['  2030/2031  ']);
    expect(result).toContain('2030/2031');
  });

  it('deduplicates values', () => {
    const result = getAcademicYearOptions('2025/2026', ['2025/2026']);
    const count = result.filter((y) => y === '2025/2026').length;
    expect(count).toBe(1);
  });

  it('returns results sorted ascending', () => {
    const result = getAcademicYearOptions('2025/2026');
    const sorted = [...result].sort();
    expect(result).toEqual(sorted);
  });

  it('falls back to the default start year when current year is empty string', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2025-10-15'));
    const result = getAcademicYearOptions('');
    expect(result).toContain('2025/2026');
    vi.useRealTimers();
  });

  it('uses previous year as start before September', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2025-05-15'));
    const result = getAcademicYearOptions('');
    expect(result).toContain('2024/2025');
    vi.useRealTimers();
  });
});