"""The lists the bodies' marks on the tariff come from, in force, as the Eurasian Economic Commission publishes them on its
own site (eec.eaeunion.org) with every amendment made:

- the single list of goods under veterinary control (Решение КТС от 18.06.2010 № 317);
- the list of quarantine products, high and low phytosanitary risk (Решение КТС от 18.06.2010 № 318);
- the single list of products under sanitary supervision, its section II: products subject to state registration
  (Решение КТС от 28.05.2010 № 299);
- the single list of goods under import or export prohibitions or restrictions, section by section (Решение Коллегии
  ЕЭК от 21.04.2015 № 30).

The legal portal (docs.eaeunion.org) holds each of these acts as adopted, and each amendment apart; the Commission's site
holds the list as it stands. Each page is read for its files' links (by their titles, so a new edition is found), each file
read as tables (its code column) or, where it has none, as text, and each list's rows taken as lists_ru.rows reads them.

    python3 -I scripts/tariff/ru/bodies_eec.py <out.json> [<cache directory>]

ru_marks.py marks the tariff's lines from the result."""
import html, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../law"))
sys.path.insert(0, HERE)
import official  # noqa: E402
import lists_ru as L  # noqa: E402
from conformity_eec import Loose, codes_of, pdf_tables  # noqa: E402

SITE = "https://eec.eaeunion.org"
PAGES = {
    "vet": SITE + "/comission/department/depsanmer/regulation/veterinarno-sanitarnye-mery.php",
    "phyto": SITE + "/comission/department/depsanmer/regulation/karantinnye-fitosanitarnye-mery.php",
    "san": SITE + "/comission/department/depsanmer/regulation/sanitarnye-mery.php",
    "eec30": SITE + "/comission/department/catr/nontariff/ep.new.php",
}


def links(page, cache):
    """A page's links to files: [(title, url)], in the page's order."""
    h = official._get(page, None).decode("utf-8", "ignore")
    out = []
    for m in re.finditer(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', h, re.S):
        t = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", m.group(2)))).replace("​", "").strip()
        u = m.group(1)
        if re.search(r"\.(pdf|docx?)$", u, re.I) and "docs.eaeunion.org" not in u:
            u = u if u.startswith("http") else SITE + u
            at = next((i for i, x in enumerate(out) if x[1] == u), None)
            if at is None:
                out.append((t, u))
            elif t and not out[at][0]:
                # (a file linked twice, by an icon and by its title: its title)
                out[at] = (t, u)
    return out


def as_lines(raw):
    """A list file as lines lists_ru.rows reads: from its tables, each row's code cell (its codes, a line each as the cell
    sets them) then its name; where the file has no table with a code column, its text."""
    tables = pdf_tables(raw) if raw[:4] == b"%PDF" else []
    lines = []
    for rows in tables:
        head = next((i for i, r in enumerate(rows[:6]) if any(re.search(r"Код|ТН\s*ВЭД", c[2]) for c in r)), None)
        if head is None:
            continue
        cc = next(c for c in rows[head] if re.search(r"Код|ТН\s*ВЭД", c[2]))
        if isinstance(rows, Loose):
            # (a table read by its words' positions has no header of its own to name its code column: the column most
            # of whose cells hold a code)
            n = [sum(1 for r in rows[head + 1:] if i < len(r) and codes_of(r[i][2])) for i in range(max(map(len, rows)))]
            best = max(range(len(n)), key=n.__getitem__)
            cc = (best, best + 1, "")
        for r in rows[head + 1:]:
            # ("Из 2508", as the sanitary list writes it, is "из 2508")
            code = re.sub(r"\bИз\s", "из ", " ".join(x for a, b, x in r if a < cc[1] and b > cc[0] and x))
            # (a range the cell sets on two lines: "0603 11 000 0 –" and "0603 19 700 0")
            code = re.sub(r"\s*[-–—]\s*\n\s*", " – ", code)
            words = " ".join(x for a, b, x in r if not (a < cc[1] and b > cc[0]) and x)
            # (a row whose code column holds no code, a section's heading across the page among them: its whole text,
            # so the reader finds the heading)
            if not codes_of(code):
                whole = " ".join(x for _, _, x in r if x).replace("\n", " ").strip()
                # (a row whose code the page sets in the name's column: "Из 2508 Глины прочие …")
                m = re.match(r"^((?:[Ии]з\s+)?\d{4}(?:\s\d{2}(?:\s\d{2,3}(?:\s\d)?)?)?)\s+(\D.*)$", whole)
                # (or at its end: "CH3Br бромистый метил 2903 61 000 0")
                e = re.match(r"^(\D.*?)\s+((?:[Ии]з\s+)?\d{4}\s\d{2}(?:\s\d{2,3}(?:\s\d)?)?)$", whole)
                if m:
                    lines += [re.sub(r"^Из\s", "из ", m.group(1)), m.group(2)]
                elif e:
                    lines += [re.sub(r"^Из\s", "из ", e.group(2)), e.group(1)]
                elif whole:
                    lines.append(whole)
                continue
            # (a cell's line that leaves off inside a bracket, "из 4403 (кроме 4403 11 000, 4403", or on an "из", goes on
            # in the next; a bracket on a line of its own is the line above's)
            cell = []
            for x in (x.strip() for x in code.split("\n") if x.strip()):
                if cell and (cell[-1].count("(") > cell[-1].count(")") or re.search(r"(^|\s)из$", cell[-1]) or x.startswith("(")):
                    cell[-1] += " " + x
                else:
                    cell.append(x)
            lines += cell
            if words:
                lines.append(words.replace("\n", " "))
    if lines:
        return lines
    if raw[:4] == b"%PDF":
        return official.pdf_lines(raw)
    return official.docx_lines(raw) if raw[:2] == b"PK" else official.doc_lines(raw)


# Decision 30's sections by their subject, as its titles name them (prohibitions first, then restrictions). Section 2.7
# (the species under CITES) names species, not codes, and isn't read.
SECTIONS = [
    (r"^Озоноразрушающие.*запрещ", "1.1"), (r"^Опасн\w* отходы.*запрещ", "1.2"), (r"^Информация на печатных", "1.3"),
    (r"^Средства защиты растений и другие стойкие.*запрещ", "1.4"), (r"оружие.*запрещенные", "1.6"), (r"^Орудия добычи", "1.7"),
    (r"гренландского тюленя", "1.8"), (r"^Соболи", "1.9"), (r"^Киты", "1.12"), (r"^Озоноразрушающие", "2.1"),
    (r"^Средства защиты растений \(пестициды\)", "2.2"), (r"^Опасн\w* отходы", "2.3"), (r"^Коллекции", "2.4"), (r"^Дикие живые", "2.6"),
(r"^Драгоценные камни", "2.9"), (r"^Драгоценные металлы", "2.10"), (r"^Виды минерального сырья", "2.11"),
    (r"^Наркотические средства", "2.12"), (r"^Ядовитые вещества", "2.13"), (r"^Лекарственные средства", "2.14"),
    (r"^Радиоэлектронные средства", "2.16"), (r"^Специальные технические средства", "2.17"), (r"^Шифровальные", "2.19"),
    (r"^Культурные ценности", "2.20"), (r"^Органы и ткани", "2.21"), (r"^Служебное и гражданское оружие", "2.22"),
    (r"^Информация о недрах", "2.23"), (r"^Прокат", "2.29"), (r"^Средства защиты растений и другие стойкие.*исследован", "2.30"),
]


def section_of(title, url):
    """A file's section of Decision 30: by its title, else (a link with no title, or one none of these name) by its file's
    name ("2.8_134_83_17.pdf")."""
    t = re.sub(r"\s+", " ", title).strip()
    for pat, sec in SECTIONS:
        if re.search(pat, t):
            return sec
    m = re.search(r"/(\d\.\d{1,2})(?=[-_ .a-z])", url.replace("%20", " "))
    return m.group(1) if m else None


def read(cache=None):
    out, acts = {}, {}
    official.OCR["cache"] = cache

    def one(key, pat, text=False):
        hit = [(t, u) for t, u in links(PAGES[key], cache) if re.search(pat, t)]
        if not hit:
            raise LookupError(f"{PAGES[key]}: no file titled {pat}")
        t, u = hit[0]
        acts.setdefault(key, []).append({"title": t, "url": u})
        raw = official._get(u, cache)
        return "\n".join(official.pdf_lines(raw) if text else as_lines(raw))

    vet = one("vet", r"^Единый перечень товаров, подлежащих ветеринарному")
    out["vet"] = L.rows(vet)
    phyto = one("phyto", r"^ПЕРЕЧЕНЬ\s+по.*дкарантинной")
    out["phytoHigh"] = L.rows(phyto, "I. Подкарантинная", "II. Подкарантинная")
    out["phytoLow"] = L.rows(phyto, "II. Подкарантинная")
    san = one("san", r"^Единый перечень продукции")
    # (section II's table, the goods subject to state registration, runs from the list's first table to its note; its
    # heading stands above the table)
    out["sgr"] = L.rows(san, None, "Примечание. В соответствии с Перечнем")
    # Decision 30, section by section: each section's file, known by its title (its file's name is not to be relied on)
    sections = {}
    files = [(section_of(t, u), t, u) for t, u in links(PAGES["eec30"], cache) if not re.search(r"[Пп]оложение", t)]
    titled = {sec for sec, t, _ in files if sec and t.strip()}
    for sec, t, u in files:
        # (a section takes the file its title links; a file linked with no title only where no title names its section:
        # the page keeps an earlier edition's file beside the one in force)
        if not sec or sec == "2.7" or (not t.strip() and sec in titled):
            continue
        try:
            raw = official._get(u, cache)
        except Exception as e:  # noqa: BLE001 (a link the Commission's page keeps to a file it no longer has)
            print(f"  ! {u}: {e}", file=sys.stderr)
            continue
        sections.setdefault(sec, []).extend(L.rows("\n".join(as_lines(raw))))
        acts.setdefault("eec30", []).append({"section": sec, "title": t, "url": u})
    out["eec30"] = sections
    out["acts"] = acts
    return out


if __name__ == "__main__":
    dest = sys.argv[1]
    cache = sys.argv[2] if len(sys.argv) > 2 else None
    res = read(cache)
    json.dump(res, open(dest, "w", encoding="utf-8"), ensure_ascii=False)
    for k in ("vet", "phytoHigh", "phytoLow", "sgr"):
        print(f"  {k}: {len(res[k])} rows")
    for k, v in sorted(res["eec30"].items(), key=lambda x: [int(n) for n in x[0].split(".")]):
        print(f"  Решение № 30, раздел {k}: {len(v)} rows")
