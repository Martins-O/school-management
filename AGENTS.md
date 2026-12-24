# AGENTS.md — School Management SaaS

This document is the primary reference for any AI agent, developer, or contributor
working on this codebase. Read it in full before writing any code, making any
architectural decision, or touching any data model.

---

## 1. Project Overview

A multi-tenant, SaaS-based School Management System targeting **primary and secondary
schools**. The system serves two user roles: **Admins** and **Teachers**.

It is not a consumer app. It is operational software that schools depend on for
legally required record-keeping (attendance, grades, fees). Correctness and data
integrity are non-negotiable. Performance and aesthetics are secondary.

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript |
| Backend | Node.js + Next.js (App Router) + TypeScript |
| Database | MongoDB (via Mongoose) |
| Auth | NextAuth.js (JWT, role-based) |
| Hosting model | SaaS — single deployment, multiple tenants |
| Styling | Tailwind CSS |

All code is TypeScript. No JavaScript files. No `any` types without explicit
justification in a comment.

---

## 3. Multi-Tenancy — The Most Critical Constraint

This system is multi-tenant. Every school is a **tenant**. Their data must never
be visible to, or accessible by, another tenant under any circumstances.

### 3.1 Tenant Identification

Every tenant is identified by a `schoolId` (MongoDB ObjectId). This field exists
on **every document in every collection** without exception.

```typescript
// Every Mongoose schema must include this field
schoolId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'School',
  required: true,
  index: true,
}
```

### 3.2 The Tenant Isolation Rule

**Every database query must include a `schoolId` filter.**

No exceptions. No shortcuts. If a query does not scope to a `schoolId`, it is
a bug — treat it as a critical security vulnerability, not a minor issue.

```typescript
// WRONG — never do this
const students = await Student.find({ classId });

// CORRECT — always scope to tenant
const students = await Student.find({ schoolId, classId });
```

### 3.3 Enforcing Isolation

- All API route handlers must extract `schoolId` from the authenticated session,
  never from the request body or query params.
- Middleware (`withTenant`) must validate that the session `schoolId` matches the
  resource being accessed before any handler runs.
- Never accept `schoolId` as user input. It is always derived from the session.

### 3.4 Tenant Onboarding

Each school is provisioned as a new `School` document. There is no shared data
between schools — no shared class names, subject lists, fee structures, or staff.
Everything is scoped.

---

## 4. V1 Module Scope

These are the four modules in scope for V1. Do not build outside this scope
without explicit instruction.

### 4.1 Student Management
- Student profiles (name, DOB, gender, guardian contacts, enrolment date)
- Class/form group assignment
- Attendance tracking (daily, per class)
- Enrolment and withdrawal workflows

### 4.2 Academic Management
- Subject and class setup
- Timetable management
- Grade/score entry per subject per student
- Basic report card generation (PDF export)
- Academic records per student

### 4.3 Staff Management
- Staff profiles (name, role, subjects/classes assigned)
- Role-based access: `ADMIN` and `TEACHER`
- Admins see and manage everything within their school
- Teachers see only their assigned classes and students

### 4.4 Finance (Partial)
- Fee structure setup (per class or school-wide)
- Invoice generation per student
- Payment recording and tracking
- Outstanding balance reporting

**Out of scope for V1 (do not build):**
- Parent portal
- Payroll
- Exam board integrations
- Curriculum mapping

---

## 5. Project Structure

```
/
├── app/                        # Next.js App Router
│   ├── api/                    # API route handlers
│   │   ├── students/
│   │   ├── staff/
│   │   ├── academic/
│   │   └── finance/
│   ├── (dashboard)/            # Protected dashboard pages
│   │   ├── students/
│   │   ├── academic/
│   │   ├── staff/
│   │   └── finance/
│   └── auth/                   # Auth pages (login, etc.)
├── components/                 # Shared React components
│   ├── ui/                     # Base UI primitives
│   └── modules/                # Feature-specific components
├── lib/
│   ├── db/                     # MongoDB connection + Mongoose config
│   ├── models/                 # Mongoose schemas and models
│   ├── auth/                   # NextAuth config and helpers
│   └── middleware/             # withTenant, withRole, etc.
├── types/                      # Global TypeScript types and interfaces
├── hooks/                      # Custom React hooks
├── utils/                      # Pure utility functions (no side effects)
└── AGENTS.md                   # This file
```

---

## 6. Data Models — Core Schemas

These are the canonical shapes. Do not deviate without updating this file.

### School (Tenant Root)
```typescript
{
  _id: ObjectId,
  name: string,
  slug: string,              // unique, URL-safe, used for subdomain
  type: 'PRIMARY' | 'SECONDARY' | 'BOTH',
  address: string,
  contactEmail: string,
  currency: string,          // ISO 4217, e.g. "GBP", "NGN"
  studentIdPrefix: string,   // prefix for student IDs, e.g. "STU" (default)
  academicYearConfig: { currentYear: string, terms: [{ name: string, startDate: Date, endDate: Date }] },
  gradingConfig: { mode: 'PERCENTAGE' | 'LETTER', boundaries?: [{ label: string, min: number, max: number }] },
  isActive: boolean,
  createdAt: Date,
}
```

### User (Staff)
```typescript
{
  _id: ObjectId,
  schoolId: ObjectId,        // tenant scope — required
  firstName: string,
  lastName: string,
  email: string,
  passwordHash: string,
  role: 'ADMIN' | 'TEACHER' | 'SUPER_ADMIN',
  assignedClassIds: ObjectId[],
  assignedSubjectIds: ObjectId[],
  notificationPreferences: {
    defaults: { inApp: boolean, email: boolean, sms: boolean },
    overrides: Partial<Record<NotificationType, Partial<NotificationChannelPrefs>>>,
  },
  isActive: boolean,
  createdAt: Date,
}
```

### Student
```typescript
{
  _id: ObjectId,
  schoolId: ObjectId,        // tenant scope — required
  studentNumber: string,     // auto-generated e.g. "STU-2025-0001", unique per school
  firstName: string,
  lastName: string,
  dateOfBirth: Date,
  gender: 'MALE' | 'FEMALE' | 'OTHER',
  classId: ObjectId,
  level: 'PRIMARY' | 'SECONDARY',
  enrollmentDate: Date,
  status: 'ACTIVE' | 'WITHDRAWN' | 'GRADUATED',
  guardians: [{
    name: string,
    relationship: string,
    phone: string,
    email: string,
  }],
  photoData?: string,        // base64 data URI of profile photo (JPEG/PNG, ~50KB)
  createdAt: Date,
}
```

### Class
```typescript
{
  _id: ObjectId,
  schoolId: ObjectId,
  name: string,              // e.g. "Year 7A", "Primary 3"
  level: string,             // e.g. "Year 7", "Primary 3"
  academicYear: string,      // e.g. "2025/2026"
  teacherId: ObjectId,       // form/class teacher
  studentIds: ObjectId[],
}
```

### Attendance
```typescript
{
  _id: ObjectId,
  schoolId: ObjectId,
  studentId: ObjectId,
  classId: ObjectId,
  date: Date,
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED',
  recordedBy: ObjectId,      // userId of teacher/admin
  note?: string,
}
```

### Grade
```typescript
{
  _id: ObjectId,
  schoolId: ObjectId,
  studentId: ObjectId,
  subjectId: ObjectId,
  classId: ObjectId,
  term: string,              // e.g. "Term 1"
  academicYear: string,
  score: number,
  maxScore: number,
  gradedBy: ObjectId,
  createdAt: Date,
}
```

### FeeStructure
```typescript
{
  _id: ObjectId,
  schoolId: ObjectId,
  name: string,
  amount: number,
  currency: string,          // inherited from School.currency
  applicableTo: 'ALL' | 'CLASS' | 'STUDENT',
  classId?: ObjectId,        // required if applicableTo is 'CLASS'
  term: string,
  academicYear: string,
  isActive: boolean,
  createdAt: Date,
}
```

### Fee
```typescript
{
  _id: ObjectId,
  schoolId: ObjectId,
  studentId: ObjectId,
  feeStructureId: ObjectId,  // reference to FeeStructure
  description: string,
  amount: number,
  currency: string,          // ISO 4217, e.g. "GBP", "NGN"
  dueDate: Date,
  status: 'UNPAID' | 'PARTIAL' | 'PAID',
  term: string,
  academicYear: string,
  payments: [{
    amount: number,
    paidAt: Date,
    recordedBy: ObjectId,
  }],
  createdAt: Date,
}
// Compound unique: { schoolId, feeStructureId, studentId, term, academicYear }
```

### ReportCardTemplate
```typescript
{
  _id: ObjectId,
  schoolId: ObjectId,        // unique — one template per school
  logoUrl?: string,
  headerText: string,        // default: "School Report Card"
  footerText: string,
  columnLabels: {
    subject: string,         // default: "Subject"
    score: string,           // default: "Score"
    grade: string,           // default: "Grade"
    remarks: string,         // default: "Remarks"
  },
  showAttendanceSummary: boolean,
  updatedAt: Date,
}
```

---

## 7. Authentication and Authorisation

- Auth is handled by NextAuth.js with JWT strategy.
- The session JWT must contain: `userId`, `schoolId`, `role`.
- `schoolId` in the session is the single source of truth for tenant scoping.
- Role-based access:

| Action | ADMIN | TEACHER |
|---|---|---|
| Manage students | ✅ | ❌ |
| View own class students | ✅ | ✅ |
| Enter grades | ✅ | ✅ (own subjects only) |
| Mark attendance | ✅ | ✅ (own classes only) |
| Manage staff | ✅ | ❌ |
| Manage fees | ✅ | ❌ |
| View fee records | ✅ | ❌ |
| School settings | ✅ | ❌ |

- Middleware must enforce these rules at the API layer, not just the UI layer.
  Never rely on the frontend to enforce access control.

---

## 8. API Conventions

- All API routes live under `/app/api/`.
- Routes follow REST conventions: `GET /api/students`, `POST /api/students`,
  `PATCH /api/students/[id]`, `DELETE /api/students/[id]`.
- All responses use a consistent envelope:

```typescript
// Success
{ success: true, data: T }

// Error
{ success: false, error: string, code?: string }
```

- HTTP status codes must be semantically correct (200, 201, 400, 401, 403, 404, 500).
- Never return a 200 with an error inside the body.
- All inputs must be validated with Zod before reaching any handler logic.
- Pagination is required on any endpoint that returns a list. Default page size: 20.

---

## 9. Notification System

Transactional emails (welcome, receipts, reminders) use a **system-level SMTP** configuration
set via environment variables, not per-school settings.

```env
SMTP_HOST           # SMTP server hostname
SMTP_PORT           # SMTP port (default 587)
SMTP_USER           # SMTP username
SMTP_PASS           # SMTP password
EMAIL_FROM_NAME     # Fallback sender display name (e.g. "School Management")
EMAIL_FROM_ADDRESS  # Static sender email address (e.g. noreply@schoolmanagement.com)
```

- At send time, the `From:` header is constructed as `"${SchoolName}" <${EMAIL_FROM_ADDRESS}>`
  so the recipient sees the school (tenant) name as the display name.
- Emails are queued in `EmailQueue` (MongoDB) and processed asynchronously by a cron job
  (processed inline in `notify()`).
- If `SMTP_HOST` is not set, emails are silently skipped (logged as warning).
- In-app notifications (`Notification` model) are created inline and do not depend on SMTP.

---

## 10. Coding Standards

- **TypeScript strict mode** is on. No implicit `any`.
- All Mongoose models must have a corresponding TypeScript interface in `/types/`.
- No raw MongoDB queries — use Mongoose throughout.
- No business logic in React components — extract to hooks or server actions.
- All environment variables must be declared in `.env.example` with descriptions.
  Never hardcode secrets.
- Error handling: use `try/catch` on all async operations. Log errors server-side.
  Never expose stack traces to the client.
- No `console.log` in production code. Use a structured logger.

---

## 11. What Agents Must Not Do

- **Never remove the `schoolId` filter from any query.** This is the most dangerous
  change possible in this codebase.
- Never accept `schoolId` from user-controlled input (body, params, query string).
- Never build outside the V1 module scope without explicit instruction.
- Never add a new collection without a `schoolId` field and index.
- Never expose password hashes, tokens, or internal IDs in API responses.
- Never bypass the `withTenant` middleware.
- Never use `findOne` or `find` without `schoolId` scoping.

---

## 12. Resolved Architecture Decisions

All questions from initial scoping have been resolved. These are now binding
decisions — do not deviate without updating this file.

### 12.1 Currency
Each school configures a **single currency** at onboarding (ISO 4217 code, e.g.
`GBP`, `NGN`, `USD`). All fee amounts within that school are in that currency.
Cross-currency invoicing within a single school is out of scope.

The `currency` field on the `Fee` schema is inherited from `School.currency` —
it is set at invoice creation time, not entered per invoice.

### 12.2 Academic Year Structure
Academic year structure (number of terms, term names, start/end dates) is
**configurable per school**. A school configures this once at setup and it
applies to all timetabling, grading, and report card generation.

Schema addition to `School`:
```typescript
academicYearConfig: {
  currentYear: string,          // e.g. "2025/2026"
  terms: [{
    name: string,               // e.g. "Term 1", "First Semester"
    startDate: Date,
    endDate: Date,
  }]
}
```

### 12.3 Grading System
Schools choose one of two grading modes at setup:
- `PERCENTAGE` — scores stored as numbers, displayed as percentages
- `LETTER` — scores mapped to letter grades (A, B, C, D, F) via a configurable
  boundary table

The grade boundary table is configurable per school. Example:
```typescript
gradingConfig: {
  mode: 'PERCENTAGE' | 'LETTER',
  boundaries?: [{ label: string; min: number; max: number }]
  // e.g. [{ label: 'A', min: 70, max: 100 }, { label: 'B', min: 60, max: 69 }]
}
```

The `Grade` schema stores raw numeric `score` and `maxScore` always. Display
formatting (percentage or letter) is derived at render time from the school's
`gradingConfig`. Never store derived letter grades — always derive them.

### 12.4 Report Card Format
A default system template is provided. Schools can edit it (logo, header text,
footer, column labels). The template is stored per school and rendered to PDF
on demand.

Report cards are generated per student, per term, per academic year. They
aggregate all `Grade` records for that student in that term.

### 12.5 School Type — Student and Class Differentiation
When a school is type `BOTH`, students and classes are differentiated by **level**.

Add a `level` field to both `Student` and `Class`:
```typescript
level: 'PRIMARY' | 'SECONDARY'
```

Filtering by level is the mechanism for separating primary and secondary cohorts
within the same school tenant. All queries on student/class lists in a `BOTH`
school must support optional level filtering.

### 12.6 Subdomain Routing
Each school gets a unique subdomain: `{schoolSlug}.yourdomain.com`.

- `schoolSlug` is set at onboarding, must be unique, URL-safe, lowercase.
- Add `slug: string` (unique index) to the `School` schema.
- Next.js middleware reads the subdomain from the `Host` header on every request,
  resolves it to a `schoolId`, and injects `schoolId` into the request context
  for redirects and display.
- If the subdomain does not match any school, return 404.
- The session `schoolId` is the **only authoritative tenant scope**
  (§3.3, §7). API handlers never trust `x-school-id` because a client can send
  it; `lib/api/tenant.ts:getSchoolId` ignores that header. If the subdomain and
  the session claim point at different schools, the session claim wins and the
  request stays inside the session's school. Middleware strips any
  client-supplied `x-school-id`.

```typescript
// lib/middleware/resolveTenant.ts
// Runs on every request before auth
// 1. Extract subdomain from Host header
// 2. Look up School by slug
// 3. Attach schoolId to request headers for downstream use
// 4. 404 if not found
```

Local development uses `{schoolSlug}.localhost:3000` with a hosts file entry or
a proxy. Document this in README.md.

---

## 14. Module Completion Status

| Module | Status |
|---|---|
| Student Management | Complete |
| Staff Management | Complete |
| Class Management | Complete |
| Attendance | Complete |
| Academic (Subjects, Timetable, Grades) | Complete |
| Finance | Complete |
| Analytics | Complete |
| Notification System | Complete |
| Feedback | Complete |

### Academic Module Details
- **Subject**: Model with `schoolId`, `name`, `code`, `level`, `isActive`. Compound unique `{ schoolId, code }`. API: GET/POST list, PATCH/DELETE soft per ID. UI: list + inline create + deactivate.
- **Timetable**: Model with `schoolId`, `classId`, `subjectId`, `teacherId`, `dayOfWeek`, `startTime`, `endTime`, `term`, `academicYear`. Teacher scoped to own entries. API: GET (filtered), POST, PATCH, DELETE. UI: filter by class, weekly list, create/delete.
- **Grades**: Model with `schoolId`, `studentId`, `subjectId`, `classId`, `term`, `academicYear`, `score`, `maxScore`, `gradedBy`. Compound unique `{ schoolId, studentId, subjectId, term, academicYear }`. Score+maxScore only (raw) — letter grade derived at render via `utils/grading.ts:deriveLetterGrade()`. API: GET (filtered, paginated, teacher-scoped to `assignedSubjectIds`), POST bulk upsert, PATCH single. UI: class+subject+term selector → per-student score sheet with status badges.
- **Report Cards**: Model (ReportCardTemplate) with one-per-school upsert pattern. API: `GET/PUT /api/report-cards/template` (admin), `GET /api/report-cards/[studentId]` (aggregated data), `POST .../export` (single PDF), `POST /api/report-cards/export/bulk` (ZIP). PDF generation via `puppeteer` with A4 HTML template. Aggregation includes student profile, grades with derived letter grades, attendance summary (term-scoped), and class teacher name. UI: preview page with student+term selector and download button, admin template editor, admin bulk export page.
- **School Config API**: `GET /api/school` returns `academicYearConfig` and `gradingConfig`.

### Finance Module Details
- **Fee Structure**: Model with `schoolId`, `name`, `amount`, `currency` (inherited from School), `applicableTo` (`ALL`/`CLASS`/`STUDENT`), `classId` (nullable), `term`, `academicYear`, `isActive`. API: GET (paginated, filtered by term/academicYear/applicableTo), POST, PATCH, DELETE. UI: admin list with create/edit slide panel.
- **Fee (Invoice)**: Model with `schoolId`, `studentId`, `feeStructureId`, `description`, `amount`, `currency`, `dueDate`, `status` (`UNPAID`/`PARTIAL`/`PAID`), `payments[]`, `term`, `academicYear`. Compound unique `{ schoolId, feeStructureId, studentId, term, academicYear }`. API: GET (paginated, filterable by student/status/term/year/class), POST bulk generation from fee structures. UI: admin overview with stats cards (total invoiced/collected/outstanding/overdue) + outstanding list + record payment modal.
- **Invoice Generation**: Admin selects term + academic year + optional class + optional fee structures → bulk-creates fees for all matching active students. Skips existing invoices via compound unique.
- **Payment Recording**: Modal on outstanding list records partial or full payment against an invoice. Payment is appended to `payments[]` array; `status` is auto-calculated (`PARTIAL` if totalPaid < amount, `PAID` if totalPaid >= amount).
- **Outstanding Reporting**: Aggregated via `Fee.aggregate()` with `$lookup` to student and class collections. Returns paginated, sortable list. Separate endpoint for overview stats.
- **Contribution**: Finance is admin-only. No teacher access to any finance data.

### Analytics Module Details
- **API**: `GET /api/analytics` returns 6 aggregation pipelines in `Promise.allSettled`: attendance trend (monthly), grade distribution (dynamic `$switch` from school's `gradingConfig.boundaries`), fee collection trend (admin only), enrollment trend (monthly), class performance (avg score %), top performers (top 10). Teacher scoped to `assignedClassIds`/`assignedSubjectIds`. Current term auto-resolved from `GET /api/school`.
- **UI**: Filter bar (year/term/class/subject) + 2-column chart grid. Admin sees all 6 panels; teachers see 5 panels (fee chart hidden). Charts use `recharts` (stacked area, bar, composed bars+lines, horizontal bar). Loading skeletons and empty states.
- **Files**: 7 components in `components/modules/analytics/`, page at `app/(dashboard)/analytics/page.tsx`, sidebar nav item added to `components/layout/Sidebar.tsx`.

### Notification System Module Details
- **SMS (Dual Provider)**: Two REST providers (Twilio primary, AfricasTalking secondary) using native `fetch` — zero npm dependencies. Automatic failover: Twilio → AT. Enabled via `TWILIO_*` and `AT_*` env vars.
- **Email**: Transactional emails queued in `EmailQueue` (MongoDB) and processed inline in `notify()` after each send. `From:` header constructed as `"${SchoolName}" <${EMAIL_FROM_ADDRESS}>`. Silently skipped if `SMTP_HOST` is not set.
- **In-App**: `Notification` model created inline, served via `GET /api/notifications` (paginated, filtered by read/unread), marked read via `PATCH /api/notifications/[id]`. Unread count via `GET .../unread-count`.
- **Unified Orchestrator**: `lib/notification/notify.ts` — runs in-app/email/SMS channels per recipient in parallel via `Promise.allSettled`; errors logged, never thrown.
- **User Preferences**: `notificationPreferences` sub-document on User model with `defaults` (`{ inApp: true, email: true, sms: false }`) + per-type `overrides`. UI at `/settings` → Notifications tab.
- **Business Event Hooks**: Student CRUD (`STUDENT_ENROLLED`, `STUDENT_WITHDRAWN`), payments (`PAYMENT_RECEIVED`), grades (`GRADE_ENTERED`) — fire-and-forget `notify()` calls wrapped in try/catch.
- **Cron Jobs** (all in `app/api/cron/`): `fee-overdue-check` (daily midnight), `attendance-check` (weekly Mon 6AM), `timetable-reminders` (weekday mornings). Accept `Authorization: Bearer $CRON_SECRET` (Vercel Cron) or `x-internal-token: $INTERNAL_API_TOKEN` (manual/internal runner); both GET and POST work. They fail closed when neither secret is set.
- **Staff Welcome**: On staff creation, sends in-app `STAFF_CREATED` notification, queues welcome email via `buildStaffWelcomeHtml`, and falls back to SMS (if within 160 chars, e.g., `welcomeTeacher.ts` template).

## 15. Remaining Open Questions

None at this time. All scoping decisions are resolved for V1.
If new questions arise during module development, add them here before
making assumptions in code.

---

## 16. Testing

### Test Framework
- **Vitest 4.x** with in-memory MongoDB via `mongodb-memory-server`.
- **Playwright** for end-to-end browser tests.
- `globals: true` — no need to import `describe`, `it`, `expect`, `vi` in test files.
- TypeScript strict mode on for all test files.

### Test Commands
```bash
npm test                    # Unit + integration — 882 tests
npm run test:unit           # Unit only — 696 tests (fast inner loop, no DB)
npm run test:integration    # Integration only — 186 tests
npm run test:coverage       # All tests + coverage report
npm run test:e2e            # Playwright end-to-end
npm run test:e2e:ui         # Playwright interactive UI
npm run test:endpoint       # Manual API endpoint smoke tests (bash script)
npm run check:tenant-scope  # Static guard: tenant model queries need schoolId (CI runs it)
```

`npm test` runs the integration suite too. The default `vitest.config.ts`
**includes** `*.int.test.ts`; use `test:unit` for the fast signal. CI runs
`test:coverage`, so the tenant-isolation suite always executes.

### Test Structure
```
app/**/__tests__/           # Co-located API route tests
  route.test.ts             # Unit (mocked DB, mocked auth)
  *.int.test.ts             # Integration (real in-memory MongoDB)
lib/**/__tests__/           # Library tests (models, middleware, validation, utils)
utils/__tests__/            # Pure utility tests
tests/
  helpers/
    db.ts                   # In-memory MongoDB lifecycle (start/stop/clear/connect)
    seed.ts                 # Factory functions for all models
    int-utils.ts            # Session mocks and request builders
  e2e/                      # Playwright specs
    helpers/auth.ts         # NextAuth sign-in helper + skip guards
```

### Unit vs Integration vs E2E

**Unit tests** (`*.test.ts`):
- Mock all DB and auth modules via `vi.mock()`.
- Fast, no real database.
- Test route logic, validation, error handling in isolation.

**Integration tests** (`*.int.test.ts`):
- Use `mongodb-memory-server` — real MongoDB, real Mongoose queries, **real indexes**.
- Mock only `next/server` and `next-auth`.
- Test full route → model → DB pipeline, including uniqueness constraints.
- `connectTestDb` does **not** build indexes. Call `Model.createIndexes()` in
  `beforeEach` when a test depends on a unique or partial index.

**E2E tests** (`tests/e2e/*.spec.ts`):
- Drive the real app in a browser via Playwright.
- Authenticate through NextAuth: `GET /api/auth/csrf` then
  `POST /api/auth/callback/credentials`. There is **no** `/api/auth/login`
  endpoint.
- Credential-gated specs use `test.skip(!canAuthenticate(), SKIP_REASON)` so
  they appear in the report as skipped **with a reason**. Never use an early
  `return` to make a test pass vacuously.
- Set `TEST_ADMIN_EMAIL`, `TEST_ADMIN_PASSWORD`, `TEST_SCHOOL_SLUG` to enable
  them; seed the minimal E2E tenant with `npm run seed:e2e` first (idempotent;
  CI runs it against a MongoDB service before Playwright). The browser sign-in
  helper opens `/auth/login?slug=$TEST_SCHOOL_SLUG`.
- `npm run check:tenant-scope` runs in CI. It scans every `app/api/**/route.ts`
  for tenant-model queries without `schoolId`; intentional all-tenant scans
  (cron jobs, super-admin feedback, token-hash lookups) carry an explicit
  `// tenant-scope-ignore: <reason>` comment.

### Critical Integration Test Coverage

| Test File | Tests | What It Verifies |
|---|---|---|
| `students/tenant-isolation.int.test.ts` | 4 | School A can't see School B's data, cross-tenant classId rejected, scoped creation |
| `students/student-number.int.test.ts` | 4 | Student numbers are unique **per school**, not globally; partial index permits unnumbered students |
| `crud.int.test.ts` (classes) | 4 | Empty list, create, duplicate rejection, list with data |
| `crud.int.test.ts` (attendance) | 4 | Empty list, bulk record, query by classId, invalid input rejected |
| `crud.int.test.ts` (grades) | 3 | Empty list, bulk create with records array, query by class/subject/term |
| `cron/*/tenant-scoping.int.test.ts` | 6 | Cron jobs ignore another school's student, class, teacher or reminder row |
| `finance/fee-structures/role-isolation.int.test.ts` | 5 | Admin write scoping, teacher 403, cross-tenant PATCH/DELETE 404 |
| `finance/fees/generate/role-isolation.int.test.ts` | 3 | Teacher 403, invoices only for own-school students/structures |
| `academic/timetable/role-isolation.int.test.ts` | 4 | Teacher write 403, cross-tenant teacher rejected, teacher sees only own entries |
| `attendance/bulk/role-isolation.int.test.ts` | 4 | Unassigned class 403, unenrolled/cross-tenant student rejected |
| `term-remarks/role-isolation.int.test.ts` | 4 | Unassigned class 403, cross-tenant class rejected |
| `lib/api/__tests__/rateLimitDistributed.int.test.ts` | 3 | Shared MongoDB limit, concurrent cap enforced, tenant buckets separate |
| `tests/seed-e2e.int.test.ts` | 2 | E2E seed is idempotent and refreshes the admin password |

### Integration Test Conventions
- Session userId must be a valid 24-char ObjectId hex string (e.g., `'00000000000000000000000a'`).
- SchoolId in session must match the seeded school's `_id`.
- Each test file has its own `beforeAll`/`afterAll` for DB lifecycle and `beforeEach` for data cleanup.

### Coverage Thresholds
```json
{ "lines": 31, "functions": 19, "branches": 23, "statements": 30 }
```
Coverage is measured across `app/`, `lib/`, `utils/` and `hooks/` — not only
files a test happens to import. The baseline is ~28% statements: **there is no
component, page, hook or type test in the repo**, and 52 of 67 API routes still
have no test file. Treat these numbers as a floor to raise, not a target. Do not
lower them.

### Dev vs Build Output
`next dev` writes to `.next-dev/`; `next build` writes to `.next/`. Do not share
one directory between them — that corrupts the module registry and produces
spurious `__webpack_modules__[moduleId] is not a function` errors.

---

Last updated: December 2026. Update this file whenever architecture, scope, or
conventions change. An outdated AGENTS.md is worse than none.

---

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
