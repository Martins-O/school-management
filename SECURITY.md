# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability within this project, please send an email to **security@educore.com**. All security vulnerabilities will be promptly addressed.

**Please do not report security vulnerabilities through public GitHub issues.**

### What to include

When reporting a vulnerability, please include:

- Description of the vulnerability
- Steps to reproduce the issue
- Potential impact
- Suggested fix (if any)

### Response timeline

- **Acknowledgment**: within 48 hours
- **Initial assessment**: within 1 week
- **Fix or mitigation**: within 30 days for critical issues

## Security Measures

This application implements the following security measures:

- Multi-tenant data isolation with `schoolId` scoping on all queries (enforced by `scripts/check-tenant-scope.ts`)
- Sentry error tracking with tenant/user attribution (DSN-gated; disabled when unset)
- Role-based access control (ADMIN, TEACHER, SUPER_ADMIN)
- JWT authentication with short-lived sessions (15 minutes)
- Rate limiting on all API endpoints
- CSP headers and CORS configuration
- Input validation via Zod on all API routes
- No secrets or keys committed to the repository
- Dependency auditing via Dependabot

## Supported Versions

| Version | Supported          |
|---------|--------------------|
| 1.x     | :white_check_mark: |

## Best Practices for Contributors

- Never commit secrets, API keys, or credentials
- All database queries must include `schoolId` filtering
- All user input must be validated with Zod
- Use parameterized queries — never concatenate user input into queries
- Follow the principle of least privilege
