# Phase 5 — Security & Data Integrity

**Priority:** 🔴 Critical  
**Theme:** Fix the most dangerous issues first — tenant isolation, data integrity, and security vulnerabilities.

## Tickets

### 5.1 — Authoritative Tenant Resolution — Wire `x-school-id` into API routes

**Problem:** `lib/middleware/resolveTenant.ts` resolves subdomain → schoolId and sets `x-school-id` header, but:
1. No `app/middleware.ts` exists — `resolveTenant` is never invoked as Next.js edge middleware
2. Every API route uses `session.user.schoolId` instead of reading `x-school-id` from headers
3. Per AGENTS.md §11.6, the middleware-resolved `schoolId` should be authoritative

**Scope:** 48+ API route files in `app/api/`

**Acceptance criteria:**
- [ ] Create `app/middleware.ts` that calls `resolveTenant()` on every `app/api/` request
- [ ] Create `lib/api/tenant.ts` helper `getSchoolId(request)` to extract schoolId from headers
- [ ] All API routes swap `session.user.schoolId` → `getSchoolId(request)`
- [ ] Internal `/api/internal/*` routes excluded from tenant resolution
- [ ] 404 returned for unknown subdomains
- [ ] All 269+ existing tests pass

**Files:** `app/middleware.ts` (new), `lib/api/tenant.ts` (new), all `app/api/**/route.ts` files

---

### 5.2 — Add `classId` field to Fee schema

**Problem:** `Fee` schema has no `classId` field, but `feeFilter` (line 184) and outstanding endpoint (line 44) apply `classId` filters. MongoDB silently ignores filters on non-existent fields — filtering by class returns **all fees** with no error.

**Scope:** Model + type + filter verification

**Acceptance criteria:**
- [ ] `Fee` schema gains optional `classId: ObjectId` field
- [ ] `IFee` type updated with `classId`
- [ ] Filtering by `classId` returns only matching fees
- [ ] Outstanding report filtered by `classId` returns correct totals
- [ ] Compound unique index preserved
- [ ] Existing fees without `classId` handled gracefully (null)

**Files:** `lib/models/Fee.ts`, `types/fee.ts`

---

### 5.3 — Add Mongoose pre-save hook for User password hashing

**Problem:** No `pre('save')` hook on User model. Both onboarding and staff creation happen to hash manually, but any future code path that misses this stores passwords in plaintext.

**Acceptance criteria:**
- [ ] `Schema.pre('save')` hook hashes `passwordHash` via `bcrypt.hash()` when modified
- [ ] Salt rounds = 12 (matching existing convention)
- [ ] `this.isModified('passwordHash')` guard prevents double-hashing
- [ ] Existing manual `bcrypt.hash` calls can be simplified
- [ ] Unit test: create User without pre-hashing → stored password is hashed

**Files:** `lib/models/User.ts`, optionally `app/api/onboarding/route.ts`, `app/api/staff/route.ts`

---

### 5.4 — Handle `STUDENT` applicableTo in invoice generation

**Problem:** FeeStructure accepts `applicableTo: 'ALL' | 'CLASS' | 'STUDENT'`, but generation logic only handles `ALL` and `CLASS`. `STUDENT` fee structures are silently skipped with no error.

**Acceptance criteria (Option B — remove from V1):**
- [ ] Remove `'STUDENT'` from FeeStructure model enum
- [ ] Remove `'STUDENT'` from Zod validation (`generateFeesSchema`)
- [ ] Remove `'STUDENT'` from `FeeApplicableTo` type
- [ ] Existing `STUDENT` structures handled (deactivate or set to `ALL`)

**Files:** `lib/models/FeeStructure.ts`, `lib/validation/fee.ts`, `types/feeStructure.ts`, `app/api/finance/fees/generate/route.ts`

---

### 5.5 — Cross-tenant JWT replay — session vs middleware schoolId validation

**Problem:** After 5.1, API routes trust `x-school-id` from middleware. If a JWT from school A is replayed against school B's subdomain, the middleware would set `x-school-id: B` but `session.user.schoolId: A`. This mismatch must be detected.

**Acceptance criteria:**
- [ ] Create `validateTenant(session, request)` helper that compares `session.user.schoolId` with `x-school-id`
- [ ] Return 403 "Tenant mismatch" when values disagree
- [ ] Unauthenticated routes (login, onboarding) skip validation
- [ ] Missing `x-school-id` handled explicitly (not null/undefined schoolId)

**Files:** `lib/api/tenant.ts` (extend with validateTenant), all `app/api/**/route.ts` files

---

## Ordering

1. **5.1** — Wire the middleware first (foundational)
2. **5.5** — Add session validation next (depends on 5.1)
3. **5.2** — Fix Fee classId filter (independent)
4. **5.3** — Add password hashing hook (independent)
5. **5.4** — Fix STUDENT applicableTo (independent)

## Commit strategy

One commit per ticket. Tag `phase-5-complete` when all done.
