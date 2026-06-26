#!/usr/bin/env bash
# NexaBank Database Backup Script
# Crontab: 0 2 * * * /opt/nexabank/scripts/backup.sh

set -euo pipefail
BACKUP_DIR="/var/backups/nexabank"
RETAIN_DAYS=30
mkdir -p "$BACKUP_DIR"

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/nexabank_${TIMESTAMP}.sql.gz"

cd /opt/nexabank
docker compose exec -T postgres pg_dump -U nexabank_user nexabank | gzip > "$BACKUP_FILE"

echo "✅ Backup: $BACKUP_FILE"

# Clean old backups
find "$BACKUP_DIR" -name "*.sql.gz" -mtime +$RETAIN_DAYS -delete
echo "✅ Old backups cleaned (>${RETAIN_DAYS}d)"
