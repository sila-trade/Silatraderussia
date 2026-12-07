#!/bin/sh
# The restore drill (T2), on the stack's host: a fresh backup taken, then
#   1. the newest export restored into an empty database;
#   2. the cluster brought back from the newest base backup and the archived log, to RECOVER_TO (the end of the log
#      when not given);
# each timed, and its rows counted against the live database. The private key is read from the file given and only
# mounted into the throwaway containers; nothing restored is kept. A drill that gets to the end leaves its record in
# the backups (/backups/drill.json): the monitor says when the next is due (DRILL_MAX_DAYS, QA AR-08).
#   ./backup/drill.sh <age identity file> ["2026-10-26 14:05:00+03"]
set -eu
KEY=$(realpath "$1"); TO="${2:-}"
cd "$(dirname "$0")/.."
P=sila; NET=${P}_default; VOL=${P}_backups; IMG=sila-backup:${SILA_VERSION:-local}
TABLES="orgs people shipments docs audit ledger_events signatures outbox"
count() { # <psql command prefix...> : one line "table=n ..."
  for t in $TABLES; do printf '%s=%s ' "$t" "$("$@" -Atc "select count(*) from $t")"; done; echo
}
live() { docker compose exec -T db psql -U postgres -d sila "$@"; }
now() { date +%s; }
cleanup() { docker rm -f drill-export drill-pitr > /dev/null 2>&1 || true; }
trap cleanup EXIT

echo "== a backup now"
docker compose exec -T backup backup.sh now
LIVE=$(count live)
echo "live:     $LIVE"

echo "== 1. the newest export, into an empty database"
EXPORT=$(docker run --rm -v "$VOL":/backups:ro --entrypoint sh "$IMG" -c 'ls /backups/export/*-sila.dump.age | sort | tail -1')
docker run -d --name drill-export --network "$NET" -e POSTGRES_PASSWORD=drill postgres:16-alpine > /dev/null
until docker exec drill-export pg_isready -U postgres > /dev/null 2>&1; do sleep 1; done; sleep 2
t=$(now)
docker run --rm --network "$NET" -v "$VOL":/backups:ro -v "$KEY":/key/identity:ro --user root --entrypoint restore.sh "$IMG" export "$EXPORT" postgresql://postgres:drill@drill-export/postgres
T1=$(($(now) - t)); echo "restored $EXPORT in $T1 s"
EXPORTED=$(count docker exec drill-export psql -U postgres -d postgres)
echo "export:   $EXPORTED"

echo "== 2. the cluster from the newest base backup and the log${TO:+, to $TO}"
BASE=$(docker run --rm -v "$VOL":/backups:ro --entrypoint sh "$IMG" -c 'ls /backups/base/*.tar.age | sort | tail -1')
t=$(now)
docker run -d --name drill-pitr --network "$NET" -v "$VOL":/backups:ro -v "$KEY":/key/identity:ro --user root --entrypoint sh "$IMG" \
  -c "restore.sh base $BASE /tmp/pg '$TO' && exec su-exec postgres postgres -D /tmp/pg -c archive_mode=off -c max_connections=200 -c max_wal_senders=4 -c listen_addresses=''" > /dev/null
# open once the log is replayed and the cluster promoted
until [ "$(docker exec drill-pitr psql -U postgres -d sila -Atc 'select pg_is_in_recovery()' 2>/dev/null)" = "f" ]; do
  docker inspect -f '{{.State.Running}}' drill-pitr | grep -q true || { docker logs drill-pitr | tail -20; exit 1; }
  sleep 1
done
T2=$(($(now) - t)); echo "recovered $BASE in $T2 s"
RECOVERED=$(count docker exec drill-pitr psql -U postgres -d sila)
echo "recovered: $RECOVERED"
docker logs drill-pitr 2>&1 | grep -E "redo done|recovery stopping|archive recovery complete|last completed transaction" | tail -3

# the record the monitor reads: when, how long each restore took, and the counts
printf '{"at":"%s","export":{"file":"%s","seconds":%s,"counts":"%s"},"recovered":{"file":"%s","seconds":%s,"counts":"%s"},"live":"%s"}\n' \
  "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$EXPORT" "$T1" "$EXPORTED" "$BASE" "$T2" "$RECOVERED" "$LIVE" \
  | docker run --rm -i -v "$VOL":/backups --user root --entrypoint sh "$IMG" -c 'cat > /backups/drill.json'
echo "== recorded for the monitor: /backups/drill.json"
