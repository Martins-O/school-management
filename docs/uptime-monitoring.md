# Uptime Monitoring Configuration

## Recommended: Better Stack (formerly UptimeRobot)

Free tier: 50 monitors, 5-minute intervals.

### Setup

1. Create account at https://betterstack.com
2. Add monitors for:

| Monitor | URL | Interval | Alert |
|---------|-----|----------|-------|
| Main App | `https://yourdomain.com/api/health` | 5 min | Email + Slack |
| API Health | `https://yourdomain.com/api/health?probe=db` | 5 min | Email + Slack |
| Staging | `https://staging.yourdomain.com/api/health` | 10 min | Email |
| PDF Converter | `https://your-render-service.onrender.com/health` | 10 min | Email |

### Better Stack API Key

Add to `.env`:
```
BETTER_STACK_API_KEY=your-api-key
BETTER_STACK_URL=https://api.betterstack.com/v1/monitors
```

### Status Page

Better Stack provides a public status page at `https://your-team.status.betterstack.com`.
Embed it in the app or link from the footer.

---

## Alternative: UptimeRobot (Free Tier)

- 50 monitors, 5-minute intervals
- Email, SMS, and webhook alerts
- Public status pages
- Setup at https://uptimerobot.com

### Webhook Alert Format

Configure UptimeRobot to POST to `/api/webhooks/uptime`:

```json
{
  "monitorID": "12345",
  "monitorFriendlyName": "Main App",
  "monitorURL": "https://yourdomain.com/api/health",
  "alertType": "1",
  "alertTypeName": "Down",
  "dateTime": "2025-07-19 10:30:00"
}
```

---

## Alternative: Healthchecks.io

- Free tier: 20 checks, 1-minute intervals
- Push-based (cron jobs report in)
- Setup at https://healthchecks.io

### Integration

Add to cron job endpoints:
```typescript
// At the end of successful cron run
if (process.env.HEALTHCHECKS_URL) {
  await fetch(`${process.env.HEALTHCHECKS_URL}/ping`);
}
```

---

## Recommended Configuration

| Service | Purpose | Cost |
|---------|---------|------|
| Better Stack | Uptime monitoring + status page | Free tier |
| Sentry | Error tracking + performance | Free tier (5K events/mo) |
| Vercel Analytics | Web Vitals + traffic | Free tier |

### Environment Variables

```env
# Uptime monitoring
BETTER_STACK_API_KEY=          # Better Stack API key
HEALTHCHECKS_URL=              # Healthchecks.io ping URL

# Already configured:
SENTRY_DSN=                    # Sentry error tracking
LOG_WEBHOOK_URL=               # Log aggregation endpoint
```
