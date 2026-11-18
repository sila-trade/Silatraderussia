#!/bin/bash
# The regression suite: every workflow, as every kind of user, against the static build in web/out
# (npm run build first). Screenshots land in tests/e2e/out. Needs Playwright with Chromium; the two
# sign-in tests need SILA_DEMO_PW. One test: bash tests/e2e/run.sh origin
cd "$(dirname "$0")" && mkdir -p out && cd out
TESTS=${*:-"ns p1 p2 p3 p4 p5 p6 p7 p8 msg clients decl team fixes bl cust walk4 walk3t tar tar3 tabs bank inline cxnew custlogin wizard adddoc caselogin sheet agency confirm stake origin bankset invite appoint papers scenes film autosend bankflow"}
# suites run side by side (JOBS at a time, default 3); each serves its own copy of web/out on a free port
JOBS=${JOBS:-3}
fails=0
# the two sign-in tests need the demo password; without it (CI with no secret) they are skipped and said so
if [ -z "$SILA_DEMO_PW" ]; then TESTS=$(echo " $TESTS " | sed 's/ custlogin / /; s/ caselogin / /'); echo "custlogin, caselogin: skipped (no SILA_DEMO_PW)"; fi
one() {
  t=$1; timeout 900 node ../$t.cjs > $t.log 2>&1; code=$?
  # a run that crashed or never got to its checks is a failure, not a quiet zero
  if [ $code -ne 0 ] && ! grep -q '^FAIL\|^ERROR' $t.log; then echo "ERROR exited with code $code: $(grep -m1 -i 'error' $t.log)" >> $t.log; fi
  if ! grep -q '^PASS\|^FAIL\|^ERROR' $t.log; then echo "ERROR no checks ran" >> $t.log; fi
}
export -f one
# the film's suite times its frames as they paint: it runs alone once the rest are done, not beside two other browsers
ALONE="film"
printf '%s\n' $TESTS | grep -vxF "$(printf '%s\n' $ALONE)" | xargs -P "$JOBS" -I{} bash -c 'one {}'
for t in $ALONE; do case " $TESTS " in *" $t "*) one $t ;; esac; done
for t in $TESTS; do
  p=$(grep -c '^PASS' $t.log); f=$(grep -c '^FAIL\|^ERROR' $t.log)
  echo "$t: $p pass, $f fail"; grep '^FAIL\|^ERROR' $t.log | head -5
  # on GitHub, each failing check as an annotation too (readable without the log)
  [ -n "$GITHUB_ACTIONS" ] && grep '^FAIL\|^ERROR' $t.log | head -10 | sed "s/^/::error title=demo e2e $t::/"
  fails=$((fails + f))
done
exit $((fails > 0))
