#!/bin/bash
set -euo pipefail

# Rollback script for Vercel deployments
# Usage: ./scripts/rollback.sh [production|staging]

ENVIRONMENT="${1:-production}"

if [ "$ENVIRONMENT" = "production" ]; then
  PROD_FLAG="--prod"
  echo "🔄 Rolling back production..."
else
  PROD_FLAG=""
  echo "🔄 Rolling back staging..."
fi

# Check if vercel CLI is installed
if ! command -v vercel &> /dev/null; then
  echo "❌ Vercel CLI not found. Install with: npm install -g vercel"
  exit 1
fi

# Check if VERCEL_TOKEN is set
if [ -z "${VERCEL_TOKEN:-}" ]; then
  echo "❌ VERCEL_TOKEN environment variable is not set"
  exit 1
fi

echo "📋 Listing recent deployments..."
vercel ls $PROD_FLAG --token="$VERCEL_TOKEN" 2>/dev/null | head -10

echo ""
echo "To rollback to a specific deployment, run:"
echo "  vercel rollback <deployment-url> --token=\$VERCEL_TOKEN"
echo ""
echo "Or use GitHub Actions workflow with 'rollback' environment."
