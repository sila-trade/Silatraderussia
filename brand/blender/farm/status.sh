#!/bin/bash
# One line per queued job: done, set aside, or frames saved so far with Blender's estimate; then the farm's state.
FARM="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$FARM/env.sh"
[ -f "$QUEUE" ] || { echo "farm: no queue"; exit 0; }
while read -r name rest; do
  if [ -f "$LOGS/$name.done" ]; then echo "$name: done"; continue; fi
  if [ -f "$LOGS/$name.failed" ]; then echo "$name: FAILED, set aside (see logs/$name.log; delete logs/$name.failed to retry)"; continue; fi
  saved=$(find "$STATE/$name-work/raw" -maxdepth 1 -name '[0-9]*.png' ! -name '*.part.png' 2>/dev/null | wc -l)
  last=$(grep -ao 'FRAME [0-9]*/[0-9]*.*eta [0-9.]*h' "$LOGS/$name.log" 2>/dev/null | tail -1)
  total=$(sed -n 's#^FRAME [0-9]*/\([0-9]*\).*#\1#p' <<< "$last")
  eta=$(sed -n 's#.*eta \([0-9.]*h\)#\1#p' <<< "$last")
  echo "$name: $saved/${total:-?} frames${eta:+, about $eta left}"
done < <(queued_jobs)
if farm_busy; then echo "farm: running"; elif [ -e "$PAUSED" ]; then echo "farm: paused"; else echo "farm: stopped"; fi
