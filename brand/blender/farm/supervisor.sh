#!/bin/bash
# Render farm supervisor: works through the queue one job at a time until every job is done.
# Only one runs per machine: it locks $STATE and $LOCK, and so does the Blender it starts, so a second copy exits.
# Blender saves every frame the moment it finishes and skips saved frames on start, so a crash, a kill or a
# machine restart costs at most the frame in progress. A watchdog kills a Blender that stops making progress.
# Started (and restarted) by ensure.sh; stopped by pause.sh (or `kill <pid in logs/supervisor.pid>`).
{ # the braces make bash read the whole script before running it, so editing this file under a live supervisor is safe
FARM="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$FARM/env.sh"
set -f                                         # job args are split on spaces but never glob-expanded
mkdir -p "$LOGS"
exec 9<"$STATE" 8>>"$LOCK"                     # both locks pass to Blender; see farm_busy in env.sh
flock -w 10 9 && flock -w 10 8 || exit 0       # waits out ensure/status probes, which hold a lock for a moment
echo $$ > "$LOGS/supervisor.pid"
status "supervisor started (pid $$)"

# Kills a Blender that has stopped making progress: no new log line and no new job file for $STALL_S seconds.
# (Normal frames take ~75 s, the slowest seen ~550 s; the ocean bake, loop build and encode all write files.)
watchdog() { # <blender pid> <job name>
  while sleep "$WATCH_EVERY" && kill -0 "$1" 2>/dev/null; do
    since="@$(( $(date +%s) - STALL_S ))"
    [ -n "$(find "$LOGS/$2.log" "$STATE/$2-work" -newermt "$since" -print -quit 2>/dev/null)" ] && continue
    [ -n "$(find "$OUT" -maxdepth 1 -name "$2*" -newermt "$since" -print -quit 2>/dev/null)" ] && continue
    echo "=== WATCHDOG: no progress for ${STALL_S}s, killing Blender (pid $1)" >> "$LOGS/$2.log"
    status "$2: watchdog killed a stuck Blender (pid $1)"
    kill -KILL "$1"; return
  done
}

# TERM stops the farm: Blender is stopped too (its frame in progress is dropped and redone on the next start).
stop=
trap 'stop=1; [ -n "${bpid:-}" ] && kill -TERM "$bpid" 2>/dev/null' TERM

attempt=0
while [ -z "$stop" ] && [ ! -e "$PAUSED" ] && job=$(next_job) && [ -n "$job" ]; do
  read -r name args <<< "$job"
  LOG="$LOGS/$name.log"
  [ "$name" = "${current:-}" ] || { current=$name; attempt=0; script_errors=0; stuck=0; status "$name: start"; }
  attempt=$((attempt + 1))
  free_kb=$(df -Pk "$STATE" | awk 'NR==2 {print $4}')
  free_gb=$(( ${free_kb:-0} / 1048576 ))        # whole GiB, rounded down; 0 if df fails, which means wait
  if [ "$free_gb" -lt "$MIN_FREE_GB" ]; then
    status "$name: low disk (${free_gb}G free), waiting"
    sleep 300 8>&- 9>&- & wait $!; continue
  fi
  frames_before=$(grep -c '^FRAME ' "$LOG" 2>/dev/null)
  echo "=== ATTEMPT $attempt START $(date -u +%FT%TZ)" >> "$LOG"
  # $args is deliberately unquoted: it is the job's list of arguments.
  (cd "$BLENDER_DIR" && export SILA_RENDER_ROOT="$STATE" FARM_DONE_FILE="$LOGS/$name.done" &&
    exec nice -n 10 "$BLENDER" -b --factory-startup -t "$THREADS" \
      --python-exit-code 3 --python sila_assets.py -- "$OUT" $args) < /dev/null >> "$LOG" 2>&1 &
  bpid=$!
  watchdog "$bpid" "$name" < /dev/null 8>&- 9>&- &
  wdog=$!
  wait "$bpid"; code=$?
  while kill -0 "$bpid" 2>/dev/null; do wait "$bpid"; code=$?; done   # a trapped TERM interrupts wait; let Blender finish stopping
  bpid=
  kill "$wdog" 2>/dev/null
  echo "=== ATTEMPT $attempt EXIT $code $(date -u +%FT%TZ)" >> "$LOG"
  if [ "$code" -eq 0 ] || [ -f "$LOGS/$name.done" ]; then
    touch "$LOGS/$name.done"; status "$name: done"; continue
  fi
  [ -z "$stop" ] || break
  # An attempt that saved frames made progress: restart the backoff and the stuck count.
  if [ "$(grep -c '^FRAME ' "$LOG" 2>/dev/null)" -gt "${frames_before:-0}" ]; then attempt=1; stuck=0; else stuck=$((stuck + 1)); fi
  # Blender exits 3 when the Python script raises, which repeats; a job also goes aside after $MAX_STUCK attempts in a
  # row without a new frame. Anything else (killed, crashed) is retried, backing off from 30 s up to 10 min.
  if [ "$code" -eq 3 ]; then script_errors=$((script_errors + 1)); else script_errors=0; fi
  if [ "$script_errors" -ge "$MAX_SCRIPT_ERRORS" ] || [ "$stuck" -ge "$MAX_STUCK" ]; then
    touch "$LOGS/$name.failed"
    status "$name: FAILED (last exit $code; $script_errors Python errors, $stuck attempts without a new frame, in a row); set aside"
    continue
  fi
  wait_s=$(( RETRY_SLEEP * (attempt < 20 ? attempt : 20) ))
  status "$name: attempt $attempt exited $code, retrying in ${wait_s}s"
  sleep "$wait_s" 8>&- 9>&- & wait $!             # a sleep left behind by a killed supervisor must not hold the locks
done
rm -f "$LOGS/supervisor.pid"
if [ -n "$stop" ]; then status "supervisor stopped (TERM)"; exit 1; fi
if [ -e "$PAUSED" ]; then status "supervisor stopped (paused)"; exit 0; fi
status "supervisor finished: queue done"
exit 0
}
