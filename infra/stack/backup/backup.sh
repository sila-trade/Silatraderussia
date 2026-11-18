#!/bin/sh
# Sila's backups (compose.yaml, docs/architecture/ARCHITECTURE.md §19). Each night at BACKUP_AT (Kuwait time):
#   an export of each database (pg_dump), and a base backup of the whole cluster that the archived write-ahead log
#   replays to any moment since; through the day, each archived log segment as the database closes it.
# Everything is encrypted to BACKUP_AGE_RECIPIENT's public key: this host never holds the key that opens a backup. Kept
# BACKUP_KEEP_DAYS. BACKUP_SYNC, when set, is run after each pass to copy /backups off this host (an rclone or aws
# command, say). /backups/last.json says when the last night's backup finished and how long it took, /backups/sync.json
# whether the last copy off the host worked: both for the monitor.
set -eu
: "${BACKUP_AGE_RECIPIENT:?the public key the backups are encrypted to}"
KEEP="${BACKUP_KEEP_DAYS:-14}"
AT="${BACKUP_AT:-01:30}"
mkdir -p /backups/export /backups/base /backups/wal
log() { printf '{"time":"%s","service":"backup","msg":"%s"}\n' "$(date -Iseconds)" "$1"; }
seal() { age -r "$BACKUP_AGE_RECIPIENT" -o "$1.part" && mv "$1.part" "$1"; }

# each log segment the database archived, sealed into the backups as it comes (the archive itself sits beside the database)
wal() {
  for f in /archive/*; do
    [ -f "$f" ] || continue
    n=$(basename "$f")
    [ -f "/backups/wal/$n.age" ] || seal "/backups/wal/$n.age" < "$f"
  done
}

nightly() {
  day=$(date +%Y-%m-%dT%H%M)
  started=$(date +%s)
  for db in sila keycloak; do pg_dump -Fc -d "$db" | seal "/backups/export/$day-$db.dump.age"; done
  # the whole cluster, its log taken from the archive (written there before the base backup is done)
  pg_basebackup -D - -Ft -X none -c fast | seal "/backups/base/$day.tar.age"
  wal
  # what has aged out: exports and base backups, then the log no base backup kept still needs
  find /backups/export /backups/base -name '*.age' -mtime +"$KEEP" -delete
  find /backups/wal /archive -type f -mtime +"$((KEEP + 1))" -delete
  printf '{"at":"%s","seconds":%s,"base":"%s"}\n' "$(date -Iseconds)" "$(($(date +%s) - started))" "$day" > /backups/last.json
  log "nightly backup $day done in $(($(date +%s) - started)) s"
}

# the copy off the host, and whether it worked (/backups/sync.json, for the monitor)
ship() {
  [ -n "${BACKUP_SYNC:-}" ] || return 0
  if sh -c "$BACKUP_SYNC"; then ok=true; log "copied off the host"; else ok=false; log "copy off the host FAILED"; fi
  printf '{"at":"%s","ok":%s}\n' "$(date -Iseconds)" "$ok" > /backups/sync.json
}

# `backup.sh now`: one nightly pass at once (the restore drill takes its own)
if [ "${1:-}" = "now" ]; then nightly; ship; exit 0; fi

log "backups every night at $AT, kept $KEEP days"
last=""
while true; do
  wal
  today=$(date +%F)
  # once a day, from BACKUP_AT on (a start after it, with no base backup yet today, takes it then)
  if [ "$last" != "$today" ] && ! [ "$(date +%H:%M)" \< "$AT" ]; then
    ls /backups/base/"$today"T* > /dev/null 2>&1 || nightly || log "nightly backup FAILED"
    last="$today"
  fi
  ship
  sleep 300
done
