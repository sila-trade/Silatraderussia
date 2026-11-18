# Sila's Keycloak (docs/adr/0015): Keycloak 26 built for PostgreSQL, with Sila's sign-in theme, its realm (imported on
# the first start) and its common-password list. docker build -t sila-keycloak infra/keycloak
#
# At run time: KC_DB_URL, KC_DB_USERNAME, KC_DB_PASSWORD (its own database or schema, KC_DB_SCHEMA), KC_HOSTNAME (its
# public address), SILA_PUBLIC_URL (the app's public address), SILA_INTERNAL_URL (where Keycloak reaches the app server
# for back-channel logout), SILA_KC_CLIENT_SECRET and SILA_KC_ADMIN_SECRET (the same values as the app server's
# KEYCLOAK_CLIENT_SECRET and KEYCLOAK_ADMIN_CLIENT_SECRET), and KC_BOOTSTRAP_ADMIN_USERNAME / _PASSWORD for the first
# start only. TLS ends in front of it (KC_PROXY_HEADERS=xforwarded).

FROM quay.io/keycloak/keycloak:26.8.0 AS build
# KC_CACHE: ispn (the default) for a cluster; local for a single small instance such as a sandbox on a free plan. It is
# fixed at build time, so a host that passes its settings as build arguments (Render) builds the one it runs.
ARG KC_CACHE=ispn
ENV KC_DB=postgres KC_HEALTH_ENABLED=true KC_METRICS_ENABLED=true KC_CACHE=${KC_CACHE}
COPY themes/sila /opt/keycloak/themes/sila
RUN /opt/keycloak/bin/kc.sh build

FROM quay.io/keycloak/keycloak:26.8.0
COPY --from=build /opt/keycloak/ /opt/keycloak/
COPY realm-sila.json /opt/keycloak/data/import/realm-sila.json
COPY password-blacklists /opt/keycloak/data/password-blacklists
ENV KC_DB=postgres KC_HEALTH_ENABLED=true KC_METRICS_ENABLED=true KC_HTTP_ENABLED=true KC_PROXY_HEADERS=xforwarded SILA_KC_SSL_REQUIRED=external
# the realm is imported on a database that doesn't have it yet; a deployment whose database has it sets
# SILA_KC_IMPORT_REALM=false and starts without reading the file again (about 12 s of each start on a small host)
ENV SILA_KC_IMPORT_REALM=true
EXPOSE 8080
ENTRYPOINT ["/bin/bash", "-c", "exec /opt/keycloak/bin/kc.sh start --optimized $([ \"$SILA_KC_IMPORT_REALM\" = true ] && echo --import-realm)"]
