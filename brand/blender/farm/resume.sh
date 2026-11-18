#!/bin/bash
# Resumes a paused render farm (see pause.sh).
FARM="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$FARM/env.sh"
rm -f "$PAUSED"; status "resumed by resume.sh"
bash "$FARM/ensure.sh" --quiet
bash "$FARM/status.sh"
