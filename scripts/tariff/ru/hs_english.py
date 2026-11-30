"""Give each heading of ru-tariff.json its English, from the Harmonized System as the WCO publishes it (headings, 4 digits;
the ТН ВЭД ЕАЭС follows the HS to 6 digits). Source: datasets/harmonized-system, data/harmonized-system.csv (HS 2022,
public domain, ODC-PDDL), the copy given or fetched. A party abroad reads Sila in English (the owner, 30 November): its
file's goods are named by their heading in English, the Russian staying the tariff's own.

    python3 -I scripts/tariff/ru/hs_english.py web/public/data/ru-tariff.json [<harmonized-system.csv>]
"""
import csv, io, json, sys, urllib.request

URL = "https://raw.githubusercontent.com/datasets/harmonized-system/main/data/harmonized-system.csv"
path = sys.argv[1]
raw = open(sys.argv[2], encoding="utf-8").read() if len(sys.argv) > 2 else urllib.request.urlopen(URL, timeout=60).read().decode("utf-8")
en = {r["hscode"]: r["description"].strip() for r in csv.DictReader(io.StringIO(raw)) if r["level"] == "4"}
d = json.load(open(path, encoding="utf-8"))
given = 0
for code, h in d["headings"].items():
    if code in en:
        d["headings"][code] = [h[0], en[code]]
        given += 1
missing = sorted(set(d["headings"]) - set(en))
json.dump(d, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{given} headings in English; {len(missing)} without: {' '.join(missing[:20])}")
