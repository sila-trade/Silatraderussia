#!/bin/bash
# Live view of the render farm, meant to run as a visible background task in Claude Code.
# Prints a line for every frame saved and every farm event, and calls ensure.sh every minute, so while the
# session is alive the farm is never down for more than a minute. The render itself runs detached (see
# ensure.sh), so stopping this view never stops the render.
FARM="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$FARM/env.sh"
bash "$FARM/status.sh"
declare -A seen; last_status=$(wc -l < "$LOGS/STATUS" 2>/dev/null || echo 0)
while read -r name rest; do seen[$name]=$(find "$STATE/$name-work/raw" -maxdepth 1 -name '[0-9]*.png' ! -name '*.part.png' 2>/dev/null | wc -l); done < <(queued_jobs)
tick=0
while :; do
  sleep 5
  tick=$((tick + 5))
  if [ $((tick % 60)) -eq 0 ]; then out=$(bash "$FARM/ensure.sh"); [ -n "$out" ] && echo "$(date -u +%H:%M:%S) $out"; fi
  now=$(wc -l < "$LOGS/STATUS" 2>/dev/null || echo 0)
  [ "$now" -gt "$last_status" ] && sed -n "$((last_status + 1)),${now}p" "$LOGS/STATUS" | sed 's/^/event /'; last_status=$now
  while read -r name rest; do
    n=$(find "$STATE/$name-work/raw" -maxdepth 1 -name '[0-9]*.png' ! -name '*.part.png' 2>/dev/null | wc -l)
    if [ "$n" -gt "${seen[$name]:-0}" ]; then
      eta=$(grep -ao 'eta [0-9.]*h' "$LOGS/$name.log" 2>/dev/null | tail -1)
      echo "$(date -u +%H:%M:%S) $name: frame $n saved${eta:+ ($eta left)}"
      seen[$name]=$n
    fi
  done < <(queued_jobs)
  [ -z "$(next_job)" ] && { echo "all queued jobs finished"; bash "$FARM/status.sh"; exit 0; }
done
