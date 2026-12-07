"""The ЕТТ notes (Примечания к ЕТТ ЕАЭС): each note's text, and the rate it sets for goods entering Russia on a day."""
import re, json, sys, datetime

MONTHS = {"января":1,"февраля":2,"марта":3,"апреля":4,"мая":5,"июня":6,"июля":7,"августа":8,"сентября":9,"октября":10,"ноября":11,"декабря":12}
def numeric_dates(t):
    """Written-out dates ("31 декабря 2023 г.") as DD.MM.YYYY; "с даты вступления в силу Решения ... от <date> № N" as
    from that decision's date (its entry into force follows it within weeks: past or future is all the reading needs)."""
    t = re.sub(r"(\d{1,2}) (" + "|".join(MONTHS) + r") (\d{4}) г\.?", lambda m: f"{int(m.group(1)):02d}.{MONTHS[m.group(2)]:02d}.{m.group(3)}", t)
    t = re.sub(r"с даты вступления в силу Решения [^№]*? от (\d{2}\.\d{2}\.\d{4}) № ?\d+", r"с \1", t)
    return t

def notes_pdf(path):
    import pdfplumber
    out, cur = {}, None
    for page in pdfplumber.open(path).pages:
        for l in page.extract_text_lines():
            m = re.match(r"^(\d+)[СC]\)\s*(.*)$", l["text"])
            if m: cur = m.group(1) + "С"; out[cur] = m.group(2)
            elif cur: out[cur] += " " + l["text"]
    return {k: numeric_dates(re.sub(r"\s+", " ", v).strip()) for k, v in out.items()}

def notes_of(txt):
    txt = txt.replace(" ", " ")
    parts = re.split(r"(?m)^\s*(\d+С\))\s*$", txt)
    out = {}
    # parts: [pre, id1, body1, id2, body2, ...]; a body sometimes starts before its id (the layout's slip), kept as is
    for i in range(1, len(parts) - 1, 2):
        out[parts[i].rstrip(")")] = re.sub(r"\s+", " ", parts[i + 1]).strip()
    return out

D = r"(\d{2}\.\d{2}\.\d{4})"
def day(s): return datetime.date(int(s[6:]), int(s[3:5]), int(s[:2]))

SPEC = r"(?:,? но не менее|,? плюс) [\d,]+ (?:евро|доллар\w* США) за 1 [^,.;]+?"
def clauses(text):
    """(rate %, specific part, from, to, russia_only) for each clause the note states, or None where it can't be read for sure."""
    out = []
    if "утратило силу" in text: return out
    for c in re.split(r"(?=Ставка ввозной)|;|(?<=включительно),", text):
        m = re.search(r"в размере (\d+(?:,\d+)?) (?:\(ноль\) )?% от таможенной стоимости(" + SPEC + r")?(?=[,.\s]|$)", c)
        if not m:
            if re.search(r"в размере [\d,]+ (?:евро|доллар)", c): return None
            continue
        if len(re.findall(r"в размере \d", c)) != 1: return None
        ranges = re.findall(r"с " + D + r"(?: по " + D + r" включительно)?", c)
        if len(ranges) > 1: return None
        ru = "Российскую Федерацию" in c
        f, t = (ranges[0] if ranges else ("", ""))
        spec = (m.group(2) or "").strip(" ,")
        out.append((float(m.group(1).replace(",", ".")), spec, f, t, ru))
    return out

def rate_on(text, today, home_ru=True):
    cs = clauses(text)
    if cs is None: return None
    hit = None
    for r, spec, f, t, ru in cs:
        if ru and not home_ru: continue
        if f and day(f) > today: continue
        if t and day(t) < today: continue
        hit = [r, spec]
    return hit

if __name__ == "__main__":
    n = notes_pdf(sys.argv[1])
    today = datetime.date.fromisoformat(sys.argv[2])
    # (and each note's clauses with their days, so the rate is the one in force on the day the goods are declared, not
    # this day's: build_ru_tariff.py ettRates, tariff.ts ettRateOn; QA RF-02)
    res = {k: {"text": v, "rate": rate_on(v, today), "read": clauses(v) is not None, "clauses": clauses(v)} for k, v in n.items()}
    json.dump(res, open(sys.argv[3], "w"), ensure_ascii=False, indent=0)
    live = {k: v["rate"] for k, v in res.items() if v["rate"] is not None and v["rate"][1]}
    print(len(res), "notes;", sum(1 for v in res.values() if not v["read"]), "unread;", len(live), "set a rate today:", live)
