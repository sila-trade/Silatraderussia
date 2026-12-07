#!/usr/bin/env bash
# The A–Z scenario: every stage in order, from an empty database (stage 1 resets it), against a running Sila server set
# up as README.md "The A–Z scenario" says (sandbox and test routes on, the outside feeds on, a local chain,
# Keycloak, the sources mirror). Each stage's checks go to out/scenario/<stage>.log, its screenshots to shots/ and the
# documents it printed to docs/; the run fails if any check failed or a stage stopped.
#
#   SCENARIO_PW   the password every account in the run signs in with (Sila's admin included); Keycloak's rules apply
#   SCENARIO_DB   the server's database, for stage 7's count of the commands that ran
#   BASE          the server (default http://localhost:8080)
#   STAGES        a subset, in order (default: all); later stages need the earlier ones' state
#
#   web/tests/e2e-live/scenario/run.sh [--fresh]     --fresh clears the last run's screenshots, documents and notes
set -u
cd "$(dirname "$0")/../../.."
: "${SCENARIO_PW:?set SCENARIO_PW: the password every account in the scenario signs in with}"
: "${SCENARIO_DB:?set SCENARIO_DB: the database URL the server uses}"
export SCENARIO_PW SCENARIO_DB
OUT=tests/e2e-live/out/scenario
# (5b-platforms, an eBL between two platforms, is set aside with eBL interop: server/src/dcsa/pint.ts EBL_INTEROP; run it
# by STAGES when interop returns)
STAGES="${STAGES:-1-parties 2-rice 3-desks 4-dairy 5-breakers 5c-repeat 6-exceptions}"
if [ "${1:-}" = "--fresh" ]; then
  rm -rf "$OUT/shots" "$OUT/docs" "$OUT/sources" "$OUT/dcsa"
  rm -f "$OUT/ctx.json" "$OUT/coverage.json" "$OUT"/*.log "$OUT"/*.err
fi
mkdir -p "$OUT"
failed=0
for st in $STAGES; do
  echo "== $st, $(date -u +%H:%M) UTC"
  TRACE=1 timeout "${STAGE_TIMEOUT:-2400}" node "tests/e2e-live/scenario/$st.cjs" > "$OUT/$st.log" 2> "$OUT/$st.err"
  code=$?
  passed=$(grep -c '^PASS' "$OUT/$st.log"); fails=$(grep -c '^FAIL\|^ERROR' "$OUT/$st.log")
  echo "$st: $passed passed, $fails failed$([ "$code" != 0 ] && echo ", exit $code")"
  grep '^FAIL\|^ERROR' "$OUT/$st.log" | cut -c1-600
  # a stage that stopped without a check (a crash, a port in use) shows in its .err
  if [ "$passed" = 0 ] || [ "$code" != 0 ] && [ "$fails" = 0 ]; then tail -5 "$OUT/$st.err"; fi
  if [ "$fails" != 0 ] || [ "$code" != 0 ] || [ "$passed" = 0 ]; then failed=1; fi
done
exit $failed
