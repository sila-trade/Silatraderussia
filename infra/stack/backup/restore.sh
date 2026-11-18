#!/bin/sh
# A backup opened again (the restore drill, drill.sh, and a real restore), with the private key at /key/identity, run as root:
#   restore.sh export <file.dump.age> <database URL>      the export, into an empty database
#   restore.sh base <base.tar.age> <data dir> [moment]    the cluster from a base backup, set to replay the archived log
#                                                         to the moment given (or to its end), then to open for writing;
#                                                         started with the live cluster's limits (max_connections=200)
set -eu
# started as root (the key file stays its owner's): the key copied for the database's user alone, then run as that user
if [ "$(id -u)" = 0 ]; then
  install -m 400 -o postgres /key/identity /tmp/identity
  exec su-exec postgres "$0" "$@"
fi
ID=/tmp/identity
case "${1:-}" in
  export)
    age -d -i "$ID" "$2" | pg_restore --no-owner --no-privileges --exit-on-error -d "$3" ;;
  base)
    mkdir -p "$3" && chmod 700 "$3"
    age -d -i "$ID" "$2" | tar -x -C "$3"
    # each log segment opened as the replay asks for it
    cat >> "$3/postgresql.auto.conf" <<CONF
restore_command = 'test -f /backups/wal/%f.age && age -d -i $ID -o %p /backups/wal/%f.age'
recovery_target_action = 'promote'
${4:+recovery_target_time = '$4'}
CONF
    touch "$3/recovery.signal" ;;
  *) echo "restore.sh export <file> <url> | restore.sh base <file> <dir> [moment]" >&2; exit 2 ;;
esac
