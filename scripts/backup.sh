#!/usr/bin/env bash
# Backup MySQL (mysqldump) and the media storage directory.
# Usage:
#   ./scripts/backup.sh
#   BACKUP_DIR=/var/backups/eps-topik RETENTION_DAYS=14 ./scripts/backup.sh
#
# Requires: mysqldump, tar, gzip. Loads DATABASE_URL and STORAGE_DIR from .env
# in the project root (or BACKUP_ENV_FILE). Never prints passwords.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${BACKUP_ENV_FILE:-$ROOT_DIR/.env}"
BACKUP_DIR="${BACKUP_DIR:-$ROOT_DIR/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-7}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing env file: $ENV_FILE" >&2
  exit 1
fi

# shellcheck disable=SC1090
set -a
# Only load KEY=VALUE lines (ignore comments / blanks)
# shellcheck disable=SC2046
export $(grep -E '^[A-Za-z_][A-Za-z0-9_]*=' "$ENV_FILE" | xargs -d '\n')
set +a

: "${DATABASE_URL:?DATABASE_URL is required}"
STORAGE_DIR="${STORAGE_DIR:-$ROOT_DIR/storage}"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

# Parse mysql://user:pass@host:port/db
proto_strip="${DATABASE_URL#mysql://}"
userinfo="${proto_strip%%@*}"
hostpath="${proto_strip#*@}"
DB_USER="${userinfo%%:*}"
DB_PASS="${userinfo#*:}"
# URL-decode password best-effort for common %XX
DB_PASS="$(printf '%b' "${DB_PASS//%/\\x}")"
hostport="${hostpath%%/*}"
DB_NAME="${hostpath#*/}"
DB_NAME="${DB_NAME%%\?*}"
DB_HOST="${hostport%%:*}"
DB_PORT="${hostport##*:}"
if [[ "$DB_HOST" == "$DB_PORT" ]]; then
  DB_PORT=3306
fi

SQL_OUT="$BACKUP_DIR/mysql-${DB_NAME}-${STAMP}.sql.gz"
STORAGE_OUT="$BACKUP_DIR/storage-${STAMP}.tar.gz"

echo "Writing MySQL dump → $SQL_OUT"
MYSQL_PWD="$DB_PASS" mysqldump \
  --protocol=TCP \
  -h "$DB_HOST" \
  -P "$DB_PORT" \
  -u "$DB_USER" \
  --single-transaction \
  --routines \
  --triggers \
  --default-character-set=utf8mb4 \
  "$DB_NAME" | gzip -c > "$SQL_OUT"
chmod 600 "$SQL_OUT"

if [[ -d "$STORAGE_DIR" ]]; then
  echo "Archiving storage → $STORAGE_OUT"
  tar -C "$(dirname "$STORAGE_DIR")" -czf "$STORAGE_OUT" "$(basename "$STORAGE_DIR")"
  chmod 600 "$STORAGE_OUT"
else
  echo "STORAGE_DIR not found ($STORAGE_DIR); skipped media archive."
fi

if [[ "$RETENTION_DAYS" =~ ^[0-9]+$ ]] && (( RETENTION_DAYS > 0 )); then
  echo "Pruning backups older than ${RETENTION_DAYS} days in $BACKUP_DIR"
  find "$BACKUP_DIR" -type f \( -name 'mysql-*.sql.gz' -o -name 'storage-*.tar.gz' \) -mtime "+$RETENTION_DAYS" -delete
fi

echo "Backup finished at $STAMP"
