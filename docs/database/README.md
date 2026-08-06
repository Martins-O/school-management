# Database

## Overview

The system uses MongoDB as the primary database, accessed via Mongoose ODM.

## Schema Design Principles

1. **Every collection has a `schoolId` field** - Non-negotiable for multi-tenancy
2. **Compound indexes** on frequently queried patterns
3. **Soft deletes** for most resources (status field)
4. **Embedded documents** for related data (e.g., guardians in Student)
5. **Referenced documents** for cross-collection relationships

## Collections

### Core
- `schools` - Tenant root configuration
- `users` - Staff accounts (admin + teacher)
- `students` - Student profiles
- `classes` - Class/form groups
- `subjects` - Academic subjects

### Academic
- `attendances` - Daily attendance records
- `grades` - Student grades per subject
- `timetables` - Class schedules
- `reportcardtemplates` - Custom report card templates

### Finance
- `feestructures` - Fee definitions
- `fees` - Invoices per student

### System
- `notifications` - In-app notifications
- `emailqueues` - Email queue for async sending
- `featureflags` - Feature flag configuration
- `auditlogs` - Security audit trail

## Indexes

### School-scoped indexes (on every collection)
```javascript
{ schoolId: 1 }
```

### Common query patterns
```javascript
// Students by class
{ schoolId: 1, classId: 1 }

// Attendance by date and class
{ schoolId: 1, classId: 1, date: 1 }

// Grades by student and term
{ schoolId: 1, studentId: 1, term: 1, academicYear: 1 }

// Fees by status
{ schoolId: 1, status: 1, term: 1, academicYear: 1 }
```

## Backup Strategy

- Daily automated backups via `scripts/backup-db.sh`
- Backups stored in cloud storage
- Point-in-time recovery capability
- Test restores monthly

## Connection Management

- Connection pooling via Mongoose defaults
- Retry logic for transient failures
- Health check endpoint verifies DB connectivity
- Connection monitoring in production

## Performance

- Pagination on all list queries (default: 20 per page)
- Projection to select only needed fields
- Lean queries where full Mongoose documents aren't needed
- Aggregate pipelines for analytics
- Covered queries where possible
