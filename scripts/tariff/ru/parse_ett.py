"""Parse the EEC's ТН ВЭД ЕАЭС / ЕТТ ЕАЭС chapter PDFs into rows: code, dash level, name, unit, rate text, notes."""
import sys, re, json, pdfplumber

HEADER_WORDS = {"Ставка","ввозной","таможенной","пошлины","(в","процентах","от","стоимости","либо","в","евро,","долларах","США)","Доп.","ед.","изм.","Код","ТН","ВЭД","Наименование","позиции"}
DASH = "–"

def lines_of(page):
    words = page.extract_words(extra_attrs=["size"], keep_blank_chars=False, use_text_flow=False, x_tolerance=1.5)
    main = [w for w in words if w["size"] >= 10.5]
    sup = [w for w in words if w["size"] < 10.5]
    rows = []
    for w in sorted(main, key=lambda w: (round(w["top"]), w["x0"])):
        for r in rows:
            if abs(r["top"] - w["top"]) <= 2.5:
                r["w"].append(w); break
        else:
            rows.append({"top": w["top"], "w": [w], "sup": []})
    for s in sup:
        best = min(rows, key=lambda r: abs(r["top"] - s["top"]), default=None)
        if best is not None and abs(best["top"] - s["top"]) <= 6:
            best["sup"].append(s)
    rows.sort(key=lambda r: r["top"])
    for r in rows: r["w"].sort(key=lambda w: w["x0"])
    return rows

def parse(path):
    pdf = pdfplumber.open(path)
    out = []          # items: dict(code, level, name, unit, rate, notes)
    started = False
    cur = None
    unitL, rateL = 399.0, 435.0
    for page in pdf.pages:
        # column bounds from this page's header, else the last known
        rows = lines_of(page)
        dop = [w for r in rows for w in r["w"] if w["text"] == "Доп."]
        # (the unit column starts a few points before its header: «1000 л» and a formula's «NaOH» begin at x0 - 5, QA L2-05)
        if dop: unitL = dop[0]["x0"] - 7; rateL = dop[0]["x0"] + 29
        for r in rows:
            texts = [w["text"] for w in r["w"]]
            if texts and all(t in HEADER_WORDS for t in texts):
                started = True; continue
            if not started: continue
            ws = r["w"]
            # an amendment's mark before the code ("+ 0712 39 000 0")
            if len(ws) > 1 and ws[0]["text"] in ("+", "*", "++") and re.fullmatch(r"\d{4}", ws[1]["text"]):
                ws = ws[1:]
            code = []
            while ws and re.fullmatch(r"\d{1,4}", ws[0]["text"]) and ws[0]["x0"] < 180:
                code.append(ws[0]["text"]); ws = ws[1:]
            name = [w["text"] for w in ws if w["x0"] < unitL]
            unit = [w["text"] for w in ws if unitL <= w["x0"] < rateL]
            rate = [w["text"] for w in ws if w["x0"] >= rateL]
            # a unit's power set above the line ("м" and a small "2": square metres) is the unit's, not a note (QA RF-01)
            power = [s for s in r["sup"] if unitL <= s["x0"] < rateL and s["text"] in ("2", "3") and unit and unit[-1].endswith("м")]
            if power: unit[-1] += {"2": "²", "3": "³"}[power[0]["text"]]
            notes = [s["text"] for s in r["sup"] if s not in power]
            if code:
                cur = {"code": "".join(code), "name": " ".join(name), "unit": " ".join(unit), "rate": " ".join(rate), "notes": notes, "page": page.page_number}
                out.append(cur)
            elif name and name[0] == DASH or (name and name[0].startswith(DASH)):
                # a label row (no code) or the continuation of a dashed name: a label when the previous item ended with ':'
                cur = {"code": "", "name": " ".join(name), "unit": " ".join(unit), "rate": " ".join(rate), "notes": notes, "page": page.page_number}
                out.append(cur)
            elif cur is not None:
                if name: cur["name"] += " " + " ".join(name)
                if unit: cur["unit"] = (cur["unit"] + " " + " ".join(unit)).strip()
                if rate: cur["rate"] = (cur["rate"] + " " + " ".join(rate)).strip()
                cur["notes"] += notes
    for it in out:
        m = re.match(r"^((?:–\s*)*)(.*)$", it["name"])
        it["level"] = m.group(1).count("–"); it["name"] = re.sub(r"\s+", " ", m.group(2)).strip()
        # a word hyphenated across a line break joins again ("товарно- сырьевой"); a suspended hyphen keeps its space ("паро- или газо-")
        it["name"] = re.sub(r"(\w)- (?!(?:или|и)\b)(\w)", r"\1-\2", it["name"])
    return out

if __name__ == "__main__":
    res = []
    for p in sys.argv[1:-1]:
        res += parse(p)
    json.dump(res, open(sys.argv[-1], "w"), ensure_ascii=False)
    print(len(res), "items")
