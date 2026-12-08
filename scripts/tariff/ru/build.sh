#!/usr/bin/env bash
# Rebuild web/public/data/ru-tariff.json (ТН ВЭД ЕАЭС and ЕТТ ЕАЭС) from the EEC's chapter PDFs, and mark its lines from
# the official lists: the bodies' controls (the Commission's lists in force, eec.eaeunion.org: bodies_eec.py), the documents
# of conformity (the Commission's list for each technical regulation, conformity_eec.py) and the tariff preferences
# (preferences.py), read from docs.eaeunion.org.
#   bash scripts/tariff/ru/build.sh <dir with the downloaded PDFs> [YYYY-MM-DD: the day the rates are read for] [cache dir]
# The PDFs: every chapter and "Примечания к ЕТТ" linked from eec.eaeunion.org/comission/department/catr/ett/
# (download them into an empty directory of their own). Needs python3 with pdfplumber and python-docx, pdftotext,
# LibreOffice (soffice, for the lists' old Word files) and tesseract with Russian (for an act the portal keeps as a scan).
set -euo pipefail
src="$1"; day="${2:-$(date +%F)}"; here="$(cd "$(dirname "$0")" && pwd)"; work="$(mktemp -d)"; cache="${3:-$work/cache}"
python3 -I "$here/parse_ett.py" $(ls "$src"/ru.[0-9]*.pdf | sort -t. -k2 -n) "$work/items.json"
python3 -I "$here/notes_ett.py" "$(ls "$src"/Примечания_к_ЕТТ_*.pdf | sort | tail -1)" "$day" "$work/notes.json" "$cache"
python3 -I "$here/build_ru_tariff.py" "$work/items.json" "$work/notes.json" "$day" "$here/../../../web/public/data/ru-tariff.json"
# the bodies' marks, from the Commission's lists in force (ru_marks.py stops on a list read empty, and the tariff keeps its
# marks); then the documents of conformity, from the Commission's lists
python3 -I "$here/bodies_eec.py" "$work/bodies.json" "$cache"
python3 -I "$here/ru_marks.py" "$here/../../../web/public/data/ru-tariff.json" "$work/bodies.json"
python3 -I "$here/conformity_eec.py" "$work/conformity.json" "$cache"
python3 -I "$here/conformity_marks.py" "$here/../../../web/public/data/ru-tariff.json" "$work/conformity.json"
# the lines the EAEU's tariff preferences cover, and the user countries (preferences.py says from which acts)
python3 -I "$here/preferences.py" "$here/../../../web/public/data/ru-tariff.json" "$cache"
# the lines the seed uses, for the browser before the full tariff loads
python3 -I "$here/hs_english.py" "$here/../../../web/public/data/ru-tariff.json"
(cd "$here/../../.." && python3 -I scripts/tariff/ru/core.py)
# the goods under mandatory labelling (Распоряжение № 792-р), by the codes this tariff holds
python3 -I "$here/marking.py"
