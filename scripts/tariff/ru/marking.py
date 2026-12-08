#!/usr/bin/env python3
"""The goods under mandatory labelling with identification means («Честный знак»), by their ТН ВЭД ЕАЭС codes, from
the list the Government keeps (Распоряжение Правительства РФ от 28.04.2018 № 792-р) as the corpus holds it
(web/public/law/ru-rp-792-2018.json): each of its items with its name, the day labelling became mandatory, and its
codes. The table's cells run together in the official text ("2402 10 000 02402 20 100 0"): the ОКПД 2 codes and the
dates are taken out first, then the ТН ВЭД codes read one after another. An item's exceptions (a product group it
leaves out, goods packed in a shop) are the list's to apply: the requirement says so, it doesn't decide them.
  python3 scripts/tariff/ru/marking.py   writes web/src/lib/sila/regulation/marking.ts
"""
import json, re, os, hashlib, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
SRC = os.path.join(ROOT, "web", "public", "law", "ru-rp-792-2018.json")
OUT = os.path.join(ROOT, "web", "src", "lib", "sila", "regulation", "marking.ts")
MONTHS = {"января": 1, "февраля": 2, "марта": 3, "апреля": 4, "мая": 5, "июня": 6, "июля": 7, "августа": 8,
          "сентября": 9, "октября": 10, "ноября": 11, "декабря": 12}
DATE = re.compile(r"(\d{1,2})\s*(" + "|".join(MONTHS) + r")\s*(\d{4})\s*г\.?")
CODE = re.compile(r"\d{4}(?: \d{2}(?: \d{3}(?: \d)?)?)?")
TARIFF = set(l[0] for l in json.load(open(os.path.join(ROOT, "web", "public", "data", "ru-tariff.json"), encoding="utf-8"))["lines"])

def known(code):
    return any(t.startswith(code) for t in TARIFF)

def item(text):
    """An item as the list's table has it: the name, its ТН ВЭД codes, its ОКПД 2 codes, the day labelling became
    mandatory, and notes. Only the codes' column is read for codes (the notes name classifications' codes and acts' years
    too), and the day is the first one after it."""
    lines = text.split("\n")
    k = 0
    # (the name ends where the codes' column begins, a line opening with a code: a name holds numbers of its own, "не
    # более 7 об.%", "40 суток", "10 кг", "до 14 лет", and those items were dropped, RG-01)
    while k < len(lines) and not re.match(r"\s*\d{4}", lines[k]):
        k += 1
    name = " ".join(l.strip() for l in lines[:k] if l.strip())
    # (the codes' column runs to the first line of the ОКПД 2 column or the day; what the list puts in brackets there, an
    # exception "(кроме …", "(за исключением …", a limit "(в части …", "(в виде …", may run over several lines and holds
    # codes of its own, which are not the item's: cut whole before any code is read, QA L4-01)
    j = k
    while j < len(lines) and not (re.search(r"\d{2}\.\d{1,2}", lines[j]) or DATE.search(lines[j]) or re.fullmatch(r"\s*\d{1,2}\s*", lines[j])):
        j += 1
    column = "\n".join(lines[k:j])
    cleaned = re.sub(r"\([^)]*\)", " ", column)
    if "(" in cleaned or ")" in cleaned:
        raise SystemExit(f"an exception of an item of the list isn't closed: {column!r}")
    # (a code run into the next, "9405 11 009405 19 00", "1507 10 9001507 90 900": the next one's four digits part
    # them, or both were lost)
    cleaned = re.sub(r"(?<=\d)(?=\d{4}(?:\s|$))", "|", cleaned)
    found = [m.group(0).replace(" ", "") for m in CODE.finditer(cleaned)]
    partial = "(" in column or bool(re.search(r"кроме|за исключением|в части|руководствоваться", text))
    k = j
    codes = found
    rest = re.sub(r"\s+", " ", "\n".join(lines[k:]))
    m = DATE.search(rest)
    since = datetime.date(int(m.group(3)), MONTHS[m.group(2)], int(m.group(1))) if m else None
    # (an item the list says is read with a further classification, the medical devices' or the rehabilitation aids',
    # names its goods only with it: a heading alone, 9403's furniture, would take in goods the item doesn't mean)
    if "дополнительно следует руководствоваться" in text:
        codes = [c for c in codes if len(c) >= 8]
    read = [c for c in dict.fromkeys(codes) if known(c)]
    # (an item that took fewer codes than its column holds outside the brackets stops the build: a code the tariff doesn't
    # hold, or one lost to the column's layout, is never dropped silently, QA L4-01)
    lost = [c for c in dict.fromkeys(codes) if c not in read]
    if lost:
        raise SystemExit(f"codes of an item of the list read from its column but not taken: {lost}: {column!r}")
    return name, since, read, partial

d = json.load(open(SRC, encoding="utf-8"))
items = []
for p in d["provisions"]:
    if not p["id"].startswith("A1-"):
        continue
    name, since, codes, partial = item(p["text"]["ru"])
    # (an item read without its codes or its day stops the build: never dropped silently, RG-01)
    if not (codes and since):
        raise SystemExit(f"item {p['id'][3:]} of the list not read: codes {codes}, day {since}")
    items.append({"item": p["id"][3:], "name": name[:160], "since": since.isoformat(), "codes": codes, "partial": partial})
sha = hashlib.sha256(open(SRC, "rb").read().replace(b"\r\n", b"\n")).hexdigest()[:12]
body = ",\n".join("  " + json.dumps(i, ensure_ascii=False) for i in items)
ts = f'''// Generated by scripts/tariff/ru/marking.py from the corpus's Распоряжение Правительства РФ № 792-р (sha256 {sha}…):
// don't edit by hand. The goods under mandatory labelling with identification means, item by item: the day it became
// mandatory, its ТН ВЭД ЕАЭС codes, and whether the item leaves some of its goods out ("кроме", "за исключением").

export type Marked = {{ item: string; name: string; since: string; codes: string[]; partial: boolean }};
export const MARKED: readonly Marked[] = [
{body}
];
'''
open(OUT, "w", encoding="utf-8").write(ts)
print(f"{len(items)} items, {sum(len(i['codes']) for i in items)} codes -> {os.path.relpath(OUT, ROOT)}")
