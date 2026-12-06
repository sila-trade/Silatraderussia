"""Russia's own import duty rates on goods of the unfriendly states' origin, other than the ЕТТ's (ПП РФ от 07.12.2022
№ 2240, QA CW-01, CW-02, RF-03), read from the official portal's wording in force (actual.pravo.gov.ru, official.py) into
web/src/lib/sila/regulation/national-rates.ts, the table tariff.ts nationalRate reads.

Each row of the decree's table: the codes of ТН ВЭД ЕАЭС it names (a shorter code covers the lines under it, less those
it leaves out: «0603 (за исключением 0603 90 000 0)»), the goods' name (for convenience only, footnote 1, but where
footnote 5 makes the name count too), the rate as the ЕТТ writes one (a percent, a specific duty, or a percent but not
less than a specific duty), the countries of origin (the states of Распоряжение № 430-р but those it excepts, or the
states it names) and its term. A row whose rate cell holds two rates, one for some states and one for the others, is two.

    python3 scripts/tariff/ru/national.py [--cache DIR]
"""
import argparse, html, json, os, re, sys
from html.parser import HTMLParser
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "scripts", "law"))
import official as O  # noqa: E402

OUT = os.path.join(ROOT, "web", "src", "lib", "sila", "regulation", "national-rates.ts")

# the states the rows name or except, by the names the decree gives them (nominative or genitive)
STATES = [(r"Венгри", "HU"), (r"Словаки", "SK"), (r"Коре", "KR"), (r"Франци", "FR"), (r"Итали", "IT"), (r"Бельги", "BE"),
          (r"Литв", "LT"), (r"Латви", "LV"), (r"Эстони", "EE"), (r"Соединенные Штаты", "US"), (r"Канад", "CA"),
          (r"Великобритани", "GB"), (r"Австрали", "AU"), (r"Новая Зеланди", "NZ"), (r"Польш", "PL")]
MONTHS = {"января": 1, "февраля": 2, "марта": 3, "апреля": 4, "мая": 5, "июня": 6, "июля": 7, "августа": 8,
          "сентября": 9, "октября": 10, "ноября": 11, "декабря": 12}


class Table(HTMLParser):
    """The decree's tables, a cell's paragraphs on lines of their own, with how many rows and columns it spans."""
    def __init__(self):
        super().__init__(); self.tables, self.t, self.r, self.c = [], None, None, None
    def handle_starttag(self, tag, a):
        a = dict(a)
        if tag == "table": self.t = []; self.tables.append(self.t)
        elif tag == "tr" and self.t is not None: self.r = []; self.t.append(self.r)
        elif tag == "td" and self.r is not None:
            self.c = {"text": "", "rowspan": int(a.get("rowspan") or 1), "colspan": int(a.get("colspan") or 1)}; self.r.append(self.c)
        elif tag in ("br", "p") and self.c is not None: self.c["text"] += "\n"
    def handle_endtag(self, tag):
        if tag == "td": self.c = None
        elif tag == "p" and self.c is not None: self.c["text"] += "\n"
    def handle_data(self, d):
        if self.c is not None: self.c["text"] += d


def grid(rows):
    """The rows with each cell a row spans repeated on the rows below it."""
    out, pend = [], {}
    for r in rows:
        row, ci, cells = [], 0, list(r)
        while cells or ci in pend:
            if ci in pend:
                txt, left = pend[ci]; row.append(txt)
                if left > 1: pend[ci] = (txt, left - 1)
                else: del pend[ci]
                ci += 1; continue
            c = cells.pop(0); txt = html.unescape(c["text"]).replace("\xa0", " ")
            for _ in range(c["colspan"]):
                row.append(txt)
                if c["rowspan"] > 1: pend[ci] = (txt, c["rowspan"] - 1)
                ci += 1
        out.append(row)
    return out


one = lambda s: re.sub(r"\s+", " ", s).strip()
parts = lambda s: [one(p) for p in re.split(r"\n\s*\n", s) if one(p)]


def codes_of(cell):
    """The codes a row names, and those it leaves out."""
    text = cell
    out, but = [], []
    for m in re.finditer(r"\((?:за исключением|кроме)\s*([^)]*)\)", text):
        but += [re.sub(r"\s", "", c) for c in re.split(r"[,\n]", m.group(1)) if re.sub(r"\s", "", c)]
    text = re.sub(r"\((?:за исключением|кроме)[^)]*\)", "", text)
    for c in re.split(r"[,\n]", text):
        c = re.sub(r"\s", "", c)
        if not c: continue
        if not re.fullmatch(r"\d{4,10}", c): raise ValueError(f"a code not read: {c!r} in {cell!r}")
        out.append(c)
    return out, but


def rate_of(text):
    """The rate as the ЕТТ writes one: (percent or None, the note with its specific duty), and the footnotes it carries."""
    t = one(text)
    foot = [int(x) for x in re.findall(r"\.(\d)\s*$", t)]
    t = re.sub(r"\.(\d)\s*$", "", t).strip()
    t = re.sub(r"за\s+литр\b", "за 1 л", t).replace("за 1 штуку", "за 1 шт").replace("за 1 литр", "за 1 л")
    m = re.fullmatch(r"(\d+(?:,\d+)?)", t)
    if m: return float(m.group(1).replace(",", ".")), "", foot
    m = re.fullmatch(r"(\d+(?:,\d+)?),\s*(но не менее .+)", t)
    if m: return float(m.group(1).replace(",", ".")), m.group(2), foot
    if re.fullmatch(r"\d+(?:,\d+)?\s+(евро|долл\S* США)\s+за\s+.+", t): return None, t, foot
    raise ValueError(f"a rate not read: {text!r}")


def states_of(text):
    """Whom a row's rate is for: every unfriendly state but those it excepts, or the states it names."""
    t = one(text).replace(".2", "")
    if re.search(r"недружественные государства", t):
        rest = re.split(r"за исключением", t)
        but = [iso for k, iso in STATES if len(rest) > 1 and re.search(k, rest[1])]
        if len(rest) > 1 and not but: raise ValueError(f"an exception not read: {text!r}")
        return {"unfriendly": True, **({"notFrom": but} if but else {})}
    named = [iso for k, iso in STATES if re.search(k, t)]
    if not named: raise ValueError(f"states not read: {text!r}")
    return {"only": named}


def day_of(m):
    return f"{m.group(3)}-{MONTHS[m.group(2)]:02d}-{int(m.group(1)):02d}"


def term_of(text):
    t = one(text)
    f = re.search(r"с (\d{1,2}) (\w+) (\d{4}) г", t)
    u = re.search(r"по (\d{1,2}) (\w+)\s*(\d{4}) г", t)
    if not u: raise ValueError(f"a term not read: {text!r}")
    return ({"from": day_of(f)} if f else {}) | {"until": day_of(u)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", default=os.environ.get("LAW_CACHE"))
    a = ap.parse_args()
    doc = O.pravo_find("2240", "07.12.2022", a.cache)
    reds = O._pravo_json("redactions/?bpa=ebpi&t=" + urllib.parse.quote(json.dumps({"hash": doc["dochash"], "ttl": 0})), a.cache)
    red = [r for r in reds["redactions"] if r.get("actual") and r.get("hascontent")][0]
    raw = O._cached(a.cache, f"pravo:redtext:{red['redid']}", lambda: O._pravo_get(f"redtext?bpa=ebpi&t={red['redid']}&ttl=0"))
    h = json.loads(raw.decode("utf-8"))["redtext"]
    # the portal draws the Greek α of the chemical names («α,α-диметилбензилгидропероксид», 2909 60) as a picture
    h = re.sub(r'<img[^>]*textimage/ebpi/\d+/73691781\.png[^>]*>', "α", h)
    if re.search(r"<img", h): raise ValueError("a picture in the decree's text not read")
    # a superscript after a metre is the unit's power (м³, см³); any other is a footnote's number, kept as «.N»
    h = re.sub(r'(м)\s*<span class="W9">([23])</span>', lambda m: m.group(1) + "²³"[int(m.group(2)) - 2], h)
    h = re.sub(r'<span class="W9">(\d+)</span>', r".\1", h)
    p = Table(); p.feed(h)
    rows = grid(p.tables[0])[1:]
    out = []
    for r in rows:
        if len(set(r)) == 1 and one(r[0]).startswith("("):
            continue  # (an amendment's note across the row)
        hs, but = codes_of(r[0])
        rates, states = [], parts(r[3])
        for x in parts(r[2]):  # (a rate's words may wrap onto a paragraph of their own: «35, но не менее 5 евро / за литр»)
            if rates and not re.match(r"\d", x): rates[-1] += " " + x
            else: rates.append(x)
        if len(rates) != len(states): raise ValueError(f"rates and states don't pair: {r!r}")
        name = one(r[1]).replace(".1", "")
        for rt, st in zip(rates, states):
            rate, note, foot = rate_of(rt)
            foot += [int(x) for x in re.findall(r"\.(\d)\b", one(r[1])) if x != "1"]
            out.append({"hs": hs, **({"except": but} if but else {}), "goods": name, "rate": rate, "note": note,
                        **states_of(st), **term_of(r[4]), **({"foot": sorted(set(foot))} if foot else {})})
    body = ",\n".join("  " + json.dumps(x, ensure_ascii=False) for x in out)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(f"""// Generated by scripts/tariff/ru/national.py from ПП РФ от 07.12.2022 № 2240 in its wording in force on the official
// portal ({red['redcaption'].strip()}, {doc['dochash'][:16]}…): do not edit by hand, run the script again.

/** One row of the decree's table: its rate, as the ЕТТ writes one, on goods of the states it names, for its term. */
export type NationalRate = {{
  /** the codes of ТН ВЭД ЕАЭС the row names: a shorter code covers the lines under it, less `except` */
  hs: string[];
  except?: string[];
  /** the goods' name in the decree (for convenience: the code decides, but where `foot` holds 5) */
  goods: string;
  /** the percent of the customs value, and the specific duty as the ЕТТ writes one (rate null: the specific duty only) */
  rate: number | null;
  note: string;
  /** every state of Распоряжение № 430-р but those of `notFrom`, or the states named */
  unfriendly?: true;
  notFrom?: string[];
  only?: string[];
  /** the term: from (where the row says), until, inclusive */
  from?: string;
  until: string;
  /** the decree's footnotes: 3, sports weapons for Russia's national teams, on the Ministry of Sport's confirmation, are
   * left out; 4, children's and dietary food and medical mineral waters, on their state registration certificate, are left
   * out; 5, the name counts as well as the code */
  foot?: number[];
}};

export const NATIONAL_RATES_AS_OF = "{red['redcaption'].strip()}";
export const NATIONAL_RATES: NationalRate[] = [
{body},
];
""")
    print(f"{len(out)} rates on {sum(len(x['hs']) for x in out)} codes, {red['redcaption'].strip()}")


if __name__ == "__main__":
    main()
