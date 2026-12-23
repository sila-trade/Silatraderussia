#!/bin/bash
# one video: caption-strip changes -> times, OCR text, pill colour
export OMP_THREAD_LIMIT=1
set -u
v="$1"; S=/tmp/claude-0/s/147744282917/scratchpad; o="$S/cap/out/$v"; mkdir -p "$o"
ffmpeg -v info -nostdin -i "$S/drive/vid/$v.mp4" -vf "crop=1920:52:0:1012,select='gt(scene\,0.004)',showinfo" -vsync vfr -f image2 "$o/%05d.png" 2> "$o/ff.log"
grep -o 'pts_time:[0-9.]*' "$o/ff.log" | cut -d: -f2 > "$o/times.txt"
: > "$o/cap.tsv"; i=0
while read -r t; do i=$((i+1)); f=$(printf "%s/%05d.png" "$o" $i); [ -f "$f" ] || continue
  txt=$(convert "$f" -colorspace gray -resize 150% png:- 2>/dev/null | timeout 15 tesseract stdin stdout -l rus --psm 11 2>/dev/null | tr '\n' ' ' | sed 's/  */ /g')
  [ -z "$txt" ] && txt=$(timeout 15 tesseract "$f" stdout -l rus --psm 11 2>/dev/null | tr '\n' ' ')
  col=$(convert "$f" -crop 1x1+34+26 -format '%[hex:p{0,0}]' info: 2>/dev/null)
  printf "%s\t%s\t%s\n" "$t" "$col" "$txt" >> "$o/cap.tsv"
done < "$o/times.txt"
echo "$v $(wc -l < "$o/cap.tsv")"
