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
    # in force for Tajikistan from 19.03.2016 (the CIS's register). No list to read: every line at 0. (Moldova's goods
    # Russia levies the ЕТТ's duties on are ПП РФ от 31.07.2014 № 736's list, which Sila doesn't hold yet; the treaty is
    # suspended for Ukraine, 410-ФЗ of 30.12.2015.)
    "TJ": {"file": None, "law": "cis-fta-2011", "agreement": "cis-origin-2009", "from": "2016-03-19", "rest": 0, "certificate": "СТ-1",
           "wording": "Договор о зоне свободной торговли от 18.10.2011, ст. 2, приложение 1, часть I (Российская Федерация — изъятий в отношении Таджикистана нет)", "conditions": []},
    "UZ": {"file": None, "law": "cis-fta-uz-2013", "agreement": "cis-origin-2009", "from": "2014-05-16", "rest": 0, "certificate": "СТ-1",
           "wording": "Протокол от 31.05.2013 о применении Договора между его Сторонами и Республикой Узбекистан, приложение 1, часть I, п. 1", "conditions": []},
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
        lst, bad, parts = {}, [], set()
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
        fta[cc]["conditions"] = [{"codes": c, "text": t} for c, t in a["conditions"]]
        fta[cc]["list"] = {k: compact(v, a.get("years")) for k, v in lst.items()}
        if parts:
            fta[cc]["part"] = sorted(parts)
        print(f"{cc}: {len(lst)} codes, {len(bad)} unread", bad[:4])
    ru["fta"] = fta
    json.dump(ru, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
