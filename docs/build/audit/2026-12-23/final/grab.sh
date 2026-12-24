#!/bin/bash
read v ft out <<< "$1"
ffmpeg -loglevel error -y -ss "$ft" -i /tmp/claude-0/s/147744282917/scratchpad/drive/vid/$v.mp4 -frames:v 1 -vf "crop=1371:912:18:89" -q:v 3 "$out"
