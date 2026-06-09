# Phase 6 — API Hardening & Security

**Priority:** 🟠 High  
**Theme:** Add defense-in-depth layers — rate limiting, input sanitization, security headers, and fixing open redirects.

## Tickets

### 6.1 — Add rate limiting to mutation endpoints

**Problem:** Only the onboarding endpoint has rate limiting (3 req/min per IP). All POST/PATCH/DELETE endpoints are unprotected against brute force and abuse.

**Acceptance criteria:**
- [ ] Rate limiting middleware or wrapper created in `lib/api/rateLimit.ts`
- [ ] Rate limit applied to all mutation endpoints (POST, PATCH, DELETE)
- [ ] Default limit: 60 req/min per IP (configurable via env)
- [ ] Uses in-memory store (simple Map with TTL — no external deps needed for V1)
- [ ] Returns `429 Too Many Requests` with `Retry-After` header
- [ ] Rate limiter can be bypassed in tests via env flag or mockable store

**Files:** `lib/api/rateLimit.ts` (new), all `app/api/**/route.ts` mutation handlers

---

### 6.2 — Escape `$regex` search input (ReDoS protection)

**Problem:** `studentFilter` (line 28-31) and `staffFilter` (line 52-57) pass user-supplied `search` param directly into MongoDB `$regex` without escaping. A malicious input like `(?:a|a){100,}` could cause catastrophic backtracking.

**Acceptance criteria:**
- [ ] Create `escapeRegex(str: string): string` utility in `lib/utils/escapeRegex.ts`
- [ ] Apply to all `$regex` patterns in filter builders
- [ ] Escape at minimum: `.`, `*`, `+`, `?`, `[`, `]`, `(`, `)`, `{`, `}`, `^`, `$`, `|`, `\`
- [ ] Unit test: verify escaped string matches literal characters only

**Files:** `lib/utils/escapeRegex.ts` (new), `lib/api/filters.ts`

---

### 6.3 — Add security headers (CSP, X-Frame-Options, etc.)

**Problem:** `next.config.mjs` is entirely empty — no security headers are configured. No Content Security Policy, X-Frame-Options, HSTS, or X-Content-Type-Options.

**Acceptance criteria:**
- [ ] Configure `headers()` in `next.config.mjs` with security headers
- [ ] CSP configured with appropriate directives (at minimum: restrict script-src, style-src, img-src)
- [ ] `X-Frame-Options: DENY`
- [ ] `X-Content-Type-Options: nosniff`
- [ ] `Referrer-Policy: strict-origin-when-cross-origin`
- [ ] `Strict-Transport-Security: max-age=63072000` (for production)
- [ ] CSP reports to a `/.well-known/csp-violations` endpoint (optional for V1)

**Files:** `next.config.mjs`

---

### 6.4 — Fix Student PATCH to exclude passwordHash

**Problem:** `app/api/students/[id]/route.ts` PATCH handler (line 161) does `.findOneAndUpdate()` on the **Student model** — which doesn't have `passwordHash`. However, the nearby **User** model's routes (staff) correctly use `.select('-passwordHash')`. The student endpoint itself is not vulnerable, but the pattern inconsistency is misleading. Verify and add explicit protection.

**Acceptance criteria:**
- [ ] Add `.select('-passwordHash')` to all User-related queries in staff and student routes
- [ ] Audit all `.find()`, `.findOne()`, `.findOneAndUpdate()` calls on User model for passwordHash exposure
- [ ] Verify student PATCH endpoint is safe (already uses Student model, not User)

**Files:** `app/api/staff/route.ts`, `app/api/staff/[id]/route.ts`, `app/api/students/[id]/route.ts` (verify)

---

### 6.5 — Fix PATCH date string → Date conversion inconsistency

**Problem:** POST handlers wrap date fields in `new Date()`, but PATCH handlers pass raw string values from Zod validation. This can cause type mismatches and inconsistent storage.

**Acceptance criteria:**
- [ ] Find all PATCH handlers accepting date fields (student, attendance, fee dates)
- [ ] Convert date strings to `Date` objects before `$set`
- [ ] Or add transform in Zod schema to coerce strings to dates

**Files:** `app/api/students/[id]/route.ts`, `app/api/attendance/[id]/route.ts`, `app/api/finance/fees/[id]/route.ts`, `lib/validation/student.ts`

---

### 6.6 — Remove open redirect risk in NextAuth callback

**Problem:** `authOptions.ts:87-103` contains complex URL validation for the auth callback URL. If the validation logic has an edge case, it could allow open redirect.

**Acceptance criteria:**
- [ ] Review callback URL validation logic in `lib/auth/authOptions.ts`
- [ ] Ensure only relative URLs or URLs matching `NEXT_PUBLIC_APP_DOMAIN` are allowed
- [ ] Add unit test for callback URL validation with known bypass patterns
- [ ] Add warning log when a suspicious callback URL is rejected

**Files:** `lib/auth/authOptions.ts`

---

## Commit strategy

One commit per ticket. Tag `phase-6-complete` when all done.
