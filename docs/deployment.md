# Deployment Architecture

Multi-region deployment and blue/green deployment strategy for the School Management System.

---

## 1. Multi-Region Strategy

### Overview

The application is deployed as a **single Vercel project** with **region-aware routing**. MongoDB Atlas provides the multi-region data layer.

### Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Users (Global)                     │
└──────────────────┬──────────────────────────────────┘
                   │
          ┌────────▼────────┐
          │   Vercel CDN    │
          │  (Edge Network) │
          └────────┬────────┘
                   │
    ┌──────────────┼──────────────┐
    │              │              │
┌───▼───┐    ┌────▼────┐   ┌────▼────┐
│ IAD1  │    │  LHR1   │   │  SIN1   │
│ (US)  │    │ (Europe)│   │ (Asia)  │
└───┬───┘    └────┬────┘   └────┬────┘
    │              │              │
    └──────────────┼──────────────┘
                   │
          ┌────────▼────────┐
          │  MongoDB Atlas  │
          │  (Multi-Region) │
          │  Primary: US    │
          │  Secondaries:   │
          │  Europe, Asia   │
          └─────────────────┘
```

### Vercel Regions

Configure in `vercel.json`:
```json
{
  "regions": ["iad1", "lhr1", "sin1"]
}
```

- **iad1** (US East) — primary, lowest latency for US users
- **lhr1** (London) — secondary, covers Europe
- **sin1** (Singapore) — secondary, covers Asia-Pacific

### MongoDB Atlas Multi-Region

Configure in MongoDB Atlas dashboard:
1. **Cluster Tier**: M10+ (required for multi-region)
2. **Region**: US-East-1 (primary), EU-West-1, AP-Southeast-1
3. **Read Preference**: `nearest` (reads from closest secondary)
4. **Write Concern**: `majority` (writes to primary + majority of secondaries)

### Region Detection

The edge middleware in `lib/middleware/region.ts` detects the user's region from:
1. `x-vercel-ip-country` header (Vercel-provided)
2. `Accept-Language` header
3. GeoIP lookup (fallback)

Region is attached to the request context for downstream use.

---

## 2. Blue/Green Deployment

### Strategy

We use **Vercel's preview deployments** as our blue/green mechanism:
- **Green** = production (`main` branch) → `yourdomain.com`
- **Blue** = preview (`indev` branch or PRs) → `*.vercel.app`

### Deployment Flow

```
Developer pushes to indev
        │
        ▼
┌───────────────────┐
│  CI Pipeline      │
│  (lint, test,     │
│   build)          │
└────────┬──────────┘
         │
    ┌────▼────┐
    │  Pass?  │
    └────┬────┘
    Yes  │  No
    │    └──→ Block deploy
    ▼
┌───────────────────┐
│ Deploy to Preview │ ← Blue environment
│ (indev branch)    │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│  Health Check     │
│  (auto-verify)    │
└────────┬──────────┘
         │
    ┌────▼────┐
    │  Pass?  │
    └────┬────┘
    Yes  │  No
    │    └──→ Auto-rollback
    ▼
┌───────────────────┐
│ Manual Approval   │ ← Promote to production
│ (merge to main)   │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ Deploy to Prod    │ ← Green environment
│ (main branch)     │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│  Post-Deploy      │
│  Health Check     │
└───────────────────┘
```

### Rollback Procedure

**Automatic rollback** (on health check failure):
1. Vercel detects failure in post-deploy health check
2. Automatically reverts to the last successful deployment
3. Sentry alert is triggered

**Manual rollback** (via CLI):
```bash
# List recent deployments
vercel ls

# Rollback to specific deployment
vercel rollback <deployment-url>
```

**Manual rollback** (via GitHub Actions):
```bash
./scripts/rollback.sh <environment>
```

### Database Migration Strategy

All migrations must be **backward-compatible**:
1. Add new fields with defaults (never remove fields in same deploy)
2. Deploy code that works with old AND new schema
3. Run migration script
4. Deploy code that uses only new schema
5. Remove old fields in next release

Migration scripts in `scripts/migrations/`:
```
scripts/migrations/
├── 001-add-rate-limit-config.ts
├── 002-add-feature-flags.ts
└── run-migrations.ts
```

---

## 3. Environment Promotion

### Promotion Path

```
Feature Branch → Preview → Staging → Production
     (dev)       (blue)   (staging)   (green)
```

| Stage | Branch | URL | Auto-deploy |
|-------|--------|-----|-------------|
| Preview | `indev` | `*.vercel.app` | Yes |
| Staging | `staging` | `staging.yourdomain.com` | Yes |
| Production | `main` | `yourdomain.com` | Yes |

### Promotion Steps

1. **Preview → Staging**: Merge `indev` into `staging`
2. **Staging → Production**: Merge `staging` into `main`
3. **Rollback**: Revert the merge commit, or use `vercel rollback`

---

## 4. Health Checks

### Pre-deploy Health Check
```bash
./scripts/health-check.sh <url>
```

Checks:
- `/api/health` returns 200
- Database connection is active
- Response time < 5000ms

### Post-deploy Health Check
Runs automatically after each deployment:
- Verifies all critical endpoints
- Checks error rates in Sentry
- Monitors response times

---

## 5. Feature Flags for Gradual Rollout

Use the feature flag system for gradual production rollouts:

1. Create a flag: `POST /api/admin/feature-flags`
2. Set `rolloutPercentage: 10` (10% of schools)
3. Monitor Sentry for errors
4. Increase to 50%, then 100%
5. If issues occur, set `enabled: false` instantly

This replaces the need for true blue/green at the application level.
