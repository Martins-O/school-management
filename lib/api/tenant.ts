import { NextRequest } from 'next/server';

/**
 * Resolve the tenant scope for a request.
 *
 * The session is the ONLY trusted source of `schoolId` (AGENTS.md §3.3).
 * This function previously preferred the `x-school-id` request header, which is
 * attacker-controlled: for any session without a `schoolId` claim — every
 * SUPER_ADMIN — the header won outright, letting a caller choose their own
 * tenant scope.
 *
 * The header set by `resolveTenant` is intentionally NOT read here. Route
 * handlers scope their queries with the session-derived value, and every query
 * is additionally constrained by `schoolId`, so a mismatched or spoofed header
 * can no longer widen a query's reach.
 */
export function getSchoolId(_request: NextRequest, sessionSchoolId?: string): string | null {
  return sessionSchoolId ?? null;
}