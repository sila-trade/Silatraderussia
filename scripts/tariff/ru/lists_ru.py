"""The ТН ВЭД code lists the EAEU's and Russia's own acts set, read from the texts in the corpus (web/public/law): each
list as the codes (headings, subheadings or lines, as the act writes them) of its rows, the row's own words beside each.

A list's rows are lines that open on a code ("0201", "0205 00", "из 0504 00 000 0", "8517 62 000 3"); the words up to
the next code are the row's. A superseded wording the consolidated text carries ("См. пред. ред." and what follows,
up to the next row) is left out, as are the act's notes. A row whose code reads "из …" ("of …") covers part of the code:
it is kept with `part` set, and the requirement that reads it says which goods."""
import json, re, sys, os

LAW = os.path.join(os.path.dirname(__file__), "../../../web/public/law")
# (a code of eight digits is written "8415 81 00")
C = r"(?:0[1-9]|[1-8]\d|9[0-7])\d{2}(?:\s?\d{2}(?:\s?\d{3}(?:\s?\d)?|\s?\d{2}(?!\d))?)?"
# a row's code: "0201", "из 0504 00 000 0", "0302 – 0308", with a note mark ("<*****>", "*") and the codes it leaves out
# ("0206 (за исключением 0206 10 100 0, 0206 22 000 1, …)")
CODE = re.compile(r"^\s*(из\s+)?(" + C + r")\s*(?:[-–—]\s*(" + C + r"))?\s*(?:\*+|<\*+>|\(\*+\))?\s*(\((?:за исключением|кроме)[^)]*\))?\s*(?:\*+|<\*+>)?\s*$")


def provisions(act):
    d = json.load(open(os.path.join(LAW, act + ".json")))
    return d["provisions"]


def multi(line):
    """A line of several codes ("0801, 0802,", "из 0401 <**>, из 0402 <**>, 0406", "(за исключением из 0307 60 900 0 <**>),
    0308"): [(code, part, but)], each code with the codes a following bracket leaves out; None for any other line."""
    rest, found = line.strip(), []
    if not rest or not re.match(r"^(\(|из\s|\d{4})", rest): return None
    pos = 0
    tokens = re.findall(r"\((?:за исключением|кроме)[^)]*\)|(?:из\s+)?" + C + r"|<\*+>|\*+|[,;]|\s+|.", rest)
    for tok in tokens:
        if re.fullmatch(r"\s+|[,;]|<\*+>|\*+", tok): continue
        if tok.startswith("("):
            but = [x.replace(" ", "") for x in re.findall(C, tok)]
            if found: found[-1] = (found[-1][0], found[-1][1], found[-1][2] + but)
            continue
        m = re.fullmatch(r"(из\s+)?(" + C + r")", tok)
        if not m: return None
        found.append((m.group(2).replace(" ", ""), bool(m.group(1)), []))
    return found if len(found) >= 2 or (found and line.strip().endswith(",")) else None


def rows(text, start=None, stop=None):
    """The rows of a list in a text: [(code, part, words)], between the line containing `start` and the one containing
    `stop` (either optional)."""
    lines = text.split("\n")
    if start:
        at = next((i for i, l in enumerate(lines) if start in l), None)
        if at is None: return []
        lines = lines[at + 1:]
    if stop:
        at = next((i for i, l in enumerate(lines) if stop in l), None)
        if at is not None: lines = lines[:at]
    out, cur, old = [], None, False
    for l in lines:
        many = multi(l)
        if many and not CODE.match(l):
            for code, part, but in many:
                cur = {"code": code, "to": None, "part": part, "but": but, "words": ""}
                out.append(cur)
            old = False; continue
        m = CODE.match(l)
        if m:
            code = m.group(2).replace(" ", "")
            to = m.group(3).replace(" ", "") if m.group(3) else None
            but = [x.replace(" ", "") for x in re.findall(C, m.group(4) or "")]
            cur = {"code": code, "to": to, "part": bool(m.group(1)), "but": but, "words": ""}
            out.append(cur); old = False; continue
        if l.startswith("См. пред. ред.") or l.startswith("См. пред."):
            old = True; continue
        if l.startswith("Нов. ред.") or l.startswith("Распространяется на") or l.startswith("(в ред.") or l.startswith("(введен") or l.startswith("(п. ") :
            continue
        if cur is not None and not old and l.strip():
            cur["words"] = (cur["words"] + " " + l.strip()).strip()
    return out


def expand(rows_, tariff_codes):
    """The 10-digit lines of the tariff a list's rows cover (a range "0201 – 0210" covers every code between)."""
    out = set()
    for r in rows_:
        but = r.get("but") or []
        if but:
            out.update(c for c in tariff_codes if c.startswith(r["code"]) and not any(c.startswith(x) for x in but)); continue
        if r["to"]:
            lo, hi = r["code"], r["to"]
            for c in tariff_codes:
                if lo <= c[:len(lo)] and c[:len(hi)] <= hi: out.add(c)
        else:
            for c in tariff_codes:
                if c.startswith(r["code"]): out.add(c)
    return out


if __name__ == "__main__":
    act, pid = sys.argv[1], sys.argv[2]
    start = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] else None
    stop = sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] else None
    t = next(p["text"]["ru"] for p in provisions(act) if p["id"] == pid)
    rs = rows(t, start, stop)
    print(len(rs), "rows")
    for r in rs[:12] + rs[-6:]:
        print(("из " if r["part"] else "") + r["code"] + (" – " + r["to"] if r["to"] else ""), "|", r["words"][:100])
