#!/bin/bash
# Pauses the render farm on purpose: nothing restarts it until resume.sh. The frame in progress is redone later.
FARM="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$FARM/env.sh"
mkdir -p "$STATE"; touch "$PAUSED"; status "paused by pause.sh"
pid=$(cat "$LOGS/supervisor.pid" 2>/dev/null)
if [ -n "$pid" ] && tr '\0' ' ' < "/proc/$pid/cmdline" 2>/dev/null | grep -q "farm/supervisor.sh"; then
  kill -TERM "$pid"
  for _ in $(seq 60); do farm_busy || break; sleep 0.5; done
fi
bash "$FARM/status.sh"
