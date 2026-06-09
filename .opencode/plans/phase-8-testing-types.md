# Phase 8 — Test Coverage & Type Hygiene

**Priority:** 🟡 Medium  
**Theme:** Close gaps in test coverage, fix type-model alignment, and add missing exports.

## Tickets

### 8.1 — Add `updatedAt` to `IStudent`, `IGrade`, `IUser` type interfaces

**Problem:** The `timestamps: true` option is set on Student, Grade, and User schemas (Mongoose auto-adds `createdAt` and `updatedAt`), but the TypeScript interfaces don't include `updatedAt`.

**Acceptance criteria:**
- [ ] Add `updatedAt: Date` to `IStudent` interface
- [ ] Add `updatedAt: Date` to `IGrade` interface
- [ ] Add `updatedAt: Date` to `IUser` interface
- [ ] Verify `createdAt` is also present on all (it is on most, but check `IGrade`)

**Files:** `types/student.ts`, `types/grade.ts`, `types/user.ts`

---

### 8.2 — Fix `FeeStructureDocument` export path resolution

**Problem:** Verify that `FeeStructureDocument` is properly exported from `lib/models/FeeStructure.ts` and that `feeStructureFilter` in `lib/api/filters.ts` resolves correctly.

**Acceptance criteria:**
- [ ] Confirm `FeeStructureDocument` is exported (line 4-6 of FeeStructure.ts — currently exported)
- [ ] Verify `feeStructureFilter` (line 189-201 of filters.ts) doesn't reference unresolved paths
- [ ] Add a test that creates a fee structure via model and verifies the document type

**Files:** `lib/models/FeeStructure.ts`, `lib/api/filters.ts`, `lib/validation/__tests__/feeStructure.test.ts` (new)

---

### 8.3 — Add tests for PATCH and DELETE handlers

**Problem:** Phase 4 added tests for GET endpoints. PATCH and DELETE handlers are untested.

**Acceptance criteria:**
- [ ] Test student PATCH — success, not found, validation error, unauthorized
- [ ] Test student DELETE — success, not found, unauthorized (admin only)
- [ ] Test staff PATCH — success, not found, validation error
- [ ] Test staff DELETE — success, not found
- [ ] Test fee structure PATCH/DELETE
- [ ] Test class PATCH/DELETE
- [ ] All tests follow the existing pattern: mock `NextRequest`, mock `getServerSession`, mock Mongoose

**Files:** New test files under `app/api/__tests__/` matching existing convention

---

### 8.4 — Add tests for finance endpoints

**Problem:** Finance endpoints (overview, generate, outstanding) have no test coverage.

**Acceptance criteria:**
- [ ] Test `GET /api/finance/overview` — returns stats, scoped to schoolId
- [ ] Test `POST /api/finance/fees/generate` — creates fees for ALL/CLASS structures, skips existing
- [ ] Test `GET /api/finance/fees/outstanding` — returns outstanding list, paginated, filterable
- [ ] Test `GET /api/finance/fees` — paginated, filterable by class/status/term/year
- [ ] Test `POST /api/finance/fees` — record payment, status auto-calculation

**Files:** New test files under `app/api/finance/__tests__/` matching existing convention

---

### 8.5 — Add tests for report card endpoints

**Problem:** Report card endpoints have no test coverage.

**Acceptance criteria:**
- [ ] Test `GET /api/academic/report-cards/template` — returns school template
- [ ] Test `PUT /api/academic/report-cards/template` — upserts template
- [ ] Test `GET /api/academic/report-cards/[studentId]` — returns aggregated grade data
- [ ] Test authorization: admin can access any, teacher only own students

**Files:** New test files under `app/api/academic/__tests__/`

---

### 8.6 — Add hook unit tests

**Problem:** Custom hooks (`useStudents`, `useStaff`, `useClasses`, `useAttendance`, `useGrades`, `useFinance`, `useApi`) have no tests.

**Acceptance criteria:**
- [ ] Test `useApi` — loading state, success response, error response, abort
- [ ] Test at least one entity hook (e.g., `useStudents`) — verify it calls `useApi` with correct URL and params
- [ ] Use `@testing-library/react-hooks` or `renderHook` from testing library

**Files:** New test files under `hooks/__tests__/`

---

### 8.7 — Fix date field type inconsistency

**Problem:** Several interfaces type date fields as `string` but runtime values are `Date` objects (from `lean()`). This causes type issues when passing to React components that expect `Date`.

**Acceptance criteria:**
- [ ] Audit `types/*.ts` for fields typed as `string` that should be `Date`:
  - `IStudent.dateOfBirth`, `enrollmentDate`, `createdAt`
  - Any others found
- [ ] Change them to `Date`
- [ ] Fix any downstream components that assume `string` (e.g., calling `.split('T')` etc.)

**Files:** `types/student.ts`, `types/attendance.ts`, `types/fee.ts`, plus impacted component files

---

## Commit strategy

One commit per ticket. Tag `phase-8-complete` when all done.
