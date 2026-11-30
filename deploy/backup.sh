#!/usr/bin/env bash
# ============================================================================
# PoojaSetu database backup — installed to /usr/local/bin/pooja-backup.sh by
# deploy/publish.sh and run hourly by cron (minute 35). Safe while serving.
#
# `cp pooja.db` under load can copy a half-written database, and this database
# keeps its recent writes in the -wal file. VACUUM INTO uses SQLite's own
# snapshot mechanism, so the copy is consistent and includes committed WAL
# content. The copy is integrity checked before rotation, so a corrupt backup
# never quietly replaces a good one.
#
# The storefront has no user uploads: images are part of the release, and the
# admin password hash lives inside the database. Only the database is archived.
# Keep the data directory's secrets.env in place when restoring so sessions and
# the configured WhatsApp number survive.
#
# These copies sit on the same disk. For an off-box copy, see README.md
# "Backups" (owner action: pull latest.txt to another machine).
# ============================================================================
set -euo pipefail

APP_ROOT="${APP_ROOT:-/root/pooja}"
DEST="${DEST:-$APP_ROOT/backups}"
KEEP_DAYS="${KEEP_DAYS:-7}"
DB="${DB:-$APP_ROOT/data/pooja.db}"

umask 077
mkdir -p "$DEST"
chmod 700 "$DEST"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
TMP="$DEST/pooja-$STAMP.db"

if [ ! -f "$DB" ]; then
  echo "no database at $DB — nothing to back up" >&2
  exit 1
fi

sqlite3 "$DB" "VACUUM INTO '$TMP'"

CHECK="$(sqlite3 "$TMP" 'PRAGMA integrity_check;' | tail -1)"
if [ "$CHECK" != "ok" ]; then
  echo "BACKUP FAILED integrity_check: $CHECK" >&2
  mv "$TMP" "$DEST/FAILED-$STAMP.db"
  exit 1
fi

gzip -9 "$TMP"
SIZE="$(du -h "$TMP.gz" | cut -f1)"

find "$DEST" -maxdepth 1 -name 'pooja-*.db.gz' -mtime +"$KEEP_DAYS" -delete

# Pointer to the newest good copy so a restore can be run blind.
ls -1t "$DEST"/pooja-*.db.gz | head -1 > "$DEST/latest.txt"
echo "$(date -u +%FT%TZ) backup ok  $STAMP  db=$SIZE  integrity=$CHECK"
