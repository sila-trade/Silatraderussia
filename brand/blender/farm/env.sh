# Shared settings for the render farm (sourced by the other scripts, never run on its own).
# Every path can be overridden with an environment variable, which the tests use to run in a sandbox.
FARM_ROOT=${FARM_ROOT:-$(cd "$FARM/../../.." && pwd)}      # repo root (brand/blender/farm → ../../..)
STATE=${FARM_STATE:-$FARM_ROOT/brand/renders}              # machine-local state, git-ignored; Blender's work folders live here
LOGS=$STATE/logs
QUEUE=$STATE/queue.txt                                     # one job per line: <name> <sila_assets.py args…>
LOCK=$LOGS/farm.lock                                       # locked, with $STATE itself, by the supervisor and its Blender
PAUSED=$STATE/paused                                       # while this file exists nothing starts (pause.sh / resume.sh)
OUT=${FARM_OUT:-$FARM_ROOT/web/public/media}               # where finished films land
BLENDER_DIR=${FARM_BLENDER_DIR:-$FARM_ROOT/brand/blender}
BLENDER=${FARM_BLENDER:-blender}
THREADS=${FARM_THREADS:-4}
MIN_FREE_GB=${FARM_MIN_FREE_GB:-4}
RETRY_SLEEP=${FARM_RETRY_SLEEP:-30}                        # first retry wait; grows to 20x
MAX_SCRIPT_ERRORS=${FARM_MAX_SCRIPT_ERRORS:-5}             # Python errors in a row before a job is set aside
MAX_STUCK=${FARM_MAX_STUCK:-12}                            # failed attempts in a row without a new frame before a job is set aside
STALL_S=${FARM_STALL_S:-3600}                              # no new log line or job file for this long: Blender is stuck, kill it
WATCH_EVERY=${FARM_WATCH_EVERY:-60}                        # how often the stall watchdog looks

status() { mkdir -p "$LOGS"; echo "$(date -u +%FT%TZ) $*" >> "$LOGS/STATUS"; }

# The queued jobs (name and args), skipping blank lines and comments.
queued_jobs() { [ -f "$QUEUE" ] && grep -Ev '^[[:space:]]*(#|$)' "$QUEUE"; }

# The first job that is neither done nor set aside, or nothing.
next_job() {
  local name rest
  while read -r name rest; do
    [ -f "$LOGS/$name.done" ] || [ -f "$LOGS/$name.failed" ] || { echo "$name $rest"; return; }
  done < <(queued_jobs)
}

# True while a supervisor or its Blender is alive. They lock the state folder itself (so deleting logs/ or a
# "stale-looking" farm.lock can't let a second farm start) and logs/farm.lock. flock exits 1 only when the lock is held.
farm_busy() {
  [ -d "$STATE" ] || return 1
  flock -n "$STATE" true 2>/dev/null; [ $? -eq 1 ] && return 0
  [ -e "$LOCK" ] || return 1
  flock -n "$LOCK" true 2>/dev/null; [ $? -eq 1 ]
}
