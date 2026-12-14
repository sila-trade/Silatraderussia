#!/usr/bin/env bash
# SR (second audit): put back a seat's Keycloak sign-in that an earlier seat's closeAccount/removeMember deleted on SR's
# stand (realm sila_test, Keycloak on 8185), with the stand's fixture password, and point sila_stand_sr's account at it.
# Needs KEYCLOAK_URL, KEYCLOAK_REALM, KEYCLOAK_ADMIN_CLIENT_SECRET, FIXTURE_PASSWORD in the environment. Prints no secret.
set -euo pipefail
email="$1"
T=$(curl -s -X POST "$KEYCLOAK_URL/realms/$KEYCLOAK_REALM/protocol/openid-connect/token" -d grant_type=client_credentials -d client_id="${KEYCLOAK_ADMIN_CLIENT_ID:-sila-server}" --data-urlencode client_secret="$KEYCLOAK_ADMIN_CLIENT_SECRET" | python3 -c "import sys,json;print(json.load(sys.stdin)['access_token'])")
U="$KEYCLOAK_URL/admin/realms/$KEYCLOAK_REALM/users"
id=$(curl -s -H "Authorization: Bearer $T" "$U?email=$email&exact=true" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d[0]['id'] if d else '')")
if [ -z "$id" ]; then
  body=$(python3 -c "import json,os,sys;print(json.dumps({'username':sys.argv[1],'email':sys.argv[1],'emailVerified':True,'enabled':True,'credentials':[{'type':'password','value':os.environ['FIXTURE_PASSWORD'],'temporary':False}]}))" "$email")
  id=$(curl -s -D - -o /dev/null -X POST -H "Authorization: Bearer $T" -H "content-type: application/json" -d "$body" "$U" | grep -i '^location:' | tr -d '\r' | awk -F/ '{print $NF}')
  echo "$email: sign-in made again"
fi
PGPASSWORD=sila psql -h 127.0.0.1 -U sila -d sila_stand_sr -qc "update users set kc_id = '$id' where lower(email) = lower('$email')"
