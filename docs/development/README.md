# Development Guide

## Prerequisites

- Node.js >= 22.12.0
- npm or yarn
- MongoDB (local or Atlas)
- Git

## Setup

```bash
# Clone the repository
git clone https://github.com/educore-ry/school-management.git
cd school-management

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Configure .env.local with your MongoDB URI, NextAuth secret, etc.

# Run development server
npm run dev
```

## Environment Variables

Required:
- `MONGODB_URI` - MongoDB connection string
- `NEXTAUTH_SECRET` - NextAuth.js secret
- `NEXTAUTH_URL` - Application URL

Optional:
- `SENTRY_DSN` - Sentry error tracking (server/edge)
- `NEXT_PUBLIC_SENTRY_DSN` - Sentry DSN exposed to the browser client
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` - Email
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` - SMS (Twilio)
- `AT_API_KEY`, `AT_USERNAME` - SMS (Africa's Talking)

## Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm start            # Start production server
npm run lint         # Run ESLint
npm run typecheck    # Run TypeScript compiler
npm test             # Run all tests (882 tests)
npm run test:unit    # Unit tests only (696 tests)
npm run test:integration  # Integration tests only (186 tests)
npm run test:coverage     # Tests with coverage report
```

## Testing

### Unit Tests
- Fast, isolated tests with mocked DB and auth
- Run: `npm run test:unit`
- Located in `__tests__/*.test.ts`

### Integration Tests
- Real MongoDB via `mongodb-memory-server`
- Full route → model → DB pipeline
- Run: `npm run test:integration`
- Located in `__tests__/*.int.test.ts`

### E2E Tests
- Playwright browser tests
- Run: `npx playwright test`
- Located in `tests/e2e/`

## Code Style

- TypeScript strict mode (no `any` without justification)
- ESLint + Prettier for formatting
- Husky pre-commit hook runs lint-staged
- All API responses use consistent envelope format
- All database queries must include `schoolId` filter

## Branch Strategy

- `main` - Production
- `indev` - Development/staging
- Feature branches: `feature/description`
- Hotfix branches: `hotfix/description`

## Commit Convention

Follow Conventional Commits:
- `feat:` - New feature
- `fix:` - Bug fix
- `chore:` - Maintenance
- `test:` - Tests
- `docs:` - Documentation
- `refactor:` - Code restructuring
- `perf:` - Performance improvement

## Pre-commit Checks

Husky runs lint-staged on pre-commit:
- ESLint auto-fix for staged files
- Secret leak detection (Gitleaks)
- Only staged files are checked
