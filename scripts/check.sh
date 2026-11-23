#!/bin/bash
# The gate before a commit, cheapest first, each stage in parallel where it can be, and only what changed:
#   scripts/check.sh                     typecheck both packages, lint the changed web files, the server core tests
#   scripts/check.sh --db                and the database tests (Postgres and Keycloak running)
#   scripts/check.sh --e2e "bank decl"   and those browser suites, side by side (the web build first, if web/src
#                                        changed since the last one)
#   scripts/check.sh --full              core and database tests and the build, every walk with its checks on every
#                                        party's screen at every step, and CI's own gates on them: the text audit and
#                                        the coverage floor (what CI's release run does, on this machine, when wanted:
#                                        no release waits on it; browser suites only as named)
set -u
cd "$(dirname "$0")/.."
db=0; e2e=""; full=0
while [ $# -gt 0 ]; do case "$1" in
  --db) db=1 ;; --full) full=1; db=1; export SILA_WALKS=full ;; --e2e) shift; e2e="$1" ;; *) echo "unknown option $1"; exit 2 ;;
esac; shift; done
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
  local r=0; wait $a || r=1; wait $b || r=1; wait $c || r=1; wait $d || r=1; wait $e || r=1; wait $g || r=1; wait $i || r=1; wait $h || r=1
  cat "$log/web-tsc" "$log/server-tsc"; grep -v "core boundary ok" "$log/boundary"; grep -E "error|✖" "$log/eslint"; sed 's/^/   /' "$log/wording" "$log/facts" "$log/reads" "$log/home"; return $r
}
tests() { node server/scripts/test.mjs "$([ $db -eq 1 ] && echo both || echo core)"; }
# CI's gates after the tests: the mechanics of what each party is told, and what the core tests reach in the rules core
# (the core lane again, its walks quick, with coverage)
audit() { node server/scripts/text-audit.mjs "$TEXT_OUT" --gate | tail -3; return "${PIPESTATUS[0]}"; }
floor() {
  (cd server && SILA_WALKS=quick node scripts/test.mjs core --coverage.enabled --coverage.provider=v8 --coverage.allowExternal \
    "--coverage.include=**/web/src/lib/sila/**" --coverage.reporter=json --coverage.reportsDirectory="$log/cov" > "$log/cov-run" 2>&1) || { tail -20 "$log/cov-run"; return 1; }
  node server/scripts/coverage-floor.mjs "$log/cov" | sed -n '/Under the floor/,$p;/Every file/p'; return "${PIPESTATUS[0]}"
}
build() {
  if [ -f web/out/index.html ] && [ -z "$(find web/src web/public -newer web/out/index.html -print -quit)" ]; then echo "   web/out is current"; return 0; fi
  (cd web && npm run build > "$log/build" 2>&1) || { tail -30 "$log/build"; return 1; }
}
browser() { NODE_PATH="$(npm root -g):$PWD/web/node_modules" bash web/tests/e2e/run.sh $e2e; }

stage "types and lint" types
stage "server tests" tests
[ $full -eq 1 ] && { stage "text audit" audit; stage "coverage floor" floor; }
# (browser suites only as named: never all of them)
if [ -n "$e2e" ]; then stage "web build" build && stage "browser suites" browser; elif [ $full -eq 1 ]; then stage "web build" build; fi
rm -rf "$log"
exit $fail
