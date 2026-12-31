#!/bin/bash
# The gate before a commit, cheapest first, each stage in parallel where it can be, and only what changed:
#   scripts/check.sh                     typecheck both packages, lint the changed web files, the guards, and the tests
#                                        of the lane the change touches (the files changed since the last commit):
#                                          the rules core or the server: the core lane, its walks sampled
#                                          the reader alone (server/src/reader, scripts/sim): the reader's tests and its
#                                            gate on the simulated documents (test/reader-simulated.test.ts)
#                                          test files alone: those files
#                                          anything else (docs, brand): no tests; CI's release run has them all
#                                        and beside the lane: the web build when a screen changed (web/src/app,
#                                        web/src/components, web/public), the realm's own checks when infra/keycloak did
#   scripts/check.sh --all               the whole core lane whatever changed
#   scripts/check.sh --db                and the database tests (Postgres and Keycloak running)
#   scripts/check.sh --full              core and database tests and the build, every walk with its checks on every
#                                        party's screen at every step, and CI's own gates on them: the text audit and
#                                        the coverage floor (what CI's release run does, on this machine, when wanted:
#                                        no release waits on it; the live browser suites run in CI's release run)
set -u
cd "$(dirname "$0")/.."
db=0; full=0; all=0
while [ $# -gt 0 ]; do case "$1" in
  --db) db=1 ;; --all) all=1 ;; --full) full=1; db=1; all=1; export SILA_WALKS=full ;; *) echo "unknown option $1"; exit 2 ;;
esac; shift; done
# the lane: what the files changed since the last commit reach (never every suite for a change that reaches few)
changed=$( (git diff --name-only --diff-filter=d HEAD; git ls-files --others --exclude-standard) | sort -u)
if [ $all -eq 1 ] || echo "$changed" | grep -qE '^web/src/lib/|^server/(package(-lock)?\.json|tsconfig\.json|vitest\.config\.ts)$|^web/package\.json$' 2>/dev/null \
  || echo "$changed" | grep -P '^server/src/' | grep -qvP '^server/src/reader/'; then lane=core
elif echo "$changed" | grep -qE '^server/src/reader/|^server/scripts/sim/'; then lane=reader
elif echo "$changed" | grep -qE '^server/test/.*\.test\.ts$'; then lane=files
else lane=none; fi
# (beside the lane: the screens are built, and the realm checked, when they changed: audit SR-11)
screens=0; echo "$changed" | grep -qE '^web/src/(app|components)/|^web/public/' && screens=1
realm=0; echo "$changed" | grep -qE '^infra/keycloak/' && realm=1
log=$(mktemp -d); fail=0
# (--full keeps what each party is told, for the text audit after: CI does the same)
[ $full -eq 1 ] && export TEXT_OUT="${TEXT_OUT:-$log/text}"
stage() { local s=$SECONDS; echo "── $1"; shift; "$@"; local c=$?; echo "   $([ $c -eq 0 ] && echo ok || echo FAILED) in $((SECONDS - s))s"; [ $c -eq 0 ] || fail=1; return $c; }

types() {
  (cd web && npx tsc --noEmit -p . > "$log/web-tsc" 2>&1) & a=$!
  (cd server && npx tsc --noEmit -p . > "$log/server-tsc" 2>&1) & b=$!
  # lint only the web files changed since the last commit (the whole tree when nothing is committed yet)
  local changed; changed=$( (git diff --name-only --diff-filter=d HEAD -- web/src; git ls-files --others --exclude-standard web/src) | grep -E '\.(ts|tsx)$' | sed 's#^web/##' | sort -u)
  (cd web && { [ -z "$changed" ] || npx eslint --max-warnings=-1 $changed; } > "$log/eslint" 2>&1) & c=$!
  # (and the server's changed files the same way, by server/eslint.config.mjs, run with the web's ESLint)
  local changed_s; changed_s=$( (git diff --name-only --diff-filter=d HEAD -- server/src; git ls-files --others --exclude-standard server/src) | grep -E '\.ts$' | sed 's#^server/##' | sort -u)
  (cd server && { [ -z "$changed_s" ] || ../web/node_modules/.bin/eslint --max-warnings=-1 $changed_s; } > "$log/eslint-server" 2>&1) & j=$!
  # the rules stay plain TypeScript the server can run (the server's image build refuses otherwise)
  node server/scripts/check-core-boundary.mjs > "$log/boundary" 2>&1 & d=$!
  # (a sentence about a file is a function in the rules core: the screens may compose fewer, never more)
  node server/scripts/check-wording.mjs > "$log/wording" 2>&1 & e=$!
  # (a fact about a file is one function every reader calls: the copies written by hand may fall, never grow)
  node server/scripts/check-facts.mjs > "$log/facts" 2>&1 & g=$!
  # (a state field is read by its fact function only: the reads left elsewhere may fall, never grow; docs/build/FACTS-PLAN.md)
  node server/scripts/check-reads.mjs > "$log/reads" 2>&1 & i=$!
  # (the platform is Russia's: no name of the market it was adapted from, in code, tests or tools)
  node server/scripts/check-home.mjs > "$log/home" 2>&1 & h=$!
  # (what the owner took out of the screens stays out: docs/build/SCREENS-LOCK.md)
  node server/scripts/check-screens.mjs > "$log/screens" 2>&1 & k=$!
  # (the live suites name a screen's words by the catalogue's sentences: a reworded or removed one fails here, not in CI)
  node server/scripts/check-live-words.mjs > "$log/live-words" 2>&1 & lw=$!
  # (a query's row has the types the pool returns: a timestamp is a string, never a Date)
  node server/scripts/check-db-rows.mjs > "$log/db-rows" 2>&1 & dr=$!
  local r=0; wait $a || r=1; wait $b || r=1; wait $c || r=1; wait $j || r=1; wait $d || r=1; wait $e || r=1; wait $g || r=1; wait $i || r=1; wait $h || r=1; wait $k || r=1; wait $lw || r=1; wait $dr || r=1
  cat "$log/web-tsc" "$log/server-tsc"; grep -v "core boundary ok" "$log/boundary"; grep -E "error|✖" "$log/eslint" "$log/eslint-server"; sed 's/^/   /' "$log/wording" "$log/facts" "$log/reads" "$log/home" "$log/screens" "$log/live-words" "$log/db-rows"; return $r
}
tests() {
  case $lane in
    core) node server/scripts/test.mjs "$([ $db -eq 1 ] && echo both || echo core)" ;;
    # (the reader's own files, its gates on the measured and the simulated documents among them)
    reader) node server/scripts/test.mjs core reader sim- kept-reads decl-read $(echo "$changed" | grep -E '^server/test/.*\.test\.ts$' | sed 's#^server/##') ;;
    files) node server/scripts/test.mjs core $(echo "$changed" | grep -E '^server/test/.*\.test\.ts$' | sed 's#^server/##') ;;
    none) echo "   nothing a test reaches changed (docs, brand): CI's release run has every suite" ;;
  esac
}
# CI's gates after the tests: the mechanics of what each party is told, and what the core tests reach in the rules core
# (the core lane again, its walks quick, with coverage)
audit() { node server/scripts/text-audit.mjs "$TEXT_OUT" --gate | tail -3; return "${PIPESTATUS[0]}"; }
floor() {
  (cd server && SILA_WALKS=quick node scripts/test.mjs core --coverage.enabled --coverage.provider=v8 --coverage.allowExternal \
    "--coverage.include=**/web/src/lib/sila/**" --coverage.reporter=json --coverage.reportsDirectory="$log/cov" > "$log/cov-run" 2>&1) || { tail -20 "$log/cov-run"; return 1; }
  node server/scripts/coverage-floor.mjs "$log/cov" | sed -n '/Under the floor/,$p;/Every file/p'; return "${PIPESTATUS[0]}"
}
# the realm Keycloak imports: it parses, and its password policy is the one the sign-in's tests hold it to
realm_check() {
  node -e 'JSON.parse(require("fs").readFileSync("infra/keycloak/realm-sila.json", "utf8"))' || return 1
  node server/scripts/test.mjs core test/zz-audit/A6-07.test.ts
}
build() {
  if [ -f web/out/index.html ] && [ -z "$(find web/src web/public -newer web/out/index.html -print -quit)" ]; then echo "   web/out is current"; return 0; fi
  (cd web && npm run build > "$log/build" 2>&1) || { tail -30 "$log/build"; return 1; }
}

stage "types and lint" types
echo "── lane: $lane"
stage "server tests" tests
[ $full -eq 1 ] && { stage "text audit" audit; stage "coverage floor" floor; }
if [ $full -eq 1 ] || [ $screens -eq 1 ]; then stage "web build" build; fi
[ $realm -eq 1 ] && stage "realm" realm_check
rm -rf "$log"
exit $fail
