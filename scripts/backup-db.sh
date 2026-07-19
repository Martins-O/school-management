#!/usr/bin/env bash
#
# backup-db.sh — MongoDB backup via mongodump
#
# Usage:
#   ./scripts/backup-db.sh                      # dumps to ./backups/<timestamp>
#   ./scripts/backup-db.sh /path/to/backups     # dumps to custom directory
#   BACKUP_KEEP=7 ./scripts/backup-db.sh        # auto-prune backups older than 7 days
#
# Requires: MONGODB_URI env var (or pass as first arg after the directory)
# Requires: mongodump (from mongodb-database-tools)
#
set -euo pipefail

BACKUP_DIR="${1:-./backups}"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
DUMP_DIR="${BACKUP_DIR}/${TIMESTAMP}"
KEEP_DAYS="${BACKUP_KEEP:-30}"

MONGO_URI="${MONGODB_URI:-}"
if [ -z "$MONGO_URI" ]; then
  echo "ERROR: MONGODB_URI is not set" >&2
  exit 1
fi

if ! command -v mongodump &>/dev/null; then
  echo "ERROR: mongodump not found. Install mongodb-database-tools:" >&2
  echo "  https://www.mongodb.com/docs/database-tools/installation/" >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"

echo "Backing up to ${DUMP_DIR} ..."
mongodump --uri="$MONGO_URI" --out="$DUMP_DIR" --gzip

# Create a latest symlink
ln -sfn "$DUMP_DIR" "${BACKUP_DIR}/latest"

echo "Backup complete: ${DUMP_DIR}"

# Prune old backups
if [ "$KEEP_DAYS" -gt 0 ]; then
  PRUNED=$(find "$BACKUP_DIR" -mindepth 1 -maxdepth 1 -type d -not -name latest -mtime +"$KEEP_DAYS" -print -exec rm -rf {} + 2>/dev/null | wc -l)
  if [ "$PRUNED" -gt 0 ]; then
    echo "Pruned ${PRUNED} backup(s) older than ${KEEP_DAYS} days"
  fi
fi
