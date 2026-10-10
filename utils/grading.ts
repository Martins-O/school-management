import type { IGradeBoundary } from '@/types/school';

/**
 * Map a raw score to a letter grade using a school's configured boundaries.
 *
 * Grades are legally required record-keeping, so the fallback behaviour here
 * matters. The previous implementation fell through to a hardcoded `'F'`
 * whenever no band matched, which silently corrupted report cards:
 *
 *   - a top band configured as `{ label: 'A+', min: 90, max: 95 }` rendered a
 *     perfect 100% score as **F**,
 *   - `score > maxScore` produced a percentage above 100 and also fell
 *     through to **F**,
 *   - any gap in the boundary table produced **F**.
 *
 * Boundaries are tiers, not a lookup table, so an out-of-range percentage now
 * snaps to the nearest tier instead of being relabelled as a failure.
 */
export function deriveLetterGrade(
  score: number,
  maxScore: number,
  boundaries: IGradeBoundary[]
): string {
  if (!boundaries || boundaries.length === 0) return '';
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) return '';

  // Clamp to a sane range so an out-of-bounds score cannot escape the tiers.
  const rawPct = (score / maxScore) * 100;
  const pct = Math.min(100, Math.max(0, rawPct));

  const sorted = [...boundaries].sort((a, b) => b.min - a.min);

  for (const b of sorted) {
    if (pct >= b.min && pct <= b.max) {
      return b.label;
    }
  }

  // Above every band (e.g. top band capped below 100): use the top tier.
  if (pct > sorted[0].max) return sorted[0].label;
  // Below every band: use the bottom tier.
  const lowest = sorted[sorted.length - 1];
  if (pct < lowest.min) return lowest.label;

  // Inside the overall range but in a gap between bands: nearest tier.
  return nearestBoundary(pct, sorted).label;
}

function nearestBoundary(pct: number, sorted: IGradeBoundary[]): IGradeBoundary {
  let best = sorted[0];
  let bestDistance = Infinity;

  for (const b of sorted) {
    // Distance to the band's midpoint.
    const midpoint = (b.min + b.max) / 2;
    const distance = Math.abs(pct - midpoint);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = b;
    }
  }

  return best;
}

export function getScorePercentage(score: number, maxScore: number): number {
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((score / maxScore) * 100)));
}

/**
 * Colour for a percentage.
 *
 * When the school has configured boundaries, colour is derived from the tier the
 * score falls into so a custom scheme (for example A+/A-/B+) is coloured
 * consistently with the report card. Falls back to the fixed 90/75 cut-offs
 * only when no boundaries are supplied.
 */
export function getGradeColor(
  pct: number,
  boundaries?: IGradeBoundary[]
): string {
  if (boundaries && boundaries.length > 0) {
    const label = deriveLetterGrade(pct, 100, boundaries);
    if (!label) return 'text-danger';

    // The bottom tier reads as failing, everything above it does not.
    const sorted = [...boundaries].sort((a, b) => a.min - b.min);
    const lowestLabel = sorted[0].label;
    return label === lowestLabel ? 'text-danger' : 'text-success';
  }

  if (pct >= 90) return 'text-success';
  if (pct >= 75) return 'text-warning';
  return 'text-danger';
}