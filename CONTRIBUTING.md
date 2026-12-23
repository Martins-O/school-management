# Contributing to EDUControl

Thank you for your interest in contributing to EDUControl! This document provides guidelines and instructions for contributing.

## Getting Started

1. Fork the repository
2. Clone your fork locally
3. Install dependencies: `npm install`
4. Copy `.env.example` to `.env.local` and configure
5. Start the development server: `npm run dev`

## Development Workflow

### Branching

- `main` — production branch, deployable at all times
- `indev` — active development branch
- Feature branches: `feat/description`
- Bug fixes: `fix/description`

### Code Style

- **TypeScript strict mode** — no implicit `any`
- No comments unless explicitly requested
- Follow existing patterns in the codebase
- All components use `'use client'` directive where needed
- Extract business logic from React components into hooks or server actions

### Multi-Tenancy (Critical)

Every database query **must** include a `schoolId` filter. This is non-negotiable.

```typescript
// WRONG — never do this
const students = await Student.find({ classId });

// CORRECT — always scope to tenant
const students = await Student.find({ schoolId, classId });
```

Never accept `schoolId` from user input. It is always derived from the session.

### API Routes

- Validate all input with Zod before processing
- Use response helpers: `apiSuccess()`, `apiBadRequest()`, `apiUnauthorized()`, etc.
- All responses follow the envelope: `{ success: boolean, data?: T, error?: string }`
- Rate limit write operations: `const rateLimited = rateLimit(request); if (rateLimited) return rateLimited;`

### Commit Messages

Use conventional commits:

```
feat: add student import functionality
fix: resolve attendance date filtering
chore: update dependencies
docs: update API documentation
```

### Testing

- Run all tests: `npm test`
- Run unit tests only: `npm run test:unit`
- Run integration tests only: `npm run test:integration`
- All new features must include tests
- All bug fixes must include a regression test

### Pull Requests

1. Create a feature branch from `indev`
2. Make your changes
3. Run `npm test` and `npm run build` to verify
4. Commit with a descriptive message
5. Push to your fork
6. Open a PR against `indev`

PRs require:
- Passing CI checks
- At least one review
- No merge conflicts

## Project Structure

```
app/api/           — API route handlers
app/(dashboard)/   — Protected dashboard pages
components/ui/     — Base UI primitives
components/modules/ — Feature-specific components
lib/models/        — Mongoose schemas
lib/api/           — API utilities (rate limiting, response helpers)
lib/middleware/     — Auth and tenant middleware
types/             — TypeScript interfaces
```

## What Not to Do

- Never remove `schoolId` filters from queries
- Never accept `schoolId` from user input
- Never build outside V1 scope without explicit instruction
- Never expose password hashes, tokens, or internal IDs
- Never bypass auth or tenant middleware
- Never commit secrets or API keys

## Questions?

Open a GitHub issue or reach out to the maintainers.
