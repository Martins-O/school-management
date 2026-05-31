export interface GradeBoundary {
  label: string;
  min: number;
  max: number;
}

export function deriveLetterGrade(
  score: number,
  maxScore: number,
  boundaries: GradeBoundary[]
): string {
  if (maxScore <= 0) return 'F';
  const pct = (score / maxScore) * 100;
  for (const b of boundaries) {
    if (pct >= b.min && pct <= b.max) return b.label;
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
