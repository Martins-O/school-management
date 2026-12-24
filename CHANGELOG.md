# Changelog

All notable changes to the School Management System will be documented in this file.

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- Sentry client DSN exposure via `NEXT_PUBLIC_SENTRY_DSN`; client events verified end-to-end
- Tenant/user attribution on Sentry events from `handleApiError` and `logger.error`
- Centralized integration-test mocks in `tests/setup.ts` (removed hand-rolled next/server mock)
- Unit tests for `utils/academicYear.ts` and `lib/validation/index.ts`
- `scripts/export-tenant.ts` for per-tenant data export
- Feature flags system with MongoDB-backed storage, percentage rollouts, and per-school allow/deny lists
- Feature flag management UI (`/admin/feature-flags`)
- Per-tenant (school-level) rate limiting with configurable requests-per-minute and burst limits
- Tenant rate limit management UI (`/admin/rate-limits`)
- OpenAPI 3.0.3 specification with interactive Swagger UI (`/api-docs`)
- Multi-region deployment support (iad1, lhr1, sin1) with edge region detection
- Blue/green deployment workflow with rollback capability (`deploy.yml`)
- Deployment health check and rollback scripts
- Region-aware middleware attaching `x-region` headers
- `LICENSE` (MIT)
- `SECURITY.md` — responsible disclosure policy
- `CONTRIBUTING.md` — contribution guidelines
- Deployment architecture documentation (`docs/deployment.md`)

### Changed
- Updated `vercel.json` with multi-region config and API security headers
- Updated sidebar with Feature Flags, Rate Limits, and API Docs navigation items

## [1.0.0] - 2025-07-19

### Added
- Multi-tenant SaaS architecture with subdomain routing
- Student management (CRUD, import/export, enrollment, withdrawal)
- Staff management (admin/teacher roles, assignments)
- Class management with level differentiation (primary/secondary)
- Attendance tracking (daily, per class, bulk recording)
- Academic module (subjects, timetable, grade entry)
- Report card generation with PDF export and bulk download
- Finance module (fee structures, invoice generation, payment recording, outstanding reporting)
- Analytics dashboard with charts (attendance, grades, enrollment, class performance)
- Notification system (in-app, email via SMTP, SMS via Twilio/AfricasTalking)
- Cron jobs (fee overdue check, attendance check, timetable reminders)
- Feedback system
- Health check endpoint (`/api/health`)
- Runtime environment validation via Zod (`lib/env.ts`)
- Sentry error tracking (server, edge, client)
- Structured logging with webhook transport for log aggregation
- DB backup script with auto-prune (`scripts/backup-db.sh`)
- CI/CD pipeline with production and preview deploy jobs
- Husky pre-commit hooks with lint-staged
- Dependabot for automated dependency updates
- CSP headers and security middleware
- Secret leak detection in pre-commit
- k6 load testing scripts
- Status page with live health checks
- npm audit fix (16 → 10 vulnerabilities)
