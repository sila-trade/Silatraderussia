"""The marks every line of ТН ВЭД ЕАЭС carries in Sila's tariff (web/public/data/ru-tariff.json): the bodies whose control
or permit the line's goods come under, and the document of conformity the technical regulations ask, each read from the
list that sets it. The requirements registry (web/src/lib/sila/regulation/requirements.ts) fires on these marks; every
list is an act in the corpus (web/public/law). The documents of conformity are conformity_marks.py's, from the
Commission's lists for each technical regulation.

    python3 -I scripts/tariff/ru/ru_marks.py web/public/data/ru-tariff.json

A list read empty stops it, and the tariff keeps the marks it has: the corpus holds the EAEU's acts as the portal
publishes them, as adopted, and a list the Commission has since restated (Решения КТС № 317, 318, 299, Решение Коллегии
№ 30) is to be read with the acts that amended it, as preferences.py reads the preferences' list, before its marks are
rebuilt from it.

A list's row covers every line under its code. A row the act writes "из …" (part of a code) marks the whole code: the
requirement says which goods it means, and the body decides. The agency numbers are Sila's own (law-ru.ts `codes`)."""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import lists_ru as L

# Sila's numbers for the bodies a line's goods come under (web/src/lib/sila/law-ru.ts, Body.codes)
VET, PHYTO, PHYTO_LOW, SGR, FSB, MINPROMTORG, NATURE, MINZDRAV, RZN, ROSGVARDIA, RKN, CITES = 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12
# a line the veterinary or the high-risk phytosanitary list names only in part ("из 7326": the containers for animal
# products, not every article of iron): the body's control is shown, its certificate isn't asked
VET_PART, PHYTO_PART = 13, 14
AGENCIES = {
    VET: "Россельхознадзор (ветеринарный контроль)", PHYTO: "Россельхознадзор (карантинный фитосанитарный контроль)",
    PHYTO_LOW: "Россельхознадзор (карантинный фитосанитарный контроль, низкий риск)", SGR: "Роспотребнадзор (государственная регистрация)",
    FSB: "ФСБ России", MINPROMTORG: "Минпромторг России", NATURE: "Росприроднадзор (запреты ввоза)", CITES: "Росприроднадзор (СИТЕС)", MINZDRAV: "Минздрав России",
    RZN: "Росздравнадзор", ROSGVARDIA: "Росгвардия", RKN: "Роскомнадзор (радиочастотная служба)",
    VET_PART: "Россельхознадзор (ветеринарный контроль: часть позиции)", PHYTO_PART: "Россельхознадзор (карантинный фитосанитарный контроль: часть позиции)",
}


def prov(act, pid):
    return next(p["text"]["ru"] for p in L.provisions(act) if p["id"] == pid)


def live(rows):
    return [r for r in rows if not r["words"].startswith("Исключ")]


def eec30_sections():
    """Решение Коллегии ЕЭК № 30's sections (the Unified list of goods under bans or restrictions), each by its number."""
    d = L.provisions("eec-30-2015")
    t = "\n".join((p.get("marker", "") + " " + p["text"]["ru"]) for p in d)
    # (its sections start after the table of contents, at the first section's second heading)
    first = [m.start() for m in re.finditer(r"(?m)^\s*1\.1\. Озоноразрушающие", t)]
    t = t[first[1]:] if len(first) > 1 else t
    heads = [(m.start(), m.group(1)) for m in re.finditer(r"(?m)^\s*([12]\.\d{1,2})\.\s+[А-ЯЁ]", t)]
    out = {}
    for i, (a, n) in enumerate(heads):
        b = heads[i + 1][0] if i + 1 < len(heads) else len(t)
        out.setdefault(n, "")
        out[n] += t[a:b] + "\n"
    return out


# Решение № 30's sections that touch imports, and the body each marks (bans and permits alike: the requirement says
# which). The bans (1.1 ozone-depleting substances, 1.2 hazardous waste, 1.4 the Stockholm Convention's persistent
# organic pollutants) name their goods mostly as part of a code ("из 7204": the waste of it, not the line): only a line
# one names whole is marked for the body, never barred whole, and the requirement leaves the goods to it.
BANS = ("1.1", "1.2", "1.4")
EEC30 = {"1.1": NATURE, "1.2": NATURE, "1.4": NATURE, "1.6": ROSGVARDIA, "2.7": CITES, "2.9": MINPROMTORG, "2.10": MINPROMTORG,
         "2.12": MINPROMTORG, "2.13": MINPROMTORG, "2.14": MINZDRAV, "2.16": RKN, "2.17": FSB, "2.19": FSB, "2.22": ROSGVARDIA}
# medical devices (ФЗ № 323-ФЗ ст. 38: registered by Росздравнадзор before they circulate): their headings
MEDICAL_DEVICES = ["9018", "9019", "9020", "9021", "9022", "300510", "300590", "300610", "300620", "300630", "300640", "300650", "300670", "300691", "401511", "401512", "630790980"]
# medicines (ФЗ № 61-ФЗ ст. 13, 47: registered medicines only are imported for circulation)
MEDICINES = ["3002", "3003", "3004"]

if __name__ == "__main__":
    path = sys.argv[1]
    ru = json.load(open(path))
    codes = [l[0] for l in ru["lines"]]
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

    t318 = prov("cu-318-2010", "A1"); i2 = t318.find("II. Подкарантинная продукция")
    stats = {
        "vet (Решение КТС № 317)": mark(L.rows(prov("cu-317-2010", "A1")), VET, "vet", VET_PART),
        "phyto, high risk (Решение КТС № 318, раздел I)": mark(L.rows(t318[:i2]), PHYTO, "phyto", PHYTO_PART),
        "phyto, low risk (Решение КТС № 318, раздел II)": mark(L.rows(t318[i2:]), PHYTO_LOW, "phytoLow"),
        "state registration (Решение КТС № 299, раздел II)": mark(L.rows(prov("cu-299-2010", "A1-19"), "подлежащей государственной регистрации", "Примечание. В соответствии с Перечнем"), SGR, "sgr"),
    }
    secs = eec30_sections()
    for n, body in EEC30.items():
        rows = L.rows(secs.get(n, ""))
        # (the bans name their goods mostly in part, "из 5701": the waste of it, not the rug; only the lines they name
        # whole are marked, so a ban never stands on goods it doesn't mean)
        if n in BANS: rows = [r for r in rows if not r["part"]]
        stats[f"Решение № 30, раздел {n}"] = mark(rows, body, f"eec30-{n}")
    for name, n, heads in [("medical devices", RZN, MEDICAL_DEVICES), ("medicines", MINZDRAV, MEDICINES)]:
        cov = [c for c in codes if any(c.startswith(h) for h in heads)]
        for c in cov: marks[c].add(n)
        stats[name] = len(cov); lists[name] = heads
    # the embargo on food from the countries named (ПП РФ от 07.08.2014 № 778, по 31.12.2026): read by country, not marked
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
    ru["source"]["marks"] = ("Отметки органов по перечням ЕАЭС и России в корпусе Sila: Решения КТС № 317, 318, 299, Решение Коллегии ЕЭК № 30, "
                             "ФЗ № 323-ФЗ и № 61-ФЗ")
    json.dump(ru, open(path, "w"), ensure_ascii=False, separators=(",", ":"))
    for k, v in stats.items(): print(f"{v:6d}  {k}")
    print(sum(1 for l in ru["lines"] if l[5]), "lines with a body's mark")
