"""Give each heading of ru-tariff.json its English, from the Harmonized System as the United Nations publishes it
(headings, 4 digits; the ТН ВЭД ЕАЭС follows the HS to 6 digits). Source: UN Comtrade's classification reference for
HS 2022 (H6.json, comtradeapi.un.org), the copy given or fetched. A party abroad reads Sila in English (the owner,
30 November): its file's goods are named by their heading in English, the Russian staying the tariff's own.

    python3 -I scripts/tariff/ru/hs_english.py web/public/data/ru-tariff.json [<H6.json>]
"""
import json, re, sys, urllib.request

URL = "https://comtradeapi.un.org/files/v1/app/reference/H6.json"
path = sys.argv[1]
raw = open(sys.argv[2], encoding="utf-8").read() if len(sys.argv) > 2 else urllib.request.urlopen(URL, timeout=60).read().decode("utf-8")
ref = json.loads(raw)
assert ref.get("classCode") == "H6", f"not the HS 2022 reference: {ref.get('classCode')}"
# each heading's text is "0101 - Horses, asses, mules and hinnies; live": the code, a dash, its words
en = {r["id"]: re.sub(r"^\d{4}\s*-\s*", "", r["text"]).strip() for r in ref["results"] if r.get("aggrlevel") == 4}
d = json.load(open(path, encoding="utf-8"))
given = 0
for code, h in d["headings"].items():
    if code in en:
        d["headings"][code] = [h[0], en[code]]
        given += 1
missing = sorted(set(d["headings"]) - set(en))
json.dump(d, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{given} headings in English; {len(missing)} without: {' '.join(missing[:20])}")
