import type { IGradeBoundary } from '@/types/school';

export function deriveLetterGrade(
  score: number,
  maxScore: number,
  boundaries: IGradeBoundary[]
): string {
  const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;

  const sorted = [...boundaries].sort((a, b) => b.min - a.min);

  for (const b of sorted) {
    if (pct >= b.min && pct <= b.max) {
      return b.label;
    }
  }

  return 'F';
}
