# Phase 9 — Report Cards & Polish

**Priority:** 🟢 Low  
**Theme:** Complete the report card module (PDF generation, bulk export) and address remaining polish items.

## Tickets

### 9.1 — Test Puppeteer PDF generation pipeline

**Problem:** The report card PDF export endpoint (`POST /api/academic/report-cards/export`) uses Puppeteer for HTML→PDF conversion. This pipeline has no test coverage.

**Acceptance criteria:**
- [ ] Write an integration test that mocks `puppeteer.launch` and verifies the HTML template is correct
- [ ] Verify the HTML template includes: student name, class, term, grades with letter grades, attendance summary, teacher name
- [ ] Verify the A4 page format configuration
- [ ] Test error handling: what happens if Puppeteer is not installed/chromium not found

**Files:** `app/api/academic/report-cards/export/route.ts` (test), `lib/utils/reportCardTemplate.ts` (if exists)

---

### 9.2 — Buld export endpoint (ZIP)

**Problem:** AGENTS.md §12 mentions `POST /api/report-cards/export/bulk` (ZIP) but it may not be implemented or tested.

**Acceptance criteria:**
- [ ] Verify endpoint exists and works
- [ ] Verify it generates a ZIP file containing individual PDFs per student
- [ ] Verify content-type and content-disposition headers are correct
- [ ] Test error handling: empty results, large batch

**Files:** `app/api/academic/report-cards/export/bulk/route.ts` (or equivalent)

---

### 9.3 — Add student graduate/re-activate from UI

**Problem:** The Student API supports `status: 'GRADUATED'` and `status: 'ACTIVE'` transitions, but the UI has no button/action to graduate or re-activate a student.

**Acceptance criteria:**
- [ ] Add "Graduate" action button on student detail/edit page (admin only)
- [ ] Add "Re-activate" action for withdrawn/graduated students
- [ ] Show confirmation modal before action
- [ ] Show success toast after action
- [ ] Verify the action via PATCH to `/api/students/[id]` with `{ status: 'GRADUATED' }` or `{ status: 'ACTIVE' }`

**Files:** `app/(dashboard)/students/[id]/page.tsx` or `app/(dashboard)/students/page.tsx`

---

### 9.4 — Remove dead `create/page.tsx` redirect

**Problem:** There's a `create/page.tsx` that exists solely to redirect to `new/page.tsx`. This is unnecessary — routes should use one convention.

**Acceptance criteria:**
- [ ] Find and remove `app/(dashboard)/students/create/page.tsx` (or any other `create/page.tsx`)
- [ ] Update any links pointing to `/students/create` to point to `/students/new`
- [ ] Ensure the redirect page is removed, not just the content

**Files:** Search for `create/page.tsx` patterns across dashboard directories and remove

---

### 9.5 — Fix "Forgot password" button (non-functional)

**Problem:** The login page has a "Forgot password?" button with no handler wired.

**Note:** Per AGENTS.md §4, notification systems (including password reset emails) are **out of scope for V1**. Options:
- [ ] Option A: Remove the button to avoid user confusion
- [ ] Option B: Add a toast saying "Password reset is not yet available. Contact your school administrator."
- [ ] Option C: Add a placeholder link to a future `/auth/reset-password` page

**Files:** `app/auth/login/page.tsx` or equivalent

---

### 9.6 — Fee amount validation consistency

**Problem:** Create fee structure validation uses `> 0.01` while payment recording uses `>= 0.01`. This minor inconsistency could cause edge cases where a fee structure with `amount: 0.01` is accepted but a payment of `0.01` is rejected.

**Acceptance criteria:**
- [ ] Audit fee amount validation in `lib/validation/fee.ts` and `lib/validation/feeStructure.ts`
- [ ] Make them consistent (both `>= 0.01` or both `> 0.01` — recommend `>= 0.01` for both)
- [ ] Add a test for the boundary value

**Files:** `lib/validation/fee.ts`, `lib/validation/feeStructure.ts`

---

## Commit strategy

One commit per ticket. Tag `phase-9-complete` when all done.
