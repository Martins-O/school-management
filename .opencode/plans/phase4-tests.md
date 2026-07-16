# Phase 4 — Remaining Tests

## Plan

Create **10 new test files** (~180 tests). Each file below includes the source file being tested and the key mocking strategy.

---

## 1. `lib/api/__tests__/response.test.ts` (15 tests)

**Source:** `lib/api/response.ts` — Pure functions, no mocking.

| Test | Expectation |
|---|---|
| `apiSuccess` returns 200 + `{ success: true, data }` | status 200, body matches |
| `apiSuccess` accepts custom status (201) | status 201 |
| `apiCreated` returns 201 | status 201, success true |
| `apiError` returns 400 by default | status 400, `{ success: false, error }` |
| `apiError` accepts custom status + code | status 404, code present |
| `apiError` omits code when not provided | no code key |
| `apiBadRequest` returns 400 with code | status 400, error + code |
| `apiUnauthorized` default message "Unauthorized" | status 401 |
| `apiUnauthorized` custom message + code | body matches |
| `apiForbidden` default "Forbidden" | status 403 |
| `apiNotFound` default "Not found" | status 404 |
| `apiConflict` default "Conflict" | status 409 |
| `apiTooMany` default "Too many requests" | status 429 |
| `apiServerError` default "Internal server error" | status 500 |
| `apiServerError` has no `code` property | code absent |

---

## 2. `lib/validation/__tests__/idempotencyCache.test.ts` (8 tests)

**Source:** `lib/models/IdempotencyCache.ts` — Schema validation using a local schema copy.

| Test | Expectation |
|---|---|
| requires `key` | validation error on missing key |
| requires `response` | validation error on missing response |
| requires `status` | validation error on missing status |
| requires `expiresAt` | validation error on missing expiresAt |
| accepts valid document | no errors |
| has unique index on `key` | index exists with key: 1 |
| has TTL index on `expiresAt` | index exists with expireAfterSeconds: 0 |
| timestamps enabled | schema option `timestamps: true` |

---

## 3. `lib/validation/__tests__/passwordResetToken.test.ts` (9 tests)

**Source:** `lib/models/PasswordResetToken.ts` — Schema validation using a local schema copy.

| Test | Expectation |
|---|---|
| requires `email` | validation error on missing email |
| requires `schoolId` | validation error on missing schoolId |
| requires `token` | validation error on missing token |
| requires `expiresAt` | validation error on missing expiresAt |
| accepts valid document | no errors |
| has index on `schoolId` | index exists |
| has index on `token` | index exists |
| has TTL index on `expiresAt` | index exists with expireAfterSeconds: 0 |
| timestamps enabled | schema option `timestamps: true` |

---

## 4. `lib/middleware/__tests__/withTenant.test.ts` (3 tests)

**Source:** `lib/middleware/withTenant.ts`

**Mocking:**
- `next-auth` → `getServerSession` mock
- `lib/api/tenant` → `getSchoolId` mock
- `NextRequest` minimal mock

| Test | Setup | Expectation |
|---|---|---|
| no session → 401 | `getServerSession` returns null | returns `{ session: null, schoolId: null, error }`, error status 401 |
| tenant mismatch → 403 | session present, `getSchoolId` returns null | returns `{ session, schoolId: null, error }`, error status 403 |
| success path | session present, schoolId matched | returns `{ session, schoolId, error: null }` |

---

## 5. `lib/middleware/__tests__/withRole.test.ts` (6 tests)

**Source:** `lib/middleware/withRole.ts`

**Mocking:** None — pure functions, pass session objects directly.

| Test | Expectation |
|---|---|
| `requireRole(null, ['ADMIN'])` | returns Forbidden |
| `requireRole(adminSession, ['ADMIN'])` | returns null |
| `requireRole(teacherSession, ['ADMIN'])` | returns "Insufficient permissions" |
| `requireRole(teacherSession, ['ADMIN', 'TEACHER'])` | returns null |
| `requireAdmin(adminSession)` | returns null |
| `requireAdmin(teacherSession)` | returns Forbidden |

---

## 6. `lib/middleware/__tests__/withIdempotency.test.ts` (7 tests)

**Source:** `lib/middleware/withIdempotency.ts`

**Mocking:**
- `next/server` → `NextRequest` and `NextResponse`
- `lib/models/IdempotencyCache` → `findOne`, `create`
- `lib/db/connect`

| Test | Setup | Expectation |
|---|---|---|
| no header → passthrough | no `Idempotency-Key` header | handler called directly |
| cache hit → returns cached | key present, `findOne` returns doc | returns cached response without calling handler |
| cache miss → store | key present, no cache, handler returns 200 | stores in DB, returns handler response |
| 5xx → not cached | handler returns 500 | `IdempotencyCache.create` NOT called |
| non-JSON body → skip | body.clone().json() throws | `IdempotencyCache.create` NOT called |
| response cloned before read | — | `response.clone()` called |
| stores with 24h TTL | — | `expiresAt` is ~24h in future |

---

## 7. `app/api/auth/forgot-password/__tests__/route.test.ts` (9 tests)

**Source:** `app/api/auth/forgot-password/route.ts`

**Mocking:**
- `next-auth` → `getServerSession`
- `bcryptjs` → `hash` (just need the route to work end-to-end; no auth check in this route)
- `lib/models/School` → `findOne`
- `lib/models/User` → `findOne`
- `lib/models/PasswordResetToken` → `create`
- `lib/email/sendEmail` → `queueEmail`
- `lib/db/connect`

**Auth note:** No session check — route is public. Token must still be mocked for `crypto.randomUUID` (or rely on real crypto).

| Test | Setup | Expectation |
|---|---|---|
| invalid JSON body | request.json() throws | 400 "Invalid JSON body" |
| invalid email | email: "notanemail" | 400 with Zod error message |
| school not found | `School.findOne` returns null | 200 with generic message |
| user not found | school found, `User.findOne` returns null | 200 with generic message (same as above) |
| success + email queued | both found, token created | 200 generic, `queueEmail` called |
| email queue fails | `queueEmail` throws | 200 still, logger.warn called |
| bcrypt.hash fails | `bcrypt.hash` throws | 500 (caught by outer catch) |
| token created with 1h expiry | — | `expiresAt` ~1h in future |
| enumeration safety (same msg) | school missing vs user missing return same | verify messages are identical strings |

---

## 8. `app/api/auth/reset-password/__tests__/route.test.ts` (8 tests)

**Source:** `app/api/auth/reset-password/route.ts`

**Mocking:**
- `next-auth` → `getServerSession` (not used directly, but route is public)
- `bcryptjs` → `compare`, `hash`
- `lib/models/PasswordResetToken` → `find`, `findByIdAndDelete`
- `lib/models/User` → `updateOne`
- `lib/db/connect`

**Key challenge:** The route iterates all non-expired tokens and compares with bcrypt. Use `vi.mocked(bcrypt.compare)` to control which token "matches".

| Test | Setup | Expectation |
|---|---|---|
| invalid JSON body | request.json() throws | 400 |
| missing token | token: "" | 400 (Zod) |
| weak password | password: "short" | 400 (Zod min 8) |
| no matching token | all `bcrypt.compare` return false | 400 "Invalid or expired reset token" |
| success | one token matches | password updated, token deleted, 200 |
| reused token (already deleted) | `find` returns empty | 400 |
| User.updateOne failure | updateOne throws | 500 |
| bcrypt.hash uses SALT_ROUNDS=12 | — | hash called with password and 12 |

---

## 9. `app/api/students/import/__tests__/route.test.ts` (12 tests)

**Source:** `app/api/students/import/route.ts`

**Mocking:**
- `next-auth` → `getServerSession`
- `lib/api/rateLimit` → `rateLimit`
- `lib/api/tenant` → `getSchoolId`
- `lib/models/Student` → `insertMany`
- `lib/models/Class` → `find`
- `lib/db/connect`

**Key challenge:** Multipart form data. Need to mock `request.formData()` returning a `FormData`-like object.

| Test | Setup | Expectation |
|---|---|---|
| non-admin → 403 | session with TEACHER role | 403 |
| rate limited → 429 | `rateLimit` returns response | 429 |
| no file in form | formData().get('file') returns null | 400 |
| empty CSV | file has header only | 400 "CSV file is empty" |
| >500 rows | CSV with 501 data rows | 400 "Maximum 500 students per import" |
| row-level validation error | invalid gender in row | error object in `errors` array |
| class not found | classId not in classMap | error "Class not found" |
| level mismatch | student level ≠ class level | "Level does not match" error |
| successful import | valid rows, `insertMany` returns docs | `created` matches input count |
| empty rows skipped | row with empty firstName+lastName | row counted as `skipped` |
| guardians array populated | guardian fields present | guardians array has entry in doc |
| tenant mismatch | `getSchoolId` returns null | 403 |

---

## 10. `app/api/students/export/__tests__/route.test.ts` (8 tests)

**Source:** `app/api/students/export/route.ts`

**Mocking:**
- `next-auth` → `getServerSession`
- `lib/api/tenant` → `getSchoolId`
- `lib/models/Student` → `find`
- `lib/models/User` → `findOne` (for TEACHER scope)
- `lib/db/connect`

| Test | Setup | Expectation |
|---|---|---|
| unauthenticated → 401 | no session | 401 |
| tenant mismatch → 403 | `getSchoolId` returns null | 403 |
| invalid query params | `level=INVALID` | 400 |
| TEACHER role scoped | role=TEACHER, `User.findOne` returns `assignedClassIds` | filter includes `classId: { $in: [...] }` |
| successful CSV | students found | Response with `Content-Type: text/csv` and BOM |
| CSV escaping | student name contains comma | name wrapped in quotes |
| filename format | — | contains `students-` + schoolId suffix + date |
| empty export | no students | CSV with header only |

## Total

- **10 test files**
- **~85 test cases**
- **Current: 311 tests → ~396 tests**
- **20 test files → 30 test files**
