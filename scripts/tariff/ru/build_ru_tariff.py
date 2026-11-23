"""Build Sila's tariff data (web/public/data/ru-tariff.json, the TariffData shape) from the parsed ТН ВЭД ЕАЭС / ЕТТ ЕАЭС
chapters and the ЕТТ notes: each 10-digit line with its name, the rate in force for goods entering Russia on the day
given, its specific part, its supplementary unit, and the names of the headings, subheadings and groups above it."""
import json, re, sys, datetime

items, notes, today, out_path = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4]

def clean(n): return re.sub(r"\s+", " ", n).strip().rstrip(":").strip()
GENERIC = re.compile(r"^(прочие|прочий|прочая|прочее|прочих|прочие:)$|^(прочие|прочий|прочая)\b.{0,30}$", re.I)

def base_rate(t):
    t = re.sub(r"\s+", " ", t).strip()
    m = re.fullmatch(r"(\d+(?:,\d+)?)", t)
    if m: return float(m.group(1).replace(",", ".")), ""
    m = re.fullmatch(r"(\d+(?:,\d+)?),? ((?:но не менее|плюс|либо) .+)", t)
    if m: return float(m.group(1).replace(",", ".")), m.group(2)
    return None, t

units = [["кг", "кг"]]
# the formulas whose subscripts the PDF's text drops
FORMULA = {"кг P O": "кг P2O5", "кг K O": "кг K2O", "кг H O": "кг H2O2", "кг N": "кг N", "кг U": "кг U", "кг KOH": "кг KOH", "кг NaOH": "кг NaOH"}
def unit_ix(u):
    u = FORMULA.get(re.sub(r"\s+", " ", u.strip()), re.sub(r"\s+", " ", u.strip()))
    if not u or u == "–": return 0
    for i, x in enumerate(units):
        if x[0] == u: return i
    units.append([u, ""]); return len(units) - 1

headings, subheadings, groups, names, lines, ett, applied = {}, {}, {}, {}, [], {}, {}
stack = []  # (level, name, code)
pending_group = None
heading = None
for it in items:
    code, lvl, nm = it["code"], it["level"], clean(it["name"])
    if len(code) == 4:
        heading = code; headings[code] = [nm, ""]; stack = [(0, nm, code)]; continue
    while stack and stack[-1][0] >= lvl and lvl > 0: stack.pop()
    if not code:
        stack.append((lvl, nm, ""))
        if lvl == 1: pending_group = nm
        continue
    if len(code) == 6: subheadings[code] = nm
    if lvl == 1 and pending_group and len(code) >= 5 and not code[:5] in groups:
        pass
    # a one-dash label without a code names the HS group (5 digits) of the coded lines under it
    for (l, n, c) in stack:
        if l == 1 and not c and len(code) >= 6: groups.setdefault(code[:5], n)
    stack.append((lvl, nm, code))
    if len(code) != 10: continue
    rate, spec = base_rate(it["rate"])
    refs = [re.sub(r"[)\s]", "", x).replace("C", "С") for x in it["notes"]]
    refs = [r for r in refs if re.fullmatch(r"\d+С", r)]
    for r in refs:
        n = notes.get(r)
        if n and n.get("rate"):
            rate, spec = n["rate"][0], n["rate"][1]; applied[code] = r
    if refs: ett[code] = refs
    chain = [n for (l, n, c) in stack[:-1]]
    if GENERIC.match(nm) or len(nm) < 18:
        names[code] = [" – ".join(chain + [nm]), ""]
    lines.append([code, nm, "", rate, unit_ix(it["unit"]), [], [], spec, -1])

src = {
    "tariff": "Единая Товарная номенклатура внешнеэкономической деятельности ЕАЭС и Единый таможенный тариф ЕАЭС (Решение Совета ЕЭК от 14.09.2021 № 80), по главам, как их публикует ЕЭК (eec.eaeunion.org/comission/department/catr/ett, главы в редакциях по 01.11.2026)",
    "notes": "Примечания к Единому таможенному тарифу ЕАЭС (редакция от 01.11.2026): ставки, которые они устанавливают для товаров, ввозимых в Российскую Федерацию, на " + today,
    "asOf": today, "lang": "ru", "digits": "10",
}
out = {"source": src, "agencies": {}, "units": units, "headings": headings, "subheadings": subheadings, "groups": groups,
       "decrees": [], "names": names, "added": {}, "marked": {}, "lines": lines,
       "ett": {k: v for k, v in ett.items()}, "ettApplied": applied,
       "ettNotes": {k: v["text"] for k, v in notes.items()}}
json.dump(out, open(out_path, "w"), ensure_ascii=False, separators=(",", ":"))
print(len(lines), "lines;", len(headings), "headings;", len(subheadings), "subheadings;", len(groups), "groups;", len(names), "full names;", len(applied), "with a note's rate today")
