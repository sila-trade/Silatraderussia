"""Build Sila's tariff data (web/public/data/ru-tariff.json, the TariffData shape) from the parsed ТН ВЭД ЕАЭС / ЕТТ ЕАЭС
chapters and the ЕТТ notes: each 10-digit line with its name, the rate in force for goods entering Russia on the day
given, its specific part, its supplementary unit, and the names of the headings, subheadings and groups above it."""
import json, re, sys, datetime

items, notes, today, out_path = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4]

# (a note in force that states a rate «в размере … % от таможенной стоимости» and has no clause read from it would leave its
# lines at the tariff's own rate unseen: the build stops, QA L2-02)
for k, n in notes.items():
    if n.get("clauses") == [] and "утратило силу" not in n["text"] and re.search(r"в размере [\d,]+\s?(?:\(ноль\) )?% от таможенной стоимости", n["text"]):
        sys.exit(f"note {k} states a rate and no clause was read from it: {n['text']}")

def clean(n): return re.sub(r"\s+", " ", n).strip().rstrip(":").strip()
# a line whose own words don't name its goods (tariff.ts ruLineName reads it the same way): "прочие", a qualifier, one adjective
GENERIC = re.compile(r"^(прочи[еийх]|прочая|прочее|прочего|кроме|частей|части|с|со|из|в|во|для|без|не|на|по|при|массой|весом|стоимостью|мощностью|объемом|шириной|толщиной|длиной|диаметром|высотой|содержащи[еймх]|более|менее|бывши[ей]|новы[ей]|предназначенны[ей]|используемы[ей]|сорта|свежие|охлажденные|замороженные|сушеные)(?=[\s,:;.()]|$)|^([а-яё-]+(ый|ий|ой|ая|яя|ое|ее|ые|ие)(,|\s+или\s|\s+в\s|\s+для\s|$)|\d)", re.I)

def iso(d): return f"{d[6:]}-{d[3:5]}-{d[:2]}" if d else ""

def base_rate(t):
    t = re.sub(r"\s+", " ", t).strip()
    m = re.fullmatch(r"(\d+(?:,\d+)?)", t)
    if m: return float(m.group(1).replace(",", ".")), ""
    m = re.fullmatch(r"(\d+(?:,\d+)?),? ((?:но не менее|плюс|либо) .+)", t)
    if m: return float(m.group(1).replace(",", ".")), m.group(2)
    return None, t

# [the key Sila's quantity rules read (filing.ts tariffQty), the ЕТТ's own name]: "–" (no supplementary unit) is the net
# weight in kilograms, which every line declares
EN = {"кг": "kg", "шт": "unit", "л": "litre", "1000 шт": "1,000 pieces", "1000 л": "1,000 litres", "пар": "pairs", "м": "metre", "м2": "m²", "м²": "m²", "м3": "m³", "м³": "m³", "1000 кВт·ч": "1,000 kWh", "кар": "carat"}
units = [["kg", "кг"]]
# the formulas whose subscripts the PDF's text drops (and «л 100% спирта», which the tariff keys «л 100%»: units.ts OKEI, REC20; playing cards' «шт» with «(колод)» under it)
FORMULA = {"кг P O": "кг P2O5", "кг K O": "кг K2O", "кг H O": "кг H2O2", "кг N": "кг N", "кг U": "кг U", "кг KOH": "кг KOH", "кг NaOH": "кг NaOH", "л 100% спирта": "л 100%", "шт (колод)": "шт"}
# the supplementary units the ЕТТ prints, as the Commission lists them («Единицы измерения, применяемые в ТН ВЭД», in the
# file of the abbreviations the page of the ЕТТ links, eec.eaeunion.org/comission/department/catr/ett), as the chapters'
# «Доп. ед. изм.» column writes them (a superscript dropped, «л 100%» for «л 100% спирта»): a unit this build
# doesn't know stops it, so a unit cut or merged by the column's bounds isn't taken for another (QA L2-05)
UNITS = {"кг", "шт", "1000 шт", "100 шт", "л", "л 100%", "1000 л", "м", "1000 м", "м²", "м³", "1000 м³", "1000 кВт·ч", "пар", "кар", "г", "г Д/И", "Ки", "шт, м",
         "кг P2O5", "кг K2O", "кг H2O2", "кг N", "кг U", "кг KOH", "кг NaOH", "кг 90% с/в"}
def unit_ix(u):
    u = FORMULA.get(re.sub(r"\s+", " ", u.strip()), re.sub(r"\s+", " ", u.strip()))
    if u and u != "–" and u not in UNITS: sys.exit(f"a unit of the ЕТТ the build doesn't know: {u!r}")
    if not u or u == "–": return 0
    for i, x in enumerate(units):
        if x[1] == u: return i
    units.append([EN.get(u, u), u]); return len(units) - 1

def generic_line(nm):
    """Whether a line's words name no goods of their own: "прочие", "массой более 3 кг". "Прочий чай черный
    (ферментированный)" names its goods after its "прочий": its subheading is that, never the heading's "Чай со
    вкусо-ароматическими добавками или без них" (audit Obs-15a, the owner's answer 14)."""
    # (only words after it: "прочие [0503]" and "прочие II. СПИРТЫ…", a section's title run on, name none)
    rest = re.match(r"^(прочи[еийх]|прочая|прочее)\s+([а-яё].*)$", nm)
    return bool(GENERIC.match(rest.group(2) if rest else nm))


headings, subheadings, groups, names, lines, ett, applied, base = {}, {}, {}, {}, [], {}, {}, {}
stack = []  # (level, name, code)
pending_group = None
heading = None
for it in items:
    code, lvl, nm = it["code"], it["level"], clean(it["name"])
    if len(code) == 4:
        heading = code; headings[code] = [nm, ""]; stack = [(0, nm, code)]; continue
    # (a heading the chapter prints in one row with its code, "0409 00 000 0 Мед натуральный", "0702 00 000 Томаты свежие или
    # охлажденные:", has no 4-digit row: that row names it, and what is above it is another heading's, QA A5-08)
    if lvl == 0 and len(code) > 4 and code[:4] not in headings:
        headings[code[:4]] = [nm, ""]; stack = []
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
    # (a duty per square metre, "евро за 1 м²": its "2" is set above the line, read with the superscripts)
    if re.search(r"за 1 м$", spec) and any(x.strip() == "2" for x in it["notes"]):
        spec += "²"
    refs = [re.sub(r"[)\s]", "", x).replace("C", "С") for x in it["notes"]]
    refs = [r for r in refs if re.fullmatch(r"\d+С", r)]
    # (the line's own rate, as the tariff prints it, kept where a note may set another on some days: QA RF-02)
    if refs: base[code] = [rate, spec]
    for r in refs:
        n = notes.get(r)
        if n and n.get("rate"):
            rate, spec = n["rate"][0], n["rate"][1]; applied[code] = r
    if refs: ett[code] = refs
    chain = [n for (l, n, c) in stack[:-1]]
    if GENERIC.match(nm) or len(nm) < 18:
        names[code] = [" – ".join(chain + [nm]), ""]
    lines.append([code, nm, "", rate, unit_ix(it["unit"]), [], [], spec, -1])
    # a subheading the tariff prints only as its one line ("0910 30 000 0 – турмерик"): named by that line, or the level
    # above where the line's words only qualify
    if code[6:] == "0000" and code[:6] not in subheadings:
        subheadings[code[:6]] = nm if not generic_line(nm) else (chain[-1] if chain else nm)

# (a line whose heading has no name leaves the file's goods unnamed in English: the build stops, QA A5-08)
nameless = sorted({l[0][:4] for l in lines} - {c for c, h in headings.items() if h[0]})
if nameless: sys.exit(f"lines under headings with no name: {nameless[:20]}")

src = {
    "tariff": "Единая Товарная номенклатура внешнеэкономической деятельности ЕАЭС и Единый таможенный тариф ЕАЭС (Решение Совета ЕЭК от 14.09.2021 № 80), по главам, как их публикует ЕЭК (eec.eaeunion.org/comission/department/catr/ett, главы в редакциях по 01.11.2026)",
    "notes": "Примечания к Единому таможенному тарифу ЕАЭС (редакция от 01.11.2026): ставки, которые они устанавливают для товаров, ввозимых в Российскую Федерацию, на " + today,
    "asOf": today, "lang": "ru", "digits": "10",
}
out = {"source": src, "agencies": {}, "units": units, "headings": headings, "subheadings": subheadings, "groups": groups,
       "decrees": [], "names": names, "added": {}, "marked": {}, "lines": lines,
       "ett": {k: v for k, v in ett.items()}, "ettApplied": applied,
       "ettNotes": {k: v["text"] for k, v in notes.items()},
       # (the rate each line prints, and each note's rates with the days they apply, ISO: tariff.ts ettRateOn picks the one in
       # force on the declaration's day, so a rate that ends on 31 December isn't applied in January; a note whose clauses
       # can't be read for sure has none, and its line keeps its own rate; QA RF-02. A clause that starts with a decision's
       # entry into force names the decision as a fifth item and has that day as its "from": "" while the portal's card of
       # it has none, and tariff.ts ettOn applies it only from a day, L2-04)
       "ettBase": base,
       "ettRates": {k: [[c[0], c[1], iso(c[2]), iso(c[3])] + ([c[5]] if c[5] else []) for c in v["clauses"]] for k, v in notes.items() if v.get("clauses")}}
json.dump(out, open(out_path, "w"), ensure_ascii=False, separators=(",", ":"))
print(len(lines), "lines;", len(headings), "headings;", len(subheadings), "subheadings;", len(groups), "groups;", len(names), "full names;", len(applied), "with a note's rate today")
