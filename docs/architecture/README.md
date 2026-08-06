# Architecture

## System Overview

The School Management System is a multi-tenant SaaS application built with:

- **Frontend**: React 18 + Next.js 14 (App Router)
- **Backend**: Next.js API Routes
- **Database**: MongoDB (via Mongoose)
- **Auth**: NextAuth.js (JWT strategy)
- **Hosting**: Vercel (app) + Render (PDF converter)

## Multi-Tenancy

Every school is a tenant identified by a `schoolId` (MongoDB ObjectId). This field exists on every document in every collection.

### Tenant Isolation

- All database queries must include a `schoolId` filter
- Auth middleware extracts `schoolId` from the JWT session
- Subdomain routing maps `{schoolSlug}.domain.com` to a tenant
- No cross-tenant data access is ever permitted

### Request Flow

```
Client Request
    ↓
Next.js Middleware (tenant resolution, region detection)
    ↓
Auth Middleware (JWT validation, role extraction)
    ↓
API Handler (business logic)
    ↓
Mongoose Model (query with schoolId filter)
    ↓
MongoDB
```

## Module Structure

```
app/
├── api/                    # API route handlers
│   ├── auth/              # Authentication
│   ├── students/          # Student management
│   ├── classes/           # Class management
│   ├── attendance/        # Attendance tracking
│   ├── grades/            # Grade management
│   ├── finance/           # Fee and payment management
│   ├── notifications/     # Notification system
│   ├── analytics/         # Analytics dashboard
│   └── admin/             # Admin-only endpoints
├── (dashboard)/           # Protected dashboard pages
└── auth/                  # Auth pages
```

## Security

- JWT tokens with short expiry (24h)
- Refresh token rotation (30d)
- Rate limiting (IP + tenant)
- CSP headers
- Input sanitization
- SQL injection protection
- XSS prevention
- CSRF protection via SameSite cookies
- Audit logging for sensitive operations

## Performance

- In-memory caching (60s TTL)
- Query optimization with proper indexing
- Pagination on all list endpoints
- Lazy loading on dashboard
- CDN caching for static assets
- Multi-region deployment (iad1, lhr1, sin1)

## Deployment

- Blue/green deployment via GitHub Actions
- Automated health checks post-deploy
- Rollback script for emergency recovery
- Staging environment for preview deployments
