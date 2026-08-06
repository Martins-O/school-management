# API Reference

This directory contains documentation for the School Management System API.

## Base URL

- Production: `https://{school-slug}.yourdomain.com/api`
- Staging: `https://{school-slug}.staging.yourdomain.com/api`
- Local: `http://localhost:3000/api`

## Authentication

All API endpoints (except `/health`, `/auth/login`, `/auth/register`) require a valid JWT token in the `Authorization` header:

```
Authorization: Bearer <token>
```

## Response Format

All responses follow a consistent envelope:

```json
{
  "success": true,
  "data": { ... }
}
```

or on error:

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

## Pagination

List endpoints support pagination via query parameters:

- `page` (default: 1)
- `limit` (default: 20, max: 100)

Paginated responses include:

```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "total": 100,
    "page": 1,
    "limit": 20,
    "totalPages": 5,
    "hasNext": true,
    "hasPrev": false
  }
}
```

## Rate Limiting

API endpoints are rate-limited per IP and per tenant. Default limits:

- **Auth endpoints**: 5 requests per minute
- **General API**: 100 requests per minute
- **Admin endpoints**: 60 requests per minute

Rate limit headers are included in responses:

- `X-RateLimit-Limit`
- `X-RateLimit-Remaining`
- `X-RateLimit-Reset`

## Endpoints

### Health
- `GET /api/health` - Health check

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Register (super admin only)
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password

### Students
- `GET /api/students` - List students
- `POST /api/students` - Create student
- `GET /api/students/[id]` - Get student
- `PATCH /api/students/[id]` - Update student
- `DELETE /api/students/[id]` - Delete student

### Classes
- `GET /api/classes` - List classes
- `POST /api/classes` - Create class
- `GET /api/classes/[id]` - Get class
- `PATCH /api/classes/[id]` - Update class
- `DELETE /api/classes/[id]` - Delete class

### Attendance
- `GET /api/attendance` - List attendance records
- `POST /api/attendance` - Record attendance
- `GET /api/attendance/[id]` - Get attendance record
- `PATCH /api/attendance/[id]` - Update attendance record

### Grades
- `GET /api/grades` - List grades
- `POST /api/grades` - Create grades
- `GET /api/grades/[id]` - Get grade
- `PATCH /api/grades/[id]` - Update grade

### Finance
- `GET /api/finance/fees` - List fees
- `POST /api/finance/fees` - Create fee
- `POST /api/finance/payments` - Record payment

### Notifications
- `GET /api/notifications` - List notifications
- `PATCH /api/notifications/[id]` - Mark as read

### Analytics
- `GET /api/analytics` - Dashboard analytics

### Admin
- `GET /api/admin/feature-flags` - List feature flags
- `POST /api/admin/feature-flags` - Create feature flag
- `PATCH /api/admin/feature-flags/[id]` - Update feature flag
- `DELETE /api/admin/feature-flags/[id]` - Delete feature flag
- `GET /api/admin/rate-limits` - Get tenant rate limits
- `PATCH /api/admin/rate-limits` - Update tenant rate limits

### OpenAPI
- `GET /api/docs/openapi.json` - OpenAPI specification

## OpenAPI Specification

The full OpenAPI 3.0.3 specification is available at `/api/docs/openapi.json` and can be viewed in the Swagger UI at `/api-docs`.
