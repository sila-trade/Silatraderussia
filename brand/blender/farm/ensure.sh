#!/bin/bash
# Keeps the render farm running: if there is unfinished work and no supervisor, it starts one, detached.
# Fast, idempotent and always exits 0, so it is safe to call any time, as often as you like.
# Claude Code hooks (.claude/settings.json) call it on session start, on every prompt and at the end of
# every turn, and an hourly heartbeat wakes the session, so a recycled machine picks the work back up by itself.
# Usage: ensure.sh [--quiet]   (prints one line only when it restarted the farm or cannot run it)
FARM="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$FARM/env.sh"
say() { [ "${1:-}" = "--quiet" ] || echo "$2"; }
[ -f "$QUEUE" ] || exit 0                                  # nothing queued on this machine
[ -e "$PAUSED" ] && exit 0                                 # paused on purpose (resume.sh)
[ -n "$(next_job)" ] || exit 0                             # everything done
if ! command -v "$BLENDER" >/dev/null 2>&1; then           # work is queued but Blender is missing: say so, never fail silently
  say "${1:-}" "Render farm: work is queued but '$BLENDER' is not installed, so it cannot run. $(bash "$FARM/status.sh" | tr '\n' ' ')"
  exit 0
fi
farm_busy && exit 0                                        # a supervisor (or its Blender) is alive
mkdir -p "$LOGS"
exec 7>>"$LOGS/ensure.lock"; flock -w 5 7 || exit 0       # one ensure at a time decides whether to start
farm_busy && exit 0
setsid nohup bash "$FARM/supervisor.sh" < /dev/null >> "$LOGS/farm.out" 2>&1 7>&- &
for _ in $(seq 40); do farm_busy && break; sleep 0.05; done  # until it holds its locks, so the next ensure sees it
status "ensure: farm was down, started a supervisor"
say "${1:-}" "Render farm was down, so ensure.sh restarted it. $(bash "$FARM/status.sh" | tr '\n' ' ')"
exit 0
