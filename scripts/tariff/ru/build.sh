#!/usr/bin/env bash
# Rebuild web/public/data/ru-tariff.json (ТН ВЭД ЕАЭС and ЕТТ ЕАЭС) from the EEC's chapter PDFs.
#   bash scripts/tariff/ru/build.sh <dir with the downloaded PDFs> <Rosstandart's list as text> <the preference goods list as text> \
#     <the preference countries' lists as text> [YYYY-MM-DD: the day the rates are read for]
# The PDFs: every chapter and "Примечания к ЕТТ" linked from eec.eaeunion.org/comission/department/catr/ett/
# (download them into an empty directory of their own). Needs python3 with pdfplumber.
set -euo pipefail
src="$1"; rst="$2"; pgoods="$3"; pcountries="$4"; day="${5:-$(date +%F)}"; here="$(cd "$(dirname "$0")" && pwd)"; work="$(mktemp -d)"
python3 -I "$here/parse_ett.py" $(ls "$src"/ru.[0-9]*.pdf | sort -t. -k2 -n) "$work/items.json"
python3 -I "$here/notes_ett.py" "$(ls "$src"/Примечания_к_ЕТТ_*.pdf | sort | tail -1)" "$day" "$work/notes.json"
python3 -I "$here/build_ru_tariff.py" "$work/items.json" "$work/notes.json" "$day" "$here/../../../web/public/data/ru-tariff.json"
# the bodies' marks and the documents of conformity, from the lists in the corpus (and Rosstandart's), then the lines the
# seed uses, for the browser before the full tariff loads
python3 -I "$here/ru_marks.py" "$here/../../../web/public/data/ru-tariff.json" "$rst"
# the lines the EAEU's tariff preferences cover (preferences.py says where its two texts come from)
python3 -I "$here/preferences.py" "$pgoods" "$pcountries" "$here/../../../web/public/data/ru-tariff.json"
(cd "$here/../../.." && python3 -I scripts/tariff/ru/core.py)
