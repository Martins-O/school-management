# Phase 7 — UI Consistency

**Priority:** 🟡 Medium  
**Theme:** Wire existing UI primitives into actual usage, fix stats computation, and eliminate dead patterns.

## Tickets

### 7.1 — Wire Toast system into all mutation flows

**Problem:** `components/ui/Toast.tsx` (95 lines) exists with a full `useToast` hook (`success`, `error`, `warning`, `info` methods), wrapped in `Providers`, but **zero pages import it**. All mutation feedback uses `alert()` or inline messages.

**Acceptance criteria:**
- [ ] Replace all `alert()` calls in page components with `toast.success()` / `toast.error()`
- [ ] Add toast calls to all mutation event handlers (create, update, delete actions)
- [ ] Ensure toast auto-dismisses (already implemented in Toast component)
- [ ] Pages to update: at minimum — students, staff, classes, attendance, grades, finance structures, finance fees

**Note:** Existing `alert()` calls to search for:
```
grep -rn "alert(" app/ --include="*.tsx" --include="*.ts"
```

**Files:** All `app/(dashboard)/**/page.tsx` files that perform mutations

---

### 7.2 — Wire ConfirmModal into all destructive actions

**Problem:** `components/ui/ConfirmModal.tsx` (44 lines) exists but **zero pages use it**. Destructive actions use native `confirm()` (at least 2 pages: staff and finance structures).

**Acceptance criteria:**
- [ ] Replace all `confirm()` calls with `ConfirmModal`
- [ ] Add `ConfirmModal` state management (open/close, callback) to relevant pages
- [ ] Pages to update: staff page (line 86), finance structures page (line 107), and any others found

**Files:** `app/(dashboard)/staff/page.tsx`, `app/(dashboard)/finance/structures/page.tsx`, plus any other pages using `confirm()`

---

### 7.3 — Replace inline empty states with `<EmptyState>` component

**Problem:** 3+ pages use inline `<div>` elements with hardcoded text instead of the reusable `<EmptyState>` component.

**Acceptance criteria:**
- [ ] Replace inline empty state in `classes/page.tsx` (lines 68-72) with `<EmptyState>`
- [ ] Replace inline empty state in `attendance/page.tsx` (lines 218-223, 320-324)
- [ ] Replace inline empty state in `academic/grades/page.tsx` (lines 381-388)

**Files:** `app/(dashboard)/classes/page.tsx`, `app/(dashboard)/attendance/page.tsx`, `app/(dashboard)/academic/grades/page.tsx`

---

### 7.4 — Fix Staff stats (paginated count + remove fabricated fallbacks)

**Problem:** `app/(dashboard)/staff/page.tsx` computes `activeStaffCount`, `teacherCount`, and `adminCount` from the **current page only** (client-side filter). When pagination hides data, it falls back to fabricated estimates (60/40 split for teachers/admins, or `totalStaffCount - 1`).

**Acceptance criteria:**
- [ ] Add `activeCount`, `teacherCount`, `adminCount` to the staff API response (server-side aggregation)
- [ ] Update the page to use server-computed counts instead of client-side filtering
- [ ] Remove the fabricated fallback values
- [ ] Or, as a lighter fix: compute stats from the full dataset before pagination

**Files:** `app/api/staff/route.ts`, `app/(dashboard)/staff/page.tsx`

---

### 7.5 — Fix Active Rate card (Students) — show real active percentage

**Problem:** `app/(dashboard)/students/page.tsx:279` always shows `'100%'` for Active Rate when `totalStudentsCount > 0`, ignoring actual student status. The computed `activeStudentsCount` (line 175) exists but is never displayed.

**Acceptance criteria:**
- [ ] Replace hardcoded `'100%'` with computed `activeStudentsCount / totalStudentsCount * 100`
- [ ] Add server-side `activeCount` to students API response (or compute from current page data)
- [ ] Similarly fix Primary/Secondary cohort stats (lines 240-241, 259-260) which fabricate values when current page has no matching students

**Files:** `app/(dashboard)/students/page.tsx`, `app/api/students/route.ts` (optional — add activeCount to response)

---

### 7.6 — Refactor onboarding page (extract sub-components)

**Problem:** `app/onboarding/page.tsx` is **1102 lines** — a monolithic client component with multi-step form logic, validation, and rendering all in one file.

**Acceptance criteria:**
- [ ] Extract each onboarding step into its own component file under `components/modules/onboarding/`
- [ ] Extract the form state machine into a custom hook `useOnboardingForm`
- [ ] Keep page as thin orchestrator (~50 lines)
- [ ] No functional changes — just code organization

**Files:** `app/onboarding/page.tsx` (refactor), `components/modules/onboarding/` (new directory with step components), `hooks/useOnboardingForm.ts` (new)

---

### 7.7 — Wire notification system (Topbar)

**Problem:** The Topbar notification icon is populated with hardcoded/mock data. No API integration exists for real notifications.

**Note:** Per AGENTS.md §4, notification systems are **out of scope for V1**. Mark this as a known limitation and optionally add a stub comment in the Topbar component. Alternatively, remove the notification icon from the Topbar to avoid user confusion.

**Acceptance criteria:**
- [ ] Add a comment in the Topbar component noting that notifications are deferred to post-V1
- [ ] Or remove the bell/notification icon if it's misleading

**Files:** `components/modules/Topbar.tsx` or equivalent

---

## Commit strategy

One commit per ticket. Tag `phase-7-complete` when all done.
