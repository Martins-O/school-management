/**
 * Build the academic year dropdown options.
 * Uses the school's configured current year, then adds the previous year and
 * the next two years so staff can plan classes ahead.
 */
export function getAcademicYearOptions(
  currentYear?: string | null,
  extra: string[] = []
): string[] {
  const years = new Set<string>();
  const trimmed = (currentYear ?? '').trim();
  const match = trimmed.match(/^(\d{4})\s*[/-]\s*(\d{4})$/);
  const start = match ? Number(match[1]) : defaultStartYear();

  for (let offset = -1; offset <= 2; offset += 1) {
    years.add(`${start + offset}/${start + offset + 1}`);
  }

  if (trimmed) years.add(trimmed);
  for (const value of extra) {
    const clean = value.trim();
    if (clean) years.add(clean);
  }

  return Array.from(years).sort();
}

function defaultStartYear(): number {
  const now = new Date();
  // Most school years start in September. Before then, the year starts last year.
  return now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
}
