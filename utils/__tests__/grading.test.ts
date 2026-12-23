import { describe, it, expect } from 'vitest';
import { deriveLetterGrade, getScorePercentage, getGradeColor } from '../grading';
import type { IGradeBoundary } from '@/types/school';

const STANDARD: IGradeBoundary[] = [
  { label: 'A', min: 70, max: 100 },
  { label: 'B', min: 60, max: 69 },
  { label: 'C', min: 50, max: 59 },
  { label: 'D', min: 40, max: 49 },
  { label: 'F', min: 0, max: 39 },
];

/** Top band deliberately does not reach 100 — the case that used to render F. */
const CAPPED_TOP: IGradeBoundary[] = [
  { label: 'A+', min: 90, max: 95 },
  { label: 'A', min: 80, max: 89 },
  { label: 'B', min: 70, max: 79 },
  { label: 'C', min: 0, max: 69 },
];

describe('deriveLetterGrade', () => {
  it('returns an empty string when no boundaries are configured', () => {
    expect(deriveLetterGrade(80, 100, [])).toBe('');
  });

  it('maps scores into the configured bands', () => {
    expect(deriveLetterGrade(95, 100, STANDARD)).toBe('A');
    expect(deriveLetterGrade(70, 100, STANDARD)).toBe('A');
    expect(deriveLetterGrade(65, 100, STANDARD)).toBe('B');
    expect(deriveLetterGrade(55, 100, STANDARD)).toBe('C');
    expect(deriveLetterGrade(45, 100, STANDARD)).toBe('D');
    expect(deriveLetterGrade(20, 100, STANDARD)).toBe('F');
  });

  it('respects custom labels', () => {
    expect(deriveLetterGrade(95, 100, CAPPED_TOP)).toBe('A+');
    expect(deriveLetterGrade(85, 100, CAPPED_TOP)).toBe('A');
  });

it('handles non-100 maxScore', () => {
      expect(deriveLetterGrade(45, 50, STANDARD)).toBe('A'); // 90%
      expect(deriveLetterGrade(30, 50, STANDARD)).toBe('B'); // 60%
      expect(deriveLetterGrade(18, 50, STANDARD)).toBe('F'); // 36%
    });

  it('does not mutate the caller-supplied boundaries array', () => {
    const input = [...STANDARD];
    deriveLetterGrade(80, 100, input);
    expect(input.map((b) => b.label)).toEqual(['A', 'B', 'C', 'D', 'F']);
  });

  describe('out-of-range regression (DATA-07)', () => {
    it('does not label a perfect score as F when the top band caps below 100', () => {
      // This is the defect: a school configured A+ as 90-95, so 100% fell
      // through every band and was hardcoded to 'F' on the report card.
      expect(deriveLetterGrade(100, 100, CAPPED_TOP)).toBe('A+');
    });

    it('does not label a score above maxScore as F', () => {
      expect(deriveLetterGrade(120, 100, STANDARD)).toBe('A');
    });

    it('snaps above-the-top-band scores to the top tier', () => {
      expect(deriveLetterGrade(97, 100, CAPPED_TOP)).toBe('A+');
      expect(deriveLetterGrade(100, 100, CAPPED_TOP)).toBe('A+');
    });

    it('snaps below-the-bottom-band scores to the lowest tier', () => {
      const narrow: IGradeBoundary[] = [
        { label: 'A', min: 70, max: 100 },
        { label: 'F', min: 50, max: 69 },
      ];
      expect(deriveLetterGrade(10, 100, narrow)).toBe('F');
    });

    it('resolves gaps between bands to the nearest tier', () => {
      const gapped: IGradeBoundary[] = [
        { label: 'A', min: 80, max: 100 },
        { label: 'C', min: 50, max: 60 },
        { label: 'F', min: 0, max: 40 },
      ];
      // 75 sits in the 61-79 gap: 15 from A's midpoint (90), 20 from C's (55).
      expect(deriveLetterGrade(75, 100, gapped)).toBe('A');
      // 70 sits in the same gap but is nearer C: 15 from C's midpoint.
      expect(deriveLetterGrade(70, 100, gapped)).toBe('C');
      // 45 sits in the 41-49 gap, nearer C (10 away) than F (25 away).
      expect(deriveLetterGrade(45, 100, gapped)).toBe('C');
    });
  });

  describe('invalid input', () => {
    it('returns empty string for a zero or negative maxScore', () => {
      expect(deriveLetterGrade(50, 0, STANDARD)).toBe('');
      expect(deriveLetterGrade(50, -10, STANDARD)).toBe('');
    });

    it('returns empty string for NaN or Infinity', () => {
      expect(deriveLetterGrade(Number.NaN, 100, STANDARD)).toBe('');
      expect(deriveLetterGrade(50, Number.NaN, STANDARD)).toBe('');
      expect(deriveLetterGrade(Number.POSITIVE_INFINITY, 100, STANDARD)).toBe('');
    });

    it('tolerates negative scores by clamping to the lowest tier', () => {
      expect(deriveLetterGrade(-20, 100, STANDARD)).toBe('F');
    });
  });
});

describe('getScorePercentage', () => {
  it('returns a rounded percentage', () => {
    expect(getScorePercentage(45, 50)).toBe(90);
    expect(getScorePercentage(1, 3)).toBe(33);
  });

  it('returns 0 for invalid denominators', () => {
    expect(getScorePercentage(50, 0)).toBe(0);
    expect(getScorePercentage(50, -5)).toBe(0);
    expect(getScorePercentage(Number.NaN, 100)).toBe(0);
  });

  it('clamps to 0-100', () => {
    expect(getScorePercentage(150, 100)).toBe(100);
    expect(getScorePercentage(-10, 100)).toBe(0);
  });
});

describe('getGradeColor', () => {
  it('uses the fixed cut-offs when no boundaries are given', () => {
    expect(getGradeColor(95)).toBe('text-success');
    expect(getGradeColor(80)).toBe('text-warning');
    expect(getGradeColor(40)).toBe('text-danger');
  });

  it('derives colour from the school boundary when supplied', () => {
    // Lenient scheme: 60% is a passing grade here, so it must not read as danger.
    const lenient: IGradeBoundary[] = [
      { label: 'Pass', min: 50, max: 100 },
      { label: 'Fail', min: 0, max: 49 },
    ];
    expect(getGradeColor(60, lenient)).toBe('text-success');
    expect(getGradeColor(20, lenient)).toBe('text-danger');
  });

  it('treats only the lowest tier as failing', () => {
    const plusMinus: IGradeBoundary[] = [
      { label: 'A+', min: 90, max: 100 },
      { label: 'A-', min: 80, max: 89 },
      { label: 'F', min: 0, max: 79 },
    ];
    expect(getGradeColor(95, plusMinus)).toBe('text-success');
    expect(getGradeColor(85, plusMinus)).toBe('text-success');
    expect(getGradeColor(30, plusMinus)).toBe('text-danger');
  });
});