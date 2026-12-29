#!/usr/bin/env bash
# LM stand: own folder, port 8201, keycloak-lm on 8281, DBs sila_stand_lm/sila_test_lm. Test-only secrets made locally.
set -uo pipefail
ST=/tmp/claude-0/s/147744282917/scratchpad/audit3/LM
cd $ST
[ -d app ] || { mkdir app && (cd /home/user/Silatraderussia && git archive e1c14a69) | tar -x -C app; }
ln -sfn /home/user/Silatraderussia/web/node_modules app/web/node_modules
ln -sfn /home/user/Silatraderussia/server/node_modules app/server/node_modules
[ -f secrets.env ] || { cat > secrets.env <<E2
APP_SECRET=lm-stand-$(openssl rand -hex 24)
TEST_ROUTES_SECRET=lm-routes-$(openssl rand -hex 12)
KC_CLIENT=lm-client-$(openssl rand -hex 12)
KC_ADMIN=lm-admin-$(openssl rand -hex 12)
KC_BOOT=lm-boot-$(openssl rand -hex 12)
FIXTURE_PASSWORD=Lm-Fixture-$(openssl rand -hex 6)-Aa1
DBPASS=lm$(openssl rand -hex 8)
E2
chmod 600 secrets.env; }
set -a; . ./secrets.env; set +a
su postgres -c "psql -qtc \"select 1 from pg_roles where rolname='sila_lm'\"" | grep -q 1 || su postgres -c "psql -qc \"create role sila_lm login createdb password '$DBPASS'\""
for d in sila_stand_lm sila_test_lm; do su postgres -c "psql -qtc \"select 1 from pg_database where datname='$d'\"" | grep -q 1 || su postgres -c "psql -qc 'create database $d owner sila_lm'"; done
echo "db ok"
docker rm -f keycloak-lm >/dev/null 2>&1
docker run -d --name keycloak-lm --network host \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=kcadmin -e KC_BOOTSTRAP_ADMIN_PASSWORD=$KC_BOOT \
  -e SILA_PUBLIC_URL=http://localhost:8201 -e SILA_INTERNAL_URL=http://localhost:8201 -e SILA_KC_SSL_REQUIRED=none -e SILA_KC_REALM=sila_test \
  -e SILA_KC_CLIENT_SECRET=$KC_CLIENT -e SILA_KC_ADMIN_SECRET=$KC_ADMIN \
  -v "$ST/app/infra/keycloak/realm-sila.json:/opt/keycloak/data/import/realm-sila.json:ro" \
  -v "$ST/app/infra/keycloak/themes/sila:/opt/keycloak/themes/sila:ro" \
  -v "$ST/app/infra/keycloak/password-blacklists:/opt/keycloak/data/password-blacklists:ro" \
  quay.io/keycloak/keycloak:26.8.0 start-dev --http-port 8281 --import-realm >/dev/null
for i in $(seq 1 180); do curl -sf localhost:8281/realms/sila_test/.well-known/openid-configuration >/dev/null && break; sleep 1; done
curl -sf localhost:8281/realms/sila_test/.well-known/openid-configuration >/dev/null && echo "keycloak ok" || { docker logs keycloak-lm 2>&1 | tail -20; }
cd $ST/app/web && [ -d out-live ] || { NODE_ENV=production NEXT_PUBLIC_SILA_MODE=live npm run build > $ST/web-build.log 2>&1 && mv out out-live && echo "web ok" || echo "web build failed"; }
