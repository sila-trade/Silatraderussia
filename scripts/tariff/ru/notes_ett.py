"""The ЕТТ notes (Примечания к ЕТТ ЕАЭС): each note's text, and the rate it sets for goods entering Russia on a day."""
import re, json, sys, datetime

MONTHS = {"января":1,"февраля":2,"марта":3,"апреля":4,"мая":5,"июня":6,"июля":7,"августа":8,"сентября":9,"октября":10,"ноября":11,"декабря":12}
def numeric_dates(t):
    """Written-out dates ("31 декабря 2023 г.") as DD.MM.YYYY. "с даты вступления в силу Решения ... от <date> № N" is left
    as it stands: that day is the decision's entry into force (decisions_eec.py), not the day it was signed (QA L2-04)."""
    return re.sub(r"(\d{1,2}) (" + "|".join(MONTHS) + r") (\d{4}) г\.?", lambda m: f"{int(m.group(1)):02d}.{MONTHS[m.group(2)]:02d}.{m.group(3)}", t)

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
# a clause that starts «с даты вступления в силу Решения Совета (Коллегии) ЕЭК от <date> № N»: the decision's entry into force
DEC = r"с даты вступления в силу Решения (Совета|Коллегии) Евразийской экономической комиссии от " + D + r" № ?(\d+)"
def decisions(text):
    """The decisions a note's rates start with, (body, signed dd.mm.yyyy, number)."""
    return re.findall(DEC, text)

def clauses(text, forces=None):
    """(rate %, specific part, from, to, russia_only, decision) for each clause the note states, or None where it can't be
    read for sure. A clause that starts with a decision's entry into force has that day as `from` (forces, decisions_eec.py;
    dd.mm.yyyy), "" while it isn't known, and the decision named in `decision`: rate_on doesn't apply it then (QA L2-04)."""
    out = []
    if "утратило силу" in text: return out
    for c in re.split(r"(?=Ставка ввозной)|;|(?<=включительно),", text):
        # (a clause starting at an entry into force it can't date is kept unapplied, named by its words: the build stops on it
        # below only while it is still to apply, an ended one doesn't, QA L2-04)
        undated = "вступления в силу" in c and not re.search(DEC, c)
        m = re.search(r"в размере (\d+(?:,\d+)?)\s?(?:\(ноль\) )?% от таможенной стоимости(" + SPEC + r")?(?=[,.\s]|$)", c)
        if not m:
            if re.search(r"в размере [\d,]+ (?:евро|доллар)", c): return None
            continue
        if len(re.findall(r"в размере \d", c)) != 1: return None
        ranges = re.findall(r"(?:" + DEC + r"|с " + D + r")(?: по " + D + r" включительно)?", c)
        if len(ranges) > 1: return None
        ru = "Российскую Федерацию" in c
        body, signed, no, f, t = ranges[0] if ranges else ("", "", "", "", "")
        dec = ""
        if undated:
            dec, f = re.sub(r"\s+", " ", c[c.index("с даты вступления") if "с даты вступления" in c else c.index("вступления в силу"):]).strip()[:120], ""
            t = (re.search(r"по " + D + r" включительно", c) or [None, ""])[1]
        elif body:
            dec = f"Решение {body} ЕЭК № {no} от {signed}"
            f = (forces or {}).get((body, signed, no)) or ""
            f = f"{f[8:]}.{f[5:7]}.{f[:4]}" if f else ""
        spec = (m.group(2) or "").strip(" ,")
        out.append((float(m.group(1).replace(",", ".")), spec, f, t, ru, dec))
    return out

def rate_on(text, today, home_ru=True, forces=None):
    cs = clauses(text, forces)
    if cs is None: return None
    hit = None
    for r, spec, f, t, ru, dec in cs:
        if ru and not home_ru: continue
        if dec and not f: continue
        if f and day(f) > today: continue
        if t and day(t) < today: continue
        hit = [r, spec]
    return hit

if __name__ == "__main__":
    import os
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import decisions_eec  # (python3 -I keeps the script's own folder off the path)
    n = notes_pdf(sys.argv[1])
    today = datetime.date.fromisoformat(sys.argv[2])
    # (the day each decision named enters into force, from its card on the portal: a rate that starts there isn't read
    # from the day the decision was signed, QA L2-04; the cache dir is the build's)
    forces = decisions_eec.forces([d for v in n.values() for d in decisions(v)], sys.argv[4] if len(sys.argv) > 4 else None)
    # (and each note's clauses with their days, so the rate is the one in force on the day the goods are declared, not
    # this day's: build_ru_tariff.py ettRates, tariff.ts ettRateOn; QA RF-02)
    res = {k: {"text": v, "rate": rate_on(v, today, True, forces), "read": clauses(v, forces) is not None, "clauses": clauses(v, forces)} for k, v in n.items()}
    json.dump(res, open(sys.argv[3], "w"), ensure_ascii=False, indent=0)
    live = {k: v["rate"] for k, v in res.items() if v["rate"] is not None and v["rate"][1]}
    print(len(res), "notes;", sum(1 for v in res.values() if not v["read"]), "unread;", len(live), "set a rate today:", live)
    print(len(forces), "decisions;", "entry into force unknown:", sorted(k for k, v in forces.items() if not v))
    # (a rate that starts at a decision's entry into force the portal doesn't date and is still to apply, today or later, stops
    # the build: it would go unapplied unseen; one that has ended is only left unapplied, QA L2-04)
    live = [(k, c[5]) for k, v in res.items() for c in v["clauses"] or [] if c[5] and not c[2] and (not c[3] or day(c[3]) >= today)]
    if live: sys.exit(f"a note's rate starts at the entry into force of a decision the portal gives no day for: {live}")
