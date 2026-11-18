#!/bin/sh
# Sila's databases and logins (docs/architecture/ARCHITECTURE.md §19), made once, on an empty cluster:
#   sila_owner   owns Sila's database and its schema: the migrations run under it, and nothing else does
#   sila_app     the app's login: rows only, its rights granted after each migration (server/src/db/roles.ts)
#   sila_backup  reads everything, and takes base backups; writes nothing
#   keycloak     owns Keycloak's own database
set -eu
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
  -v owner_pw="$SILA_OWNER_DB_PASSWORD" -v app_pw="$SILA_APP_DB_PASSWORD" -v backup_pw="$SILA_BACKUP_DB_PASSWORD" -v kc_pw="$KEYCLOAK_DB_PASSWORD" <<'SQL'
create role sila_owner login password :'owner_pw';
create role sila_app login password :'app_pw';
create role sila_backup login replication password :'backup_pw';
grant pg_read_all_data to sila_backup;
create role keycloak login password :'kc_pw';
create database sila owner sila_owner;
create database keycloak owner keycloak;
revoke all on database sila from public;
revoke all on database keycloak from public;
grant connect, temporary on database sila to sila_app;
grant connect on database sila, keycloak to sila_backup;
SQL
# the schema is its owner's alone: nobody else makes objects in it
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname sila -c "alter schema public owner to sila_owner" -c "revoke create on schema public from public"
# base backups stream over a replication connection, for the backup login only
echo "host replication sila_backup all scram-sha-256" >> "$PGDATA/pg_hba.conf"
