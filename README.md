# School Management SaaS

A multi-tenant, SaaS-based School Management System targeting primary and secondary
schools. Built with **Next.js 14**, **MongoDB**, **TypeScript**, and **Tailwind CSS**.

---

## Tech Stack

| Layer     | Technology                                  |
|-----------|---------------------------------------------|
| Frontend  | React 18 + TypeScript                       |
| Backend   | Node.js + Next.js (App Router) + TypeScript |
| Database  | MongoDB (via Mongoose)                      |
| Auth      | NextAuth.js (JWT, role-based)               |
| Licensing | SaaS — single deployment, multiple tenants  |
| Styling   | Tailwind CSS                                |

---

## Prerequisites

- **Node.js 18+**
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
- `APP_DOMAIN` — `localhost:3000`

### 3. Configure subdomain routing (hosts file)

The app uses subdomain-based tenant routing (e.g. `greenfield.localhost:3000`).
Add these entries to your `/etc/hosts` file:

```
127.0.0.1 greenfield.localhost
127.0.0.1 summit.localhost
127.0.0.1 demo-school.localhost
```

On macOS / Linux, edit with `sudo nano /etc/hosts` and add the lines above.
On Windows, edit `C:\Windows\System32\drivers\etc\hosts` as Administrator.

This maps school subdomains to your local dev server.

### 4. Start the development server

```bash
npm run dev
```

### 5. Seed the database (optional)

Creates two test schools with sample data including students, classes, subjects,
attendance records, grades, fee structures, and invoices.

```bash
npm run seed
```

---

## Environment Variables

| Variable          | Required | Default                 | Description                                    |
|-------------------|----------|-------------------------|------------------------------------------------|
| `MONGODB_URI`     | Yes      | —                       | MongoDB connection string                      |
| `NEXTAUTH_SECRET` | Yes      | —                       | JWT signing secret (`openssl rand -base64 32`) |
| `NEXTAUTH_URL`    | Yes      | `http://localhost:3000` | Canonical URL for auth callbacks               |
| `APP_DOMAIN`      | Yes      | `localhost:3000`        | Domain used for subdomain routing              |

All variables are documented in `.env.example`.

---

## Scripts

| Command                                                           | Description                             |
|-------------------------------------------------------------------|-----------------------------------------|
| `npm run dev`                                                     | Start the Next.js development server    |
| `npm run build`                                                   | Create a production build               |
| `npm start`                                                       | Start the production server             |
| `npm run lint`                                                    | Run ESLint across the codebase          |
| `npm test`                                                        | Run Vitest test suite                   |
| `npm run seed`                                                    | Seed the database with two demo schools |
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
│   ├── school/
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
│   └── settings/             # School settings (admin only)
├── auth/                     # Auth pages (login)
├── onboarding/               # Public onboarding wizard
└── layout.tsx
components/                   # Shared React components
lib/
├── models/                   # Mongoose schemas
├── middleware/                # Auth & tenant middleware
├── auth/                     # NextAuth configuration
├── db/                       # Database connection
├── api/                      # API response helpers
└── validation/               # Zod validation schemas
types/                        # TypeScript interfaces
utils/                        # Pure utility functions
scripts/
├── seed-full.ts              # Database seeder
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

---

## API Conventions

- All routes follow REST conventions: `GET`, `POST`, `PATCH`, `DELETE`
- Consistent response envelope:
  - Success: `{ success: true, data: T }`
  - Error: `{ success: false, error: string, code?: string }`
- All list endpoints support pagination (default page size: 20)
- All inputs validated with Zod before reaching handler logic

---

## Deployment

Deploy to [Vercel](https://vercel.com/):

1. Push the repo to GitHub
2. Import into Vercel
3. Set environment variables (`MONGODB_URI`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `APP_DOMAIN`)
4. Update `APP_DOMAIN` to your production domain (e.g. `schools.com`)
5. Configure wildcard DNS `*.schools.com` → your Vercel deployment

For production, configure a proper MongoDB instance (Atlas or self-hosted).
