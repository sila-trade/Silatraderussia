"""The marks every line of ТН ВЭД ЕАЭС carries in Sila's tariff (web/public/data/ru-tariff.json): the bodies whose control
or permit the line's goods come under, and the document of conformity the technical regulations ask, each read from the
list that sets it. The requirements registry (web/src/lib/sila/regulation/requirements.ts) fires on these marks; every
list is an act in the corpus (web/public/law), but the conformity list, which is Rosstandart's (conformity_rst.py).

    python3 -I scripts/tariff/ru/ru_marks.py web/public/data/ru-tariff.json <rosstandart list text>

(scripts/tariff/ru/build.sh runs it after build_ru_tariff.py, with the list's text saved from alta.ru/tamdoc/13bn0060.)

A list's row covers every line under its code. A row the act writes "из …" (part of a code) marks the whole code: the
requirement says which goods it means, and the body decides. The agency numbers are Sila's own (law-ru.ts `codes`)."""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import lists_ru as L
from conformity_rst import groups as rst_groups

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
    path, rst_text = sys.argv[1], sys.argv[2]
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
    # the conformity documents the technical regulations ask (Rosstandart's list): a line under any group naming a
    # regulation takes it; a certificate where any group of the line asks one, a declaration otherwise
    conf = {}
    for g in rst_groups(open(rst_text).read()):
        if not g["regs"] and g["doc"] != "sgr": continue
        for c0 in g["codes"]:
            hit = [c for c in codes if c.startswith(c0)] or [c for c in codes if c.startswith(c0[:6])]
            for c in hit:
                if g["doc"] == "sgr": marks[c].add(SGR); continue
                k = conf.setdefault(c, {"doc": set(), "regs": set()})
                k["doc"].add(g["doc"]); k["regs"].update(g["regs"])
    decrees, at = [], {}
    for c, k in conf.items():
        s = ("сертификат" if "certificate" in k["doc"] else "декларация") + " · " + ", ".join(f"ТР ТС {r}" if int(r[:3]) < 36 else f"ТР ЕАЭС {r}" for r in sorted(k["regs"]))
        if s not in at: at[s] = len(decrees); decrees.append(s)
        conf[c] = at[s]
    stats["conformity (Rosstandart)"] = len(conf)
    # the embargo on food from the countries named (ПП РФ от 07.08.2014 № 778, по 31.12.2026): read by country, not marked
    # (a code of the list's first wording that today's tariff no longer has is left out: its goods are under the codes
    # that replaced it, which the list names too)
    lists["embargo"] = sorted({r["code"] for r in live(L.rows(prov("ru-pp-778-2014", "A1"), "Наименование товара"))
                               if r["code"][:2] in ("01", "02", "03", "04", "07", "08", "15", "16", "19", "21", "25") and any(c.startswith(r["code"]) for c in codes)})
    stats["embargo rows (ПП № 778)"] = len(lists["embargo"])
    for l in ru["lines"]:
        l[5] = sorted(marks[l[0]]); l[6] = []; l[8] = conf.get(l[0], -1)
    ru["agencies"] = {str(n): [name, name] for n, name in AGENCIES.items()}
    ru["decrees"] = decrees
    ru["marked"] = {}
    ru["lists"] = lists
    ru["source"].pop("marks", None)
    ru["source"]["marks"] = ("Отметки органов по перечням ЕАЭС и России в корпусе Sila: Решения КТС № 317, 318, 299, Решение Коллегии ЕЭК № 30, "
                             "ФЗ № 323-ФЗ и № 61-ФЗ; документы об оценке соответствия — по перечню Росстандарта от 01.12.2013 (alta.ru/tamdoc/13bn0060)")
    json.dump(ru, open(path, "w"), ensure_ascii=False, separators=(",", ":"))
    for k, v in stats.items(): print(f"{v:6d}  {k}")
    print(sum(1 for l in ru["lines"] if l[5]), "lines with a body's mark;", len(decrees), "conformity kinds")
