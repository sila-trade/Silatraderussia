"""The marks every line of ТН ВЭД ЕАЭС carries in Sila's tariff (web/public/data/ru-tariff.json): the bodies whose control
or permit the line's goods come under, and the document of conformity the technical regulations ask, each read from the
list that sets it. The requirements registry (web/src/lib/sila/regulation/requirements.ts) fires on these marks; every
list is read from its official text. The EAEU's lists (Решения КТС № 317, 318, 299, Решение Коллегии ЕЭК № 30) are read in
force, as the Commission publishes them on its site (bodies_eec.py); Russia's (ПП № 778) from the corpus, in the wording in
force. The documents of conformity are conformity_marks.py's, from the Commission's lists for each technical regulation.

    python3 -I scripts/tariff/ru/ru_marks.py web/public/data/ru-tariff.json <bodies_eec.py's lists, JSON>

A list read empty stops it, and the tariff keeps the marks it has.

A list's row covers every line under its code. A row the act writes "из …" (part of a code) marks the whole code: the
requirement says which goods it means, as a condition on the goods ("if the goods are …"), and the body decides. The
agency numbers are Sila's own (law-ru.ts `codes`)."""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import lists_ru as L

# Sila's numbers for the bodies a line's goods come under (web/src/lib/sila/law-ru.ts, Body.codes)
# (12, once CITES, marks no line: section 2.7 of Решение № 30 names species, not codes; the requirement asks it of the goods
# of animal or plant origin, requirements.ts)
VET, PHYTO, PHYTO_LOW, SGR, FSB, MINPROMTORG, NATURE, MINZDRAV, RZN, ROSGVARDIA, RKN = 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11
# a line the veterinary, the high-risk phytosanitary or the sanitary list names only in part ("из 7326": the containers
# for animal products, not every article of iron; "из 2915": the potentially dangerous substances among the acids): the
# body's control is shown, its certificate or registration isn't asked
VET_PART, PHYTO_PART, SGR_PART = 13, 14, 15
# the bodies whose state control the goods of sections 2.9 and 2.10 are released on (Решение № 30, приложения 13 и 14:
# the act of state control, not a licence, which those sections ask only for export; Указ Президента РФ от 20.09.2010
# № 1137: Gokhran for the precious stones, the Federal Assay Chamber for the precious metals; QA RG-03)
GOKHRAN, ASSAY = 16, 17
AGENCIES = {
    VET: "Россельхознадзор (ветеринарный контроль)", PHYTO: "Россельхознадзор (карантинный фитосанитарный контроль)",
    PHYTO_LOW: "Россельхознадзор (карантинный фитосанитарный контроль, низкий риск)", SGR: "Роспотребнадзор (государственная регистрация)",
    FSB: "ФСБ России", MINPROMTORG: "Минпромторг России", NATURE: "Росприроднадзор (запреты ввоза)", MINZDRAV: "Минздрав России",
    RZN: "Росздравнадзор", ROSGVARDIA: "Росгвардия", RKN: "Роскомнадзор (радиочастотная служба)",
    VET_PART: "Россельхознадзор (ветеринарный контроль: часть позиции)", PHYTO_PART: "Россельхознадзор (карантинный фитосанитарный контроль: часть позиции)",
    SGR_PART: "Роспотребнадзор (государственная регистрация: часть позиции)",
    GOKHRAN: "Гохран России (государственный контроль драгоценных камней)", ASSAY: "Федеральная пробирная палата (государственный контроль драгоценных металлов)",
}


def prov(act, pid):
    return next(p["text"]["ru"] for p in L.provisions(act) if p["id"] == pid)


def live(rows):
    return [r for r in rows if not r["words"].startswith("Исключ")]


# Решение № 30's sections that touch imports, and the body each marks (bans and permits alike: the requirement says
# which). The bans (1.1 ozone-depleting substances, 1.2 hazardous waste, 1.4 the Stockholm Convention's persistent
# organic pollutants) and the licences on the same goods (2.1 ozone-depleting substances, 2.2 plant protection
# products, 2.3 hazardous waste) name their goods mostly as part of a code ("из 2903 77 600 0": CFC-11, not every
# halogenated derivative; "из 7204": the waste of it) and some by a whole code that holds other goods too (2713 20,
# bitumen, for its waste; 3808 59, every pesticide, for those with a persistent pollutant): every line any row names is
# marked, whole or in part, and the requirement says it as a condition on the goods ("if the goods are …"), never as a
# bar on the code (QA RG-02: bitumen and air conditioners were said to be banned, CFC-11 and R-22 passed unasked). The
# wastes' sections (1.2, 2.3) name a waste by what it holds under the code of that substance or article ("из 29": waste
# holding organic solvents; "из 8539": spent mercury lamps): their lines are those whose own name in the tariff is a
# waste, scrap or residue, so vinyl acetate or a lamp is never asked whether it is waste.
WASTES = ("1.2", "2.3")
WASTE_NAME = re.compile(r"отход|\bлом\b|остатк|шлак|\bзол[аыу]\b|шлам|окалин|дросс|отработ|использованн|осадк|пыль", re.I)
# (section 2.7, the species under CITES, names species, not codes: no line is marked from it)
EEC30 = {"1.1": NATURE, "1.2": NATURE, "1.4": NATURE, "1.6": ROSGVARDIA, "2.1": MINPROMTORG, "2.2": MINPROMTORG, "2.3": MINPROMTORG,
         "2.9": GOKHRAN, "2.10": ASSAY, "2.12": MINPROMTORG, "2.13": MINPROMTORG, "2.14": MINZDRAV, "2.16": RKN,
         "2.17": FSB, "2.19": FSB, "2.22": ROSGVARDIA}
# (a section's tables, as the list prints them: the row before a table's heading carries it at the end of its words.
# Section 2.10's table 2, ores and semi-products of non-ferrous metals holding precious metals, asks a licence for
# export only: on import nothing (приложение 14, п. 5, 6, 8); its tables 1 and 3 the act of state control. Section
# 2.9's table 1, the rough diamonds, the Kimberley Process certificate besides (приложение 13, п. 4, 6).)
IMPORT_TABLES = {"2.10": (1, 3)}


def tables(rows):
    """Each row with the number of the section's table it is in."""
    out, t = [], 1
    for r in rows:
        out.append((t, r))
        m = re.search(r"Таблица (\d+)", r["words"])
        if m: t = int(m.group(1))
    return out


# medical devices (ФЗ № 323-ФЗ ст. 38: registered by Росздравнадзор before they circulate): their headings
MEDICAL_DEVICES = ["9018", "9019", "9020", "9021", "9022", "300510", "300590", "300610", "300620", "300630", "300640", "300650", "300670", "300691", "401511", "401512", "630790980",
                   # in vitro diagnostics: diagnostic reagents on a backing and kits (not the reference materials, 3822 90)
                   "382211", "382212", "382213", "382219"]
# medicines (ФЗ № 61-ФЗ ст. 13, 47: registered medicines only are imported for circulation)
MEDICINES = ["3002", "3003", "3004"]

if __name__ == "__main__":
    path, bodies_json = sys.argv[1], sys.argv[2]
    B = json.load(open(bodies_json, encoding="utf-8"))
    ru = json.load(open(path))
    codes = [l[0] for l in ru["lines"]]
    # (a line's name with its subheading's and group's: "отходы и лом" is often theirs, the line's own "прочие"; never the
    # heading's, whose "прочие остатки" names bitumen and coke with the residues of refining)
    names = {l[0]: " ".join([l[1], ru.get("subheadings", {}).get(l[0][:6], ""), ru.get("groups", {}).get(l[0][:5], "")]) for l in ru["lines"]}
    marks = {c: set() for c in codes}
    lists = {}

    def mark(rows_, n, name, part=None):
        """Marks the lines a list's rows cover with `n`; with `part`, a row naming only part of a code ("из …") marks its
        lines with `part` instead, where no whole row marks them with `n`."""
        rs = live(rows_)
        whole = L.expand([r for r in rs if not (part and r["part"])], codes)
        some = L.expand([r for r in rs if part and r["part"]], codes) - whole if part else set()
        for c in whole: marks[c].add(n)
        for c in some: marks[c].add(part)
        lists[name] = sorted({r["code"] for r in rs})
        return len(whole) + len(some)

    stats = {
        "vet (Решение КТС № 317, в действующей редакции)": mark(B["vet"], VET, "vet", VET_PART),
        "phyto, high risk (Решение КТС № 318, раздел I)": mark(B["phytoHigh"], PHYTO, "phyto", PHYTO_PART),
        "phyto, low risk (Решение КТС № 318, раздел II)": mark(B["phytoLow"], PHYTO_LOW, "phytoLow"),
        "state registration (Решение КТС № 299, раздел II)": mark(B["sgr"], SGR, "sgr", SGR_PART),
    }
    for n, body in EEC30.items():
        rows = B["eec30"].get(n, [])
        if n in WASTES:
            before = {c: set(m) for c, m in marks.items()}
            got = mark(rows, body, f"eec30-{n}")
            for c in codes:
                # (what a name leaves out isn't what it names: "…, за исключением отработанных нефтепродуктов")
                named = re.sub(r"(?:за исключением|кроме)[^;]*", "", names.get(c, ""))
                if body in marks[c] - before[c] and not WASTE_NAME.search(named): marks[c].discard(body)
            stats[f"Решение № 30, раздел {n}"] = sum(1 for c in codes if body in marks[c] - before[c])
            continue
        if n in IMPORT_TABLES: rows = [r for t, r in tables(rows) if t in IMPORT_TABLES[n]]
        stats[f"Решение № 30, раздел {n}"] = mark(rows, body, f"eec30-{n}")
        if n == "2.9": lists["eec30-2.9-table1"] = sorted({r["code"] for t, r in tables(live(rows)) if t == 1})
    for name, n, heads in [("medical devices", RZN, MEDICAL_DEVICES), ("medicines", MINZDRAV, MEDICINES)]:
        cov = [c for c in codes if any(c.startswith(h) for h in heads)]
        for c in cov: marks[c].add(n)
        stats[name] = len(cov); lists[name] = heads
    # the embargo on food from the countries named (ПП РФ от 07.08.2014 № 778; its end, lists.ts EMBARGO_TO): read by country, not marked
    # (a code of the list's first wording that today's tariff no longer has is left out: its goods are under the codes
    # that replaced it, which the list names too)
    lists["embargo"] = sorted({r["code"] for r in live(L.rows(prov("ru-pp-778-2014", "A1"), "Наименование товара"))
                               if r["code"][:2] in ("01", "02", "03", "04", "07", "08", "15", "16", "19", "21", "25") and any(c.startswith(r["code"]) for c in codes)})
    stats["embargo rows (ПП № 778)"] = len(lists["embargo"])
    empty = [k for k, v in stats.items() if not v]
    if empty:
        sys.exit("lists read empty, the tariff's marks kept: " + "; ".join(empty))
    # (the documents of conformity, conformity_marks.py's, kept; a state registration a conformity list asks kept too)
    for l in ru["lines"]:
        l[5] = sorted(marks[l[0]] | ({SGR} if l[0] in set(ru.get("lists", {}).get("conformitySgr", [])) else set())); l[6] = []
    ru["agencies"] = {str(n): [name, name] for n, name in AGENCIES.items()}
    ru["marked"] = {}
    ru["lists"] = {**lists, **{k: v for k, v in ru.get("lists", {}).items() if k.startswith("conformity")}}
    ru["source"]["marks"] = ("Отметки органов: Единый перечень товаров, подлежащих ветеринарному контролю (Решение КТС № 317), Перечень "
                             "подкарантинной продукции (Решение КТС № 318), Единый перечень продукции, подлежащей санитарно-эпидемиологическому "
                             "надзору, раздел II (Решение КТС № 299), Единый перечень товаров, к которым применяются меры нетарифного "
                             "регулирования (Решение Коллегии ЕЭК № 30), — в действующих редакциях, опубликованных ЕЭК (eec.eaeunion.org); "
                             "ПП РФ № 778, ФЗ № 323-ФЗ и № 61-ФЗ (pravo.gov.ru)")
    # (the files the lists were read from, as the Commission's pages link them)
    ru["source"]["bodiesLists"] = "; ".join((f"Решение № 30, раздел {a['section']}: " if "section" in a else "") + a["url"]
                                            for k in ("vet", "phyto", "san", "eec30") for a in B.get("acts", {}).get(k, []))
    json.dump(ru, open(path, "w"), ensure_ascii=False, separators=(",", ":"))
    for k, v in stats.items(): print(f"{v:6d}  {k}")
    print(sum(1 for l in ru["lines"] if l[5]), "lines with a body's mark")
