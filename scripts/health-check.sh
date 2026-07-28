#!/bin/bash
set -euo pipefail

# Health check script for post-deploy verification
# Usage: ./scripts/health-check.sh <url>

URL="${1:-http://localhost:3000}"
TIMEOUT=10
MAX_RETRIES=3
RETRY_DELAY=5

echo "🏥 Running health check against: $URL"

check_health() {
  local status
  status=$(curl -s -o /dev/null -w "%{http_code}" --max-time "$TIMEOUT" "$URL/api/health" 2>/dev/null || echo "000")
  echo "$status"
}

check_db() {
  local response
  response=$(curl -s --max-time "$TIMEOUT" "$URL/api/health?probe=db" 2>/dev/null || echo '{"success":false}')
  echo "$response"
}

# Retry loop
for i in $(seq 1 $MAX_RETRIES); do
  echo "Attempt $i/$MAX_RETRIES..."

  STATUS=$(check_health)

  if [ "$STATUS" = "200" ]; then
    echo "✅ Health check passed (HTTP $STATUS)"

    # Check database connectivity
    DB_RESPONSE=$(check_db)
    if echo "$DB_RESPONSE" | grep -q '"success":true'; then
      echo "✅ Database connectivity verified"
      echo "✅ All health checks passed"
      exit 0
    else
      echo "⚠️  Database check failed, but HTTP health is OK"
      echo "   Response: $DB_RESPONSE"
    fi
  else
    echo "❌ Health check failed (HTTP $STATUS)"
  fi

  if [ "$i" -lt "$MAX_RETRIES" ]; then
    echo "   Retrying in ${RETRY_DELAY}s..."
    sleep "$RETRY_DELAY"
  fi
done

echo "❌ Health check failed after $MAX_RETRIES attempts"
exit 1
