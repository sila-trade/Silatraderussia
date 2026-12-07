"""The free trade agreements' rates of import duty on goods from the Union's partners, as the Commission applies them:
each agreement's Board decision on the rates and the list it approves, as amended, from the Commission's page of
preferential rates (eec.eaeunion.org, Департамент таможенно-тарифного и нетарифного регулирования, «Преференциальные
ставки ввозных таможенных пошлин»), marked on Sila's tariff (web/public/data/ru-tariff.json, key "fta").

    python3 -I scripts/tariff/ru/fta.py web/public/data/ru-tariff.json <dir of the lists' PDFs, named as LISTS names them>

Each decision sets the rate for every good of the partner's origin under the agreement (`rest`: 0, or the ЕТТ's where
the agreement prefers only the goods it lists) and approves a list of the goods with another rate: "ставка ЕТТ" (no
preference), a rate as the ЕТТ writes one (ad valorem, a number; specific, or both, [percent or null, "но не менее …"]), a discount on the ЕТТ's
("скидка N % от ставки ЕТТ ЕАЭС"), or, under the agreement with the UAE, a rate for each year to its last. A code on a
list covers the lines under it. Where the ЕТТ's rate comes to less duty than the list's, the ЕТТ's applies (each
decision's point 2). A good that comes in under the agreement only on a condition its decision sets (Vietnam's sports
footwear, Serbia's named cheeses, the UAE's refined bars) keeps the list's rate and the condition's words.

The page lists each agreement's list in its current wording, by the day it was consolidated: to bring one up to date,
download it from the page and run this again (the regulation watcher reads the page, server/src/regulation/sources.ts)."""
import json, re, sys
import pdfplumber

LISTS = {
    "VN": {"file": "vn-list.pdf", "law": "eec-board-36-2016", "agreement": "eaeu-vn-fta-2015", "from": "2016-10-05", "rest": 0, "certificate": "EAV",
           "wording": "в редакции Решения Коллегии ЕЭК от 23.09.2025 № 81 (на 22.01.2026)",
           "conditions": [(["640391", "640399"], "Спортивная обувь с верхом не менее чем из 50 % натуральной кожи: 0 % при отметке «Sporting footwear» в графе 8 сертификата и описании обуви на дополнительном листе (п. 3, 4 Решения)")]},
    "IR": {"file": "ir-list.pdf", "law": "eec-board-1-2025", "agreement": "eaeu-ir-fta-2023", "from": "2025-05-15", "rest": 0, "certificate": "СТ-3",
           "wording": "на 01.07.2026", "none": "200 EUR", "conditions": []},
    "RS": {"file": "rs-list.pdf", "law": "eec-board-122-2020", "agreement": "eaeu-rs-fta-2019", "from": "2021-07-10", "rest": 0, "certificate": "СТ-2",
           "wording": "на 22.01.2026",
           "conditions": [(["0406906900", "0406907400", "0406908600", "0406908900", "0406909200", "0406909300", "0406909901", "0406909909"], "Гларский сыр с травами, сыр Буттерказе, сыр из овечьего или козьего молока: освобождение от пошлины при отметке с названием сыра в графе 8 сертификата (п. 2 Решения)")]},
    "MN": {"file": "mn-list.pdf", "law": "eec-board-74-2026", "agreement": "eaeu-mn-ita-2025", "from": "2026-07-22", "rest": "ETT", "certificate": "EAM",
           "wording": "на 22.07.2026", "conditions": []},
    "AE": {"file": "ae-list.pdf", "law": "eec-board-113-2026", "agreement": "eaeu-ae-epa-2025", "from": "2026-10-06", "rest": 0, "certificate": "EAE",
           "wording": "утвержден Решением от 25.08.2026 № 113", "years": list(range(2026, 2034)),
           "conditions": [(["7106910001", "7106910009", "7108120001", "7108120009", "7110110001", "7110110009"], "Рафинированные слитки серебра, золота и платины: 0 % при документе уполномоченного органа государства — члена ЕАЭС о последующей переработке (п. 3 Решения)")]},
    # the CIS free trade area (Договор от 18.10.2011, ст. 2): no duty on goods of the other parties' origin but as its
    # Annex 1 sets, and Russia sets none on goods of Tajikistan or, under its protocol (from 16.05.2014), of Uzbekistan;
    # in force for Tajikistan from 19.03.2016, for Moldova from 09.12.2012 (the CIS's register). No list to read: every
    # line at 0, but Moldova's goods of the headings ПП РФ от 31.07.2014 № 736 lists, on which Russia levies the ЕТТ's
    # rates (its 0 % footnotes lapsed on 31.03.2021, ПП № 2237 of 23.12.2020; the list's headings unchanged by its
    # amendments, the last ПП № 758 of 26.04.2022). The treaty is suspended for Ukraine (410-ФЗ of 30.12.2015).
    "TJ": {"file": None, "law": "cis-fta-2011", "agreement": "cis-origin-2009", "from": "2016-03-19", "rest": 0, "certificate": "СТ-1",
           "wording": "Договор о зоне свободной торговли от 18.10.2011, ст. 2, приложение 1, часть I (Российская Федерация — изъятий в отношении Таджикистана нет)", "conditions": []},
    "MD": {"file": None, "law": "cis-fta-2011", "agreement": "cis-origin-2009", "from": "2012-12-09", "rest": 0, "certificate": "СТ-1",
           "wording": "Договор о зоне свободной торговли от 18.10.2011, ст. 2; ставки ЕТТ ЕАЭС на товары по перечню постановления Правительства РФ от 31.07.2014 № 736 (в ред. постановления от 26.04.2022 № 758)", "conditions": [],
           "ett": ["0201", "0203", "0207", "07", "0808", "0809", "1001", "1003", "1004", "1005", "1102", "1104", "120600", "1701", "2005",
                   "220300", "2204", "2208", "9403"]},
    # (Uzbekistan's goods are proved under the CIS rules of 1993, which it and Turkmenistan alone still apply: the EEC's
    # and the FCS's pages on the CIS rules of origin)
    "UZ": {"file": None, "law": "cis-fta-uz-2013", "agreement": "cis-origin-1993", "from": "2014-05-16", "rest": 0, "certificate": "СТ-1",
           "wording": "Протокол от 31.05.2013 о применении Договора между его Сторонами и Республикой Узбекистан, приложение 1, часть I, п. 1", "conditions": []},
    # Russia's bilateral free trade agreements with the CIS states outside the 2011 treaty (in force from the WTO's
    # register of regional trade agreements' dates): no duty on goods of the partner's origin (art. 1) but on the
    # exemptions their protocols list, on which the ЕТТ's rates stand. Azerbaijan's (Протокол от 26.11.1992 в ред. от
    # 29.11.2000, приложение 1) and Georgia's (Протокол от 11.05.1994 в ред. от 10.07.2001, приложение 1) are the same four:
    # white sugar, ethyl alcohol (2207; 2208 90 910, 2208 90 990) and cigarettes. Turkmenistan's agreement leaves its
    # exemptions to annual documents (art. 1 p. 1) Sila doesn't hold: customs applies them (origin-fta-cis93).
    "AZ": {"file": None, "law": "ru-az-fta-1992", "agreement": "cis-origin-2009", "from": "1993-02-17", "rest": 0, "certificate": "СТ-1",
           "wording": "Соглашение между Правительством РФ и Правительством Азербайджанской Республики о свободной торговле от 30.09.1992, ст. 1; Протокол об изъятиях от 26.11.1992 (в ред. Протокола от 29.11.2000), приложение 1", "conditions": [],
           "ett": ["1701991", "2207", "22089091", "22089099", "2402"]},
    "GE": {"file": None, "law": "ru-ge-fta-1994", "agreement": "ru-mid-note-ge-2010", "from": "1994-05-10", "rest": 0, "certificate": "СТ-1",
           "wording": "Соглашение между Правительством РФ и Правительством Республики Грузия о свободной торговле от 03.02.1994, ст. 1; Протокол об изъятиях от 11.05.1994 (в ред. Протокола от 10.07.2001), приложение 1", "conditions": [],
           "ett": ["1701991", "2207", "22089091", "22089099", "2402"]},
    # Russia's agreements on the trade regime with Abkhazia (28.05.2012) and South Ossetia (02.03.2012): no duty on goods
    # of the partner's origin (art. 1) but the four of Annex 1 at the ЕТТ's rates, from the day art. 1 reaches back to
    # (art. 17; art. 16); origin under the CIS rules of 2009 (publication.pravo.gov.ru 0001201401170004, 0001201401170003)
    "AB": {"file": None, "law": "ru-ab-trade-2012", "agreement": "cis-origin-2009", "from": "2008-12-23", "rest": 0, "certificate": "СТ-1",
           "wording": "Соглашение между Правительством РФ и Правительством Республики Абхазия о режиме торговли товарами от 28.05.2012, ст. 1, приложение № 1", "conditions": [],
           "ett": ["1701991", "2207", "22089091", "22089099", "2402"]},
    "OS": {"file": None, "law": "ru-os-trade-2012", "agreement": "cis-origin-2009", "from": "2009-01-20", "rest": 0, "certificate": "СТ-1",
           "wording": "Соглашение между Правительством РФ и Правительством Республики Южная Осетия о режиме торговли товарами от 02.03.2012, ст. 1, приложение № 1", "conditions": [],
           "ett": ["1701991", "2207", "22089091", "22089099", "2402"]},
    "TM": {"file": None, "law": "ru-tm-fta-1992", "agreement": "cis-origin-1993", "from": "1993-04-06", "rest": 0, "certificate": "СТ-1",
           "wording": "Соглашение между Правительством РФ и Правительством Туркменистана о свободной торговле от 11.11.1992, ст. 1 (изъятия — ежегодными документами к Соглашению)", "conditions": []},
}

CODE = re.compile(r"^\d{4}$|^\d{2}$|^\d{3}$|^\d$")


def rate_of(text):
    """A list's rate as the tariff writes its own: "ETT", [percent or None, the specific part], or {"discount": percent}."""
    t = re.sub(r"\s+", " ", re.sub(r"\*+|\b\d{1,2}\)", " ", text)).strip()
    if not t:
        return None
    if re.match(r"(?i)^ставка ЕТТ", t):
        return "ETT"
    m = re.match(r"(?i)^скидка (\d+(?:,\d+)?) ?% от ставки ЕТТ", t)
    if m:
        return {"discount": float(m.group(1).replace(",", "."))}
    t = re.sub(r"за 1 м2\b", "за 1 м²", re.sub(r"(\d)\s*евр о\b", r"\1 евро", t))
    m = re.match(r"^(\d+(?:,\d+)?)(?:,? (но не менее .+|плюс .+))?$", t)
    if m:
        return [float(m.group(1).replace(",", ".")), m.group(2) or ""]
    # (a unit set a little above its line, "м2", "см3", is read before the "за 1" it follows)
    t = re.sub(r"^(\d+(?:,\d+)? (?:евро|долларов США)) (м2|м3|см3|кг|л|шт\.?|пар[аы]?) за 1\b", r"\1 за 1 \2", t)
    # (a square metre as the ЕТТ writes it, and a word the list's PDF splits: "0,181евр о")
    t = re.sub(r"за 1 м2\b", "за 1 м²", re.sub(r"(\d)\s*евр о\b", r"\1 евро", t))
    if re.match(r"^\d+(?:,\d+)? (евро|долларов США) за ", t):
        return [None, t]
    return {"text": t}


def rows(path, years=None):
    """The list's rows: (code, rate text per column)."""
    out, cols, left, name_x, prev_cols = [], [], None, 175, []
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            ws = page.extract_words(keep_blank_chars=False, use_text_flow=False)
            head = next((w for w in ws if w["text"] == "Ставка"), None)
            named = next((w for w in ws if w["text"].startswith("Наименование")), None)
            if named is not None:
                name_x = named["x0"] - 20
            if head is None and left is None:
                continue
            if head is None:
                pass
            elif years:
                # (a year's column is headed "на <year>": the decision's own date above the table names a year too)
                on = [w for w in ws if w["text"] == "на" and w["top"] < 460]
                # (a column starts where its "на" does: a rate's words run left of the year under it)
                cols = sorted({int(w["text"]): o["x0"] - 8 for w in ws if re.fullmatch(r"20\d\d", w["text"]) and w["top"] < 460
                               for o in on if abs(o["top"] - w["top"]) < 2 and 0 < w["x0"] - o["x1"] < 8}.items())
                cols = cols or prev_cols
                left = min(x for _, x in cols)
            else:
                cols, left = [], head["x0"] - 16
            prev_cols = cols
            # (the table's rows start under its header, wherever the page sets it: the first page's lower, under the title)
            heads = [w["top"] for w in ws if w["text"] in ("Код", "ВЭД", "Наименование", "позиции", "США)*", "США)", "годы", "щие") and w["top"] < 460]
            start = max(heads) + 4 if heads else 0
            lines = {}
            for w in ws:
                if w["top"] < start:
                    continue
                lines.setdefault(round(w["top"] / 3), []).append(w)
            cur = None
            for k in sorted(lines):
                ln = sorted(lines[k], key=lambda w: w["x0"])
                # (the list's notes under the table, "* …", end its rows: a year in them is no code)
                if ln and ln[0]["x0"] < 130 and (ln[0]["text"].startswith("*") or ln[0]["text"].startswith("Примечани")):
                    cur = None
                    break
                # (a code the list names only in part is written "из …": the goods its name names, under it)
                part = bool(ln) and ln[0]["text"] == "из" and ln[0]["x0"] < 130
                lead = []
                for w in ln[1 if part else 0:]:
                    if w["x0"] < name_x and CODE.match(w["text"]):
                        lead.append(w["text"])
                    else:
                        break
                code = "".join(lead)
                if lead and len(code) in (4, 6, 8, 9, 10) and ln[0]["x0"] < 130:
                    cur = {"code": code, "cols": {}, "part": part}
                    out.append(cur)
                if cur is None:
                    continue
                for w in ln[(len(lead) + (1 if part else 0)) if lead and cur["code"] == code else 0:]:
                    if w["x0"] < left - 2:
                        continue
                    # (a word is in the column it starts in: the last one starting at or left of it)
                    col = max(((y, x) for y, x in cols if x <= w["x0"]), key=lambda c: c[1], default=cols[0] if cols else (0, 0))[0] if cols else 0
                    cur["cols"].setdefault(col, []).append(w["text"])
    return out


# The tariff quotas an agreement opens, by the Board's decision on each year's volumes ("Объемы тарифных квот на <год>",
# the Commission's page of tariff quotas, catr/ttr/quotas.php), as files named here by the year: within its quota a good
# the list keeps at the ЕТТ's rate pays 0 % against the licence the authorised body of the member state issues (the
# lists' note); Russia's volume, its unit, and the decision that sets it.
QUOTAS = {"VN": "quota-rice-{y}.pdf", "RS": "quota-Serbia-{y}.pdf", "IR": "quota-Iran-{y}.pdf"}
QUOTA_YEARS = [2026, 2027]


def ocr_pages(path):
    """A scanned decision's pages as words with their places, read by OCR (tesseract, Russian, at 300 dpi), each page
    turned upright first (its orientation as tesseract detects it): [(the page's text, [{text, x0, top}])]."""
    import glob, subprocess, tempfile
    from PIL import Image
    out = []
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(["pdftoppm", "-r", "300", "-gray", "-png", path, f"{d}/p"], check=True)
        for png in sorted(glob.glob(f"{d}/p-*.png")):
            osd = subprocess.run(["tesseract", png, "-", "--psm", "0"], capture_output=True, text=True).stdout
            m = re.search(r"Rotate:\s*(\d+)", osd)
            if m and m.group(1) != "0":
                Image.open(png).rotate(-int(m.group(1)), expand=True).save(png)
            tsv = subprocess.run(["tesseract", png, "-", "-l", "rus", "--psm", "6", "tsv"], capture_output=True, text=True).stdout
            words = []
            for row in tsv.splitlines()[1:]:
                f = row.split("\t")
                if len(f) == 12 and f[0] == "5" and f[11].strip():
                    words.append({"text": f[11].strip(), "x0": float(f[6]) * 72 / 300, "top": float(f[7]) * 72 / 300})
            out.append((" ".join(w["text"] for w in words), words))
    return out


def quota_items(path):
    """A quota decision's rows: (the codes, Russia's volume, its unit) and the decision as its header names it. A
    decision published as a scan is read by OCR (ocr_pages)."""
    items, decision = [], ""
    with pdfplumber.open(path) as pdf:
        pages = [((pg.extract_text() or ""), pg.extract_words()) for pg in pdf.pages]
    if not any(len(text.strip()) > 100 for text, _ in pages):
        pages = ocr_pages(path)
    if True:
        head = pages[0][0]
        m = re.search(r"от\s+(\d{1,2})\s+(\S+)\s+(\d{4})\s*г\.\s*№\s*(\d+)", head)
        decision = f"Решение Коллегии ЕЭК от {m.group(1)} {m.group(2)} {m.group(3)} г. № {m.group(4)}" if m else ""
        unit_head = "тонн" if re.search(r"\(тонн\)", head) else ""
        last = {}
        for _, ws in pages:
            # (the columns by their headings: Russia's, the states' and the unit's; OCR may lose "Российская" over
            # "Федерация")
            ru = [w for w in ws if w["text"].startswith("Российск")] or [w for w in ws if w["text"].startswith("Федерац")]
            if not ru:
                continue
            rx = min(w["x0"] for w in ru) - 8
            top = max(w["top"] for w in ru)
            # (a page that runs the table on without its headings keeps the page before's columns)
            code_head = [w for w in ws if w["text"] == "Код" and w["top"] < top + 4]
            cx = code_head[0]["x0"] - 12 if code_head else last.get("cx", 0)
            units = [w for w in ws if w["text"].startswith("Единиц")]
            ux = units[0]["x0"] - 8 if units else last.get("ux")
            last.update(cx=cx, ux=ux)
            states = [w for w in ws if w["text"] in ("Республика", "Кыргызская", "Армения") and abs(w["top"] - top) < 30]
            sx = min(w["x0"] for w in states) - 8 if states else rx
            lines = {}
            for w in ws:
                if w["top"] > top + 4:
                    lines.setdefault(round(w["top"] / 3), []).append(w)
            # (a row starts where its name does, in capitals; its codes, its unit and Russia's volume are the row's
            # lines'; a row printed without a volume shares the one before's, a merged cell)
            rows = []
            for k in sorted(lines):
                ln = sorted(lines[k], key=lambda w: w["x0"])
                name = [w for w in ln if w["x0"] < cx]
                if name and re.match(r"[А-ЯЁA-Z]", name[0]["text"]) or not rows:
                    rows.append({"codes": [], "volume": None, "unit": []})
                row = rows[-1]
                right = [w["text"] for w in ln if w["x0"] >= rx and not re.fullmatch(r"[|\[\]]", w["text"])]
                if right and all(re.fullmatch(r"[\d,]+", x) for x in right) and row["volume"] is None:
                    row["volume"] = float("".join(right).replace(",", "."))
                if ux is not None:
                    row["unit"] += [w["text"] for w in ln if ux <= w["x0"] < sx]
                txt = " ".join(w["text"] for w in ln if w["x0"] < (ux if ux is not None else rx))
                row["codes"] += ["".join(m.groups()) for m in re.finditer(r"\b(\d{4}) ?(\d{2}) ?(\d{3}) ?(\d)(?!\d)", txt)]
            for row in rows:
                if not row["codes"]:
                    continue
                if row["volume"] is None and items:
                    items[-1]["codes"] = sorted(set(items[-1]["codes"] + row["codes"]))
                    continue
                if row["volume"] is None:
                    continue
                unit = re.sub(r"\s+", " ", " ".join(x for x in row["unit"] if not re.fullmatch(r"[_\-—–=]+", x))).strip() or unit_head
                items.append({"codes": sorted(set(row["codes"])), "volume": row["volume"], "unit": unit})
    return items, decision


def compact(v, years=None):
    """A rate as the tariff file keeps it: an ad valorem rate alone as its number; under the agreement with the UAE, one
    rate where every year has it, else {"y": [the rate for each year]}."""
    if years:
        each = [compact(x) for x in v]
        return each[0] if all(x == each[0] for x in each) else {"y": each}
    return v[0] if isinstance(v, list) and v[0] is not None and not v[1] else v


if __name__ == "__main__":
    path, src = sys.argv[1], sys.argv[2]
    ru = json.load(open(path, encoding="utf-8"))
    fta, unread = {}, {}
    for cc, a in LISTS.items():
        got = rows(f"{src}/{a['file']}", a.get("years")) if a.get("file") else []
        lst, bad, parts = {c: "ETT" for c in a.get("ett", [])}, [], set()
        for r in got:
            if a.get("years"):
                vals = [rate_of(" ".join(r["cols"].get(y, []))) for y in a["years"]]
                if any(v is None or (isinstance(v, dict) and "text" in v) for v in vals):
                    bad.append((r["code"], r["cols"]))
                lst[r["code"]] = vals
            else:
                v = rate_of(" ".join(r["cols"].get(0, [])))
                if v is None or (isinstance(v, dict) and "text" in v):
                    bad.append((r["code"], " ".join(r["cols"].get(0, []))))
                # (a code repeated where a row runs on past a page keeps the rate read with it)
                if v is not None or r["code"] not in lst:
                    lst[r["code"]] = v
            if r.get("part"):
                parts.add(r["code"])
        unreadable = lambda v: v is None or (isinstance(v, dict) and "text" in v)
        bad = [b for b in bad if any(map(unreadable, lst[b[0]])) if a.get("years")] if a.get("years") else \
            [b for b in bad if unreadable(lst.get(b[0]))]
        unread[cc] = bad
        fta[cc] = {k: a[k] for k in ("law", "agreement", "from", "rest", "certificate", "wording") if k in a}
        if a.get("years"):
            fta[cc]["years"] = a["years"]
        if a.get("none"):
            fta[cc]["none"] = a["none"]
        # (a condition the decision sets for 0 %: the goods keep the list's rate until it is met, customs deciding)
        fta[cc]["conditions"] = [{"codes": c, "text": t, "rate": 0} for c, t in a["conditions"]]
        if cc in QUOTAS:
            quotas = {}
            for y in QUOTA_YEARS:
                items, decision = quota_items(f"{src}/{QUOTAS[cc].format(y=y)}")
                for it in items:
                    q = quotas.setdefault(tuple(it["codes"]), {"codes": it["codes"], "unit": it["unit"], "volume": {}, "decision": {}})
                    q["volume"][str(y)] = it["volume"]
                    q["decision"][str(y)] = decision
            fta[cc]["quotas"] = list(quotas.values())
            print(f"{cc}: {len(quotas)} quotas", [(q["codes"][0], q["unit"], q["volume"]) for q in quotas.values()][:3])
        fta[cc]["list"] = {k: compact(v, a.get("years")) for k, v in lst.items()}
        if parts:
            fta[cc]["part"] = sorted(parts)
        print(f"{cc}: {len(lst)} codes, {len(bad)} unread", bad[:4])
    ru["fta"] = fta
    json.dump(ru, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
