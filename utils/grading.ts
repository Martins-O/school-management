import type { IGradeBoundary } from '@/types/school';

export function deriveLetterGrade(
  score: number,
  maxScore: number,
  boundaries: IGradeBoundary[]
): string {
  if (boundaries.length === 0) return '';

  const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;

  const sorted = [...boundaries].sort((a, b) => b.min - a.min);

  for (const b of sorted) {
    if (pct >= b.min && pct <= b.max) {
      return b.label;
    }
  }

  return 'F';
}

export function getScorePercentage(score: number, maxScore: number): number {
  if (maxScore <= 0) return 0;
  return Math.round((score / maxScore) * 100);
}

export function getGradeColor(pct: number): string {
  if (pct >= 90) return 'text-success';
  if (pct >= 75) return 'text-warning';
  return 'text-danger';
}
