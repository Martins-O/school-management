# EDUControl — School Management System

A multi-tenant, SaaS-based School Management System targeting primary and secondary
schools. Built with **Next.js 16 (App Router)**, **MongoDB (Mongoose)**, **TypeScript (strict)**, and **Tailwind CSS**.

---

## Tech Stack

| Layer     | Technology                                  |
|-----------|---------------------------------------------|
| Frontend  | React 18 + TypeScript                       |
| Backend   | Node.js + Next.js (App Router) + TypeScript |
| Database  | MongoDB (via Mongoose)                      |
| Auth      | NextAuth.js (JWT, role-based)               |
| Licensing | SaaS — single deployment, multiple tenants  |
| PDF       | Puppeteer (server-side HTML→PDF rendering)  |
| Styling   | Tailwind CSS                                |

---

## Prerequisites

- **Node.js 22+** (see `engines` in package.json)
- **MongoDB** (local instance or [MongoDB Atlas](https://www.mongodb.com/atlas))
- **npm**

---

## Local Development Setup

### 1. Clone and install dependencies

```bash
git clone <repo-url> school-management
cd school-management
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local` and set:
- `MONGODB_URI` — your MongoDB connection string (e.g. `mongodb://localhost:27017/school-management`)
- `NEXTAUTH_SECRET` — generate one with `openssl rand -base64 32`
- `NEXTAUTH_URL` — `http://localhost:3000`
- `NEXT_PUBLIC_APP_DOMAIN` — `localhost:3000`
- `INTERNAL_API_TOKEN` — generate one with `openssl rand -base64 32`

### 3. Start MongoDB

Start MongoDB on port 27017 before you run the app. Use the local service:

```bash
sudo systemctl start mongod
```

Or run it with Docker:

```bash
docker run -d --name school-mongo -p 27017:27017 mongo:7
```

If port 27017 does not accept connections, API routes that use the database return HTTP 500.

### 4. Configure subdomain routing (hosts file)

The app uses **subdomain-based tenant routing**. Each school gets a unique subdomain
(e.g. `greenfield.localhost:3000`). The Next.js middleware extracts the subdomain
from the `Host` header on every request to resolve the tenant.

Add these entries to your `/etc/hosts` file so the subdomains resolve locally:

```
127.0.0.1 greenfield.localhost
127.0.0.1 summit.localhost
127.0.0.1 demo-school.localhost
```

On macOS / Linux, edit with `sudo nano /etc/hosts` and add the lines above.
On Windows, edit `C:\Windows\System32\drivers\etc\hosts` as Administrator.

**Reserved subdomains** (cannot be used as school slugs): `www`, `app`, `admin`.

> **Note**: When navigating to a school subdomain locally, the root path `/`
> automatically redirects to `/dashboard`.

### 5. Start the development server

```bash
npm run dev
```

> The dev server binds to `192.168.100.40:3002` (see `package.json`).

### 6. Seed the database (optional)

Creates two demo schools with comprehensive sample data. Run this to get started
quickly with realistic test data.

```bash
npm run seed
```

The seeder creates:
- **Greenfield Primary** (`greenfield.localhost:3000`) — A primary school with:
  - Admin account: `admin@greenfield.sch` / `password123`
  - 3 classes (Year 1A, Year 2A, Year 3A)
  - 10 students per class
  - Subjects (Mathematics, English, Science, etc.)
  - Timetable entries, attendance records, grades, fee structures, and invoices
- **Summit Secondary** (`summit.localhost:3000`) — A secondary school with:
  - Admin account: `admin@summit.sch` / `password123`
  - 4 classes (Year 7A, Year 8A, Year 9A, Year 10A)  
  - 10 students per class
  - Subjects (Mathematics, English, Biology, Chemistry, Physics, etc.)
  - Staff members (teachers assigned to classes/subjects)
  - Timetable, attendance, grades, fee structures, and invoices

> **Note**: Ensure your MongoDB instance is running before seeding. The seed script
> reads `MONGODB_URI` from `.env.local`.

---

### 7. Onboard a new school (optional web UI)

You can also create a new school via the web onboarding wizard at:

```
http://localhost:3000/onboarding
```

The wizard guides you through:
1. **School profile** — Name, address, type (PRIMARY / SECONDARY / BOTH), contact email
2. **Subdomain** — Choose a unique slug for your school (e.g. `my-school` → `my-school.localhost:3000`)
3. **Configuration** — Currency, academic year/terms setup, grading mode (percentage or letter grades with boundaries)
4. **Admin account** — Create the initial administrator

After submission, the school is provisioned, and you can log in at the chosen subdomain.

> **Note**: The onboarding endpoint is rate-limited to 3 attempts per IP per minute
> to prevent abuse.

---

### 8. Demo login credentials (after seeding)

| School             | URL                                | Email                     | Password      | Role    |
|--------------------|------------------------------------|---------------------------|---------------|---------|
| Greenfield Primary | `http://greenfield.localhost:3000` | `admin@greenfield.sch`    | `password123` | ADMIN   |
| Greenfield Primary | `http://greenfield.localhost:3000` | `teacher1@greenfield.sch` | `password123` | TEACHER |
| Summit Secondary   | `http://summit.localhost:3000`     | `admin@summit.sch`        | `password123` | ADMIN   |
| Summit Secondary   | `http://summit.localhost:3000`     | `teacher1@summit.sch`     | `password123` | TEACHER |

---

## Environment Variables

| Variable                 | Required | Default                 | Description                                                      |
|--------------------------|----------|-------------------------|------------------------------------------------------------------|
| `MONGODB_URI`            | Yes      | —                       | MongoDB connection string                                        |
| `NEXTAUTH_SECRET`        | Yes      | —                       | JWT signing secret (`openssl rand -base64 32`)                   |
| `NEXTAUTH_URL`           | Yes      | `http://localhost:3000` | Canonical URL for auth callbacks                                 |
| `NEXT_PUBLIC_APP_DOMAIN` | Yes      | `localhost:3000`        | Domain exposed to client (used for subdomain routing in UI)      |
| `INTERNAL_API_TOKEN`     | Yes      | —                       | Shared secret for internal API calls (`openssl rand -base64 32`) |
| `SMTP_HOST`              | No       | —                       | SMTP server hostname for transactional emails. Not set → emails skipped |
| `SMTP_PORT`              | No       | `587`                   | SMTP server port                                                  |
| `SMTP_USER`              | No       | —                       | SMTP username                                                     |
| `SMTP_PASS`              | No       | —                       | SMTP password                                                     |
| `EMAIL_FROM_NAME`        | No       | `School Management`     | Sender display name for transactional emails                      |
| `EMAIL_FROM_ADDRESS`     | No       | `noreply@schoolmanagement.com` | Sender address for transactional emails                    |
| `LOG_LEVEL`              | No       | `info`                  | Structured logger level: `trace`, `debug`, `info`, `warn`, `error` |
| `SEED_TOKEN`             | No       | —                       | One-time token for provisioning super admin on production         |
| `SENTRY_DSN`             | No       | —                       | Sentry DSN (server/edge). If unset, Sentry is disabled |
| `NEXT_PUBLIC_SENTRY_DSN` | No       | —                       | Sentry DSN exposed to the browser client |
| `SENTRY_ORG`             | No       | —                       | Sentry organization slug |
| `SENTRY_PROJECT`         | No       | —                       | Sentry project slug |
| `SENTRY_AUTH_TOKEN`      | No       | —                       | Sentry auth token for source map upload |

All variables are documented in `.env.example`.

---

## Scripts

| Command                                                           | Description                             |
|-------------------------------------------------------------------|-----------------------------------------|
| `npm run dev`                                                     | Start the Next.js development server    |
| `npm run build`                                                   | Create a production build               |
| `npm start`                                                       | Start the production server             |
| `npm run lint`                                                    | Run ESLint across the codebase          |
| `npm test`                                                        | Run Vitest test suite (unit + integration) |
| `npm run seed`                                                    | Seed the database with two demo schools |
| `npm run typecheck`                                               | Run TypeScript compiler check (`tsc --noEmit`) |
| `npm run test:unit`                                               | Unit tests only (fast, no DB) |
| `npm run test:integration`                                        | Integration tests only (in-memory MongoDB) |
| `npm run test:coverage`                                           | All tests + coverage report |
| `npx tsx --env-file .env.local scripts/drop-tenant.ts <schoolId>` | Delete all data for a specific tenant   |

---

## Project Structure

```
app/
├── api/                      # API route handlers
│   ├── students/
│   ├── staff/
│   ├── academic/
│   ├── finance/
│   ├── attendance/
│   ├── classes/
│   ├── report-cards/
│   ├── feedback/
│   ├── notifications/
│   ├── school/
│   ├── dashboard/
│   ├── cron/                 # Cron job endpoints
│   ├── onboarding/           # School onboarding (public)
│   └── internal/             # Internal service endpoints
├── (dashboard)/              # Protected dashboard pages
│   ├── students/
│   ├── academic/
│   ├── staff/
│   ├── finance/
│   ├── attendance/
│   ├── classes/
│   ├── report-cards/
│   ├── notifications/
│   ├── feedback/
│   ├── settings/             # School settings (admin only)
│   └── dashboard/            # Dashboard overview
├── auth/                     # Auth pages (login)
├── onboarding/               # Public onboarding wizard
├── portal/                   # Public portal pages
├── layout.tsx
├── page.tsx
├── loading.tsx
└── error.tsx
components/                   # Shared React components
├── ui/                       # Base UI primitives
└── modules/                  # Feature-specific components
lib/
├── models/                   # Mongoose schemas
├── middleware/                # Auth & tenant middleware
├── auth/                     # NextAuth configuration
├── db/                       # Database connection
├── email/                    # Email templates & queue processing
├── api/                      # API response helpers
├── logger.ts                 # Structured logger
└── validation/               # Zod validation schemas
types/                        # TypeScript interfaces
utils/                        # Pure utility functions
hooks/                        # Custom React hooks
scripts/
├── seed-full.ts              # Database seeder
└── drop-tenant.ts            # Tenant data deletion
```

---

## Modules

### Student Management
Student profiles (name, DOB, gender, guardian contacts), class/form group assignment,
attendance tracking (daily, per class), enrolment and withdrawal workflows.

### Academic Management
Subject and class setup, timetable management, grade/score entry per subject per student,
report card generation (PDF export), academic records per student.

### Staff Management
Staff profiles (name, role, subjects/classes assigned), role-based access (ADMIN / TEACHER),
teacher scoping to assigned classes and subjects only.

### Finance
Fee structure setup (per class or school-wide), invoice generation per student,
payment recording and tracking, outstanding balance reporting.

### School Onboarding & Settings
Multistep onboarding wizard (school details, subdomain, currency, academic year,
grading config, admin account creation). Settings panel for school profile, academic year
configuration, grading mode/boundaries, and tenant deactivation (danger zone).

### Notifications & Operations
- **Feedback inbox** — Students/parents submit feedback; admins review and resolve
- **Fee reminders** — Automated SMS reminders via Twilio (cron-based, queued)
- **Bulk re-enrolment** — Wizard for reactivating withdrawn students for a new term
- **Bulk withdrawal** — Wizard for withdrawing graduated/leaving students
- **Email queue** — Async email processing (welcome emails, receipts, reminders)
- **In-app notifications** — Real-time notifications via the `Notification` model

---

## API Conventions

- All routes follow REST conventions: `GET`, `POST`, `PATCH`, `DELETE`
- Consistent response envelope:
  - Success: `{ success: true, data: T }`
  - Error: `{ success: false, error: string, code?: string }`
- All list endpoints support pagination (default page size: 20)
- All inputs validated with Zod before reaching handler logic
- All database queries scoped to `schoolId` (multi-tenant isolation)
- Authentication via NextAuth.js JWT session; role-based access enforced at API layer

---

## Deployment

Deploy to [Vercel](https://vercel.com/):

1. Push the repo to GitHub
2. Import into Vercel
3. Set environment variables (`MONGODB_URI`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `NEXT_PUBLIC_APP_DOMAIN`, `INTERNAL_API_TOKEN`)
4. Update `NEXT_PUBLIC_APP_DOMAIN` to your production domain (e.g. `schools.com`)
5. Configure wildcard DNS `*.schools.com` → your Vercel deployment

For production, configure a proper MongoDB instance (Atlas or self-hosted).

### Environments

| Branch | Vercel Target | Purpose |
|---|---|---|
| `main` | Production | Live SaaS |
| `indev` | Preview | Staging / integration testing |
| PR to `main` | Preview | Pre-merge QA |

Preview deployments use Vercel's built-in preview URLs (e.g. `school-management-abc123.vercel.app`).

Set the following Vercel environment variables **per environment** (Settings → Environment Variables → Environment):

- **Preview**: Use a dedicated `MONGODB_URI` pointing to a staging database (e.g. `mongodb+srv://...school-management-staging`)
- **Production**: Use the production MongoDB instance

### Required GitHub Secrets

| Secret | Purpose |
|---|---|
| `VERCEL_TOKEN` | Vercel deploy token (Settings → Tokens) |
| `RENDER_DEPLOY_HOOK` | Render deploy hook for PDF converter service |

### PDF Converter (Render)

The PDF converter runs as a separate Docker service on [Render](https://render.com/):

1. The `Dockerfile` builds a Chromium-based container for Puppeteer PDF rendering
2. `render.yaml` defines the service (free tier)
3. On push to `main`, `.github/workflows/docker.yml` triggers a Render redeploy if Dockerfile/server/lib files changed
4. Set `ALLOWED_ORIGIN` env var in Render to your Vercel deployment URL
