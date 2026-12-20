"""The goods whose customs declaration is filed with a document of conformity to the EAEU's technical regulations, read
from the official lists: for each technical regulation, the Commission's decision that approves "the list of products
… in respect of which the filing of a customs declaration is accompanied by a document of conformity" (Решения Коллегии
ЕЭК, in the form Рекомендация Коллегии ЕЭК от 15.01.2013 № 1 sets), or the later one that replaced it ("the list of
products subject to mandatory conformity assessment … in respect of which, when placed under customs procedures,
conformity is confirmed"), with the decisions that amended it. Every text is the act's official file on the EAEU's legal
portal (docs.eaeunion.org): its tables are read as the file lays them out (Word, or a PDF's columns by position).

    python3 -I scripts/tariff/ru/conformity_eec.py <out.json> [<cache directory>]

Each list's rows give their ТН ВЭД codes (a code the list writes "из …" is part of it) and the document (сертификат
соответствия, декларация о соответствии, or either: the declaration is the least the regulation asks; a state
registration certificate, "sgr"; a mineral fertiliser's registration certificate; oil's passport). A row with no
document of its own takes the one its group's row names. The result is groups {codes, part, doc, regs, act}, which
ru_marks.py marks the tariff's lines with.

LISTS names each regulation's list in force and the acts amending it; to bring it up to date, search the portal for
"сопровождается представлением документа об оценке соответствия" and "в отношении которой при помещении под таможенные
процедуры", and add what is new."""
import io, json, os, re, sys, zipfile

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../law"))
import official  # noqa: E402

CODE = re.compile(r"(?:(из)\s+)?(?<![\d/.])(\d{4}(?:\s\d{2}(?:\s\d{3}(?:\s\d)?)?)?|\d{2})(?![\d/])")


def docx_tables(raw):
    """A Word file's tables, each [[(first grid column, last + 1, text), …] per row]: a cell placed by the grid columns it
    spans, so a row with an indent cell lines up with the header; a vertically merged cell read in every row it spans."""
    import docx
    from docx.oxml.ns import qn
    d = docx.Document(io.BytesIO(raw))
    out = []
    for t in d.tables:
        rows = []
        for tr in t._tbl.tr_lst:
            pr = tr.trPr
            before = pr.find(qn("w:gridBefore")) if pr is not None else None
            col, cells = int(before.get(qn("w:val"))) if before is not None else 0, []
            for tc in tr.tc_lst:
                span = tc.grid_span
                # (a line break or a tab inside a paragraph parts two codes: "8701 20 101 0<br/>8701 20 901 0")
                text = "\n".join("".join((e.text or "") if e.tag == qn("w:t") else "\n" if e.tag in (qn("w:br"), qn("w:cr")) else " "
                                          for e in p.iter(qn("w:t"), qn("w:br"), qn("w:cr"), qn("w:tab"))) for p in tc.iter(qn("w:p"))).strip()
                if tc.vMerge == "continue" and rows:
                    text = next((x for a, b, x in rows[-1] if a == col), text)
                cells.append((col, col + span, text))
                col += span
            rows.append(cells)
        out.append(rows)
    return out


def doc_tables(raw):
    """An old-format Word file, converted to .docx by LibreOffice."""
    import subprocess, tempfile
    with tempfile.TemporaryDirectory() as d:
        src = os.path.join(d, "act.doc")
        open(src, "wb").write(raw)
        subprocess.run(["soffice", "--headless", "--convert-to", "docx", "--outdir", d, src], capture_output=True, timeout=600, check=True)
        out = os.path.join(d, "act.docx")
        return docx_tables(open(out, "rb").read()) if os.path.exists(out) else []


class Loose(list):
    """A table read by the words' positions: its rows are the page's lines."""


def pdf_tables(raw):
    """A PDF's tables. A ruled table is read cell by cell (pdfplumber); where only the header is ruled, each word goes to
    the column it stands under, by the header's cells, and each line of the page is a row (rows are joined into items
    later, by their numbers). Each row is [(column, column + 1, text)]."""
    import pdfplumber
    out, cols, loose, header, lcols = [], None, [], None, None

    def flush():
        # (a loose table ends where a page's header sets other columns: a list whose tables differ, each read by its own)
        if loose:
            head = [(i, i + 1, t) for i, t in enumerate(["Наименование", "Код ТН ВЭД", "Документ", "Примечание"][:len(lcols)])]
            out.append(Loose([head] + loose))
            loose.clear()

    with pdfplumber.open(io.BytesIO(raw)) as pdf:
        for pg in pdf.pages:
            ruled, heads = False, []
            for t in pg.find_tables():
                rows = t.extract()
                text = " ".join(c or "" for r in rows[:4] for c in r)
                if not re.search(r"Код|Наименование|ТН ВЭД", text):
                    # (a page's table that goes on from the last one, with its columns and no header of its own)
                    if header and rows and len(rows[0]) == len(header):
                        out.append([[(i, i + 1, (c or "").strip()) for i, c in enumerate(header)]] + [[(i, i + 1, (c or "").strip()) for i, c in enumerate(r)] for r in rows])
                        ruled = True
                    continue
                if len(rows) >= 3:
                    header = next((r for r in rows[:4] if re.search(r"Код|ТН ВЭД", " ".join(c or "" for c in r))), rows[0])
                    out.append([[(i, i + 1, (c or "").strip()) for i, c in enumerate(r)] for r in rows])
                    ruled = True
                else:
                    heads.append((t.bbox, [(c[0], c[2]) for c in t.rows[0].cells if c]))
            if ruled or not (cols or heads):
                continue
            # (the page in bands: above its first header, the last page's table going on (on a list's first page, its
            # title: no columns yet); under each header, that header's table, to the next)
            heads.sort(key=lambda h: h[0][1])
            bands = [(0, heads[0][0][1] if heads else pg.height, cols)]
            bands += [(b[3], heads[i + 1][0][1] if i + 1 < len(heads) else pg.height, c) for i, (b, c) in enumerate(heads)]
            words = pg.extract_words(keep_blank_chars=False)
            for top, bottom, cs in bands:
                if not cs:
                    continue
                if lcols and (len(cs) != len(lcols) or any(abs(x[0] - y[0]) > 4 for x, y in zip(cs, lcols))):
                    flush()
                cols = cs
                lines = {}
                for w in words:
                    if top + 1 < w["top"] < bottom - 1:
                        lines.setdefault(round(w["top"] / 3), []).append(w)
                for key in sorted(lines):
                    # (a page's number, above its first header, is no row: "12" would read as a chapter)
                    if top == 0 and re.fullmatch(r"\d{1,3}", " ".join(w["text"] for w in lines[key]).strip()):
                        continue
                    cells = [""] * len(cols)
                    for w in sorted(lines[key], key=lambda w: w["x0"]):
                        x = (w["x0"] + w["x1"]) / 2
                        i = min(range(len(cols)), key=lambda i: 0 if cols[i][0] <= x <= cols[i][1] else min(abs(x - cols[i][0]), abs(x - cols[i][1])))
                        cells[i] = (cells[i] + " " + w["text"]).strip()
                    loose.append([(i, i + 1, c) for i, c in enumerate(cells)])
                    lcols = cols
    flush()
    return out


def files_of(page, cache):
    """An act's files: those on its page on the portal (docs.eaeunion.org), in the page's order; or, for an act the portal
    can't be found to hold, the Commission's own file of it, linked from the regulation's page on eec.eaeunion.org."""
    if page.startswith("https://eec.eaeunion.org/"):
        return [page]
    return [official.EAEU + f for f in official.eaeu_files(page, cache)[1]]


def lines_of(page, cache):
    """An act's text, line by line."""
    if page.startswith("https://eec.eaeunion.org/"):
        return official.pdf_lines(official._get(page, cache))
    return official.eaeu_text(page, cache)[0]


def tables(page, cache):
    """The act's tables, from its files in the page's order: the Word files where it has them, else its PDFs."""
    files = files_of(page, cache)
    words = [f for f in files if f.lower().endswith((".docx", ".doc", ".zip"))]
    out = []
    for f in (words or [f for f in files if f.lower().endswith(".pdf")]):
        raw = official._get(f, cache)
        ext = f.rsplit(".", 1)[-1].lower()
        if ext == "zip":
            with zipfile.ZipFile(io.BytesIO(raw)) as z:
                for name in sorted(n for n in z.namelist() if n.lower().endswith((".docx", ".doc"))):
                    out += docx_tables(z.read(name)) if name.lower().endswith(".docx") else doc_tables(z.read(name))
        elif ext == "docx":
            out += docx_tables(raw)
        elif ext == "doc":
            out += doc_tables(raw)
        elif ext == "pdf":
            out += pdf_tables(raw)
    return out


def doc_of(text):
    t = text.lower()
    # ("сертификат соответствия", "декларация о соответствии"; the 2012 lists write the form: "Сертификация", "Декларирование")
    cert, decl = "сертифик" in t, bool(re.search(r"декларац|декларир", t))
    if not cert and not decl:
        # (a state registration certificate: Rospotrebnadzor's, the requirement of state registration; a mineral
        # fertiliser's registration certificate, ТР ЕАЭС 039/2016; oil's passport, ТР ЕАЭС 045/2017)
        if re.search(r"свидетельств\w* о государственной\s+регистрации", t):
            return "sgr"
        if re.search(r"свидетельств\w* о регистрации", t):
            return "registration"
        if re.search(r"\bпаспорт", t):
            return "passport"
    return "either" if cert and decl else "certificate" if cert else "declaration" if decl else None


def codes_of(text):
    """The codes in a cell: [(code, part)], "из" marking a code the row covers only in part."""
    out = []
    # (a PDF's text may set a code's first digit apart, "из 8 428 10": no code of ТН ВЭД starts with one digit)
    # (or its heading in two halves, "из 84 28 90 900 0")
    text = re.sub(r"(?<![\d/.])(\d) (\d{3})(?=\s|$)", r"\1\2", text.replace("\xa0", " "))
    text = re.sub(r"(?<![\d/.])(\d{2}) (\d{2})(?= \d{2} \d{3}\b)", r"\1\2", text)
    alone = re.fullmatch(r"\s*(из\s+)?\d{2}\s*", text)
    for m in CODE.finditer(text):
        c = m.group(2).replace(" ", "")
        # (a chapter alone is a code only as "из 39" or a cell of its own: else it is a broken code's piece)
        if len(c) == 2 and not (m.group(1) or alone):
            continue
        if len(c) in (2, 4, 6, 8, 9, 10):
            out.append((c, bool(m.group(1))))
    return out


# (a product's line that runs on to the next: it ends on a comma, a hyphen or a word that joins, "шкафы, электросушилки
# для" / "фруктов, овощей…"; or the next opens with a bracket or such a word, "осветительное оборудование" / "(лампы)",
# "светильники, углубляемые" / "в грунт")
JOINS = r"и|или|а также|для|с|со|из|в|во|на|по|к|от|без|при|под|над|кроме"
RUNS_ON = re.compile(rf"(?:[,\-–]|\b(?:{JOINS}))$")
GOES_ON = re.compile(rf"^(?:\(|(?:{JOINS})\b)")


def groups(tbls, reg, act):
    """The rows of a list's tables as groups {code, part, doc, regs, act, pos, name}: a table's header found across up to
    three rows (a header cell may span two); a row with no document of its own takes the one its item's row names, across
    a page's break. `name` is the products as the list's row names them, under its item's heading: the item's words (its
    number aside), then the row's own, where the item has rows of its own (ТР ТС 025/2012: "1. Мебель … по
    эксплуатационному назначению" over "мебель для административных помещений", each with its codes and document; ТР ТС
    004/2011: "1. Электрические аппараты …:" over "16) оборудование световое …:" over "светильники общего назначения").
    It is what a code the list names covers, and what the declarant answers for its goods; a row never takes the words
    of the rows above it (by-hand review, 30 November: office desks were asked a certificate, the rows' names run on
    from "мебель лабораторная" through every row of the item, and the fittings read as kitchen appliances)."""
    out, doc, pos = [], None, None
    words = lambda s: re.sub(r"\s+", " ", re.sub(r"^\s*\d{1,3}\.(?!\d)\s*", "", s)).strip()
    numbered = lambda s: re.match(r"^\s*(\d{1,3})\.(?!\d)", s)
    for rows in tbls:
        head = next((i for i, r in enumerate(rows[:8]) if any(re.search(r"Код|ТН\s*ВЭД", c[2]) for c in r)), None)
        if head is None:
            continue
        # (the header's second row, where it has one: no code in it, no item's number)
        nxt = rows[head + 1] if head + 1 < len(rows) else []
        extra = not isinstance(rows, Loose) and nxt and not codes_of(" ".join(c[2] for c in nxt)) and not re.match(r"^\s*\d{1,3}\.", " ".join(c[2] for c in nxt))
        band = [c for r in rows[max(0, head - 1):head + 1] + ([nxt] if extra else []) for c in r if c[2]]
        cc = next((c for c in band if re.search(r"ТН\s*ВЭД|Код", c[2])), None)
        dc = next((c for c in band if re.search(r"[Дд]окумент|[Фф]орм[аы]", c[2]) and not (c[0] < cc[1] and c[1] > cc[0])), None)
        if cc is None or dc is None:
            continue
        under = lambda r, h: " ".join(x for a, b, x in r if a < h[1] and b > h[0] and x)
        # (the words left of the code; or an item's numbered cell that reaches over the code's column, "1. Порох …")
        first = lambda r: next((x for a, b, x in r if x and b <= cc[0]), "") or next((x for a, b, x in r if x and a == 0 and numbered(x)), "")
        # (an item's heading set across the whole row, over the item's own rows: "1. Мебель бытовая …", the row's one text)
        spanning = lambda r: first(r) if numbered(first(r)) and len([x for _, _, x in r if x]) == 1 and first(r) == next(x for _, _, x in r if x) and r[0][1] > cc[0] else ""
        body = rows[head + 2 if extra else head + 1:]
        if isinstance(rows, Loose):
            # (lines of a page: each code takes the document written nearest to it, within its item, a line or two away;
            # its name is the item's heading and its "N)" group's, each to the colon that ends it, then the product's
            # lines: a product starts on a line after its codes, or after a line that doesn't run on)
            events = [(i, doc_of(under(r, dc))) for i, r in enumerate(body) if doc_of(under(r, dc))]
            item, top, group, prod, coded = None, "", "", "", False
            for i, r in enumerate(body):
                t, cs = first(r).strip(), codes_of(under(r, cc))
                w = words(t)
                if numbered(t):
                    item, top, group, prod, coded = int(numbered(t).group(1)), w, "", "", False
                elif re.match(r"^\d{1,3}\)", t):
                    group, prod, coded = re.sub(r"\s+", " ", t), "", False
                elif w and prod:
                    prod = f"{prod} {w}" if RUNS_ON.search(prod) or GOES_ON.match(w) else w
                elif w and group and not group.endswith(":") and not coded:
                    group = f"{group} {w}"
                elif w and not group and top and not top.endswith(":") and not coded:
                    top = f"{top} {w}"
                elif w:
                    prod = w
                coded = coded or bool(cs)
                name = " ".join(x for x in (top, group, prod) if x)
                for c, part in cs:
                    near = min(events, key=lambda e: (abs(e[0] - i), e[0] > i), default=None)
                    if near:
                        out.append({"code": c, "part": part, "doc": near[1], "regs": [reg], "act": act, "pos": item, "name": name})
            continue
        top, own, coded = "", "", False
        for r in body:
            # (the columns' numbers "1 2 3 4", or a page's: no row. A row of codes alone, all digits too, is the row above
            # going on over a page's break, its name and document cells left empty: ТР ТС 004/2011, "светильники общего
            # назначения", 9405 29 001 9 to 9405 49 003 9 on the next page; manual run, RA-110)
            if re.fullmatch(r"[\d\s]*", " ".join(x for _, _, x in r)) and not codes_of(under(r, cc)):
                continue
            span = spanning(r)
            if span:
                pos, doc, top, own, coded = int(numbered(span).group(1)), None, words(span), "", False
                continue
            t = first(r).strip()
            if numbered(t):
                pos, doc, top, own, coded = int(numbered(t).group(1)), None, words(t), "", False
            elif words(t):
                # (a row of its own under the item, once the row above gave its codes; else the same row's words going on)
                own, coded = (words(t), False) if coded or not own else (f"{own} {words(t)}", False)
            name = f"{top} {own}".strip()
            d = doc_of(under(r, dc))
            if d:
                doc = d
            for c, part in codes_of(under(r, cc)):
                coded = True
                if doc:
                    out.append({"code": c, "part": part, "doc": doc, "regs": [reg], "act": act, "pos": pos, "name": name})
    return out


# Each technical regulation's list in force, by the decision that approved it, and the decisions that amended it since,
# in the order adopted (Решения Коллегии ЕЭК; docs.eaeunion.org pages)
LISTS = [
    ("001/2011", ("/documents/429/8084/", "Решение Коллегии ЕЭК от 06.05.2024 № 46"), []),
    ("002/2011", ("/documents/429/8086/", "Решение Коллегии ЕЭК от 06.05.2024 № 48"), []),
    ("003/2011", ("/documents/429/8085/", "Решение Коллегии ЕЭК от 06.05.2024 № 47"), []),
    # (004's and 020's lists restated in full in 2023, under the order of bringing in goods of Council Decision No. 130 of
    # 2021: each list as restated, the amendments before it spent)
    ("004/2011", ("/documents/414/7301/", "Решение Коллегии ЕЭК от 24.04.2013 № 91 (в ред. Решения Коллегии ЕЭК от 14.03.2023 № 29)"), []),
    ("005/2011", ("/documents/251/1146/", "Решение Коллегии ЕЭК от 19.03.2013 № 47"), [("/documents/254/8762/", "Решение Коллегии ЕЭК от 06.03.2014 № 35")]),
    # (the portal's page of this decision isn't found: the Commission's own file of it, from the regulation's page on
    # eec.eaeunion.org, "Перечень продукции с кодами ТН ВЭД")
    ("006/2011", ("https://eec.eaeunion.org/upload/medialibrary/e41/P_30.pdf", "Решение Коллегии ЕЭК от 19.04.2012 № 30"), []),
    ("007/2011", ("/documents/251/9400/", "Решение Коллегии ЕЭК от 05.03.2013 № 28"), [("/documents/251/9432/", "Решение Коллегии ЕЭК от 14.05.2013 № 104"),
                                                                                   ("/documents/292/1791/", "Решение Коллегии ЕЭК от 01.09.2015 № 109"),
                                                                                   ("/documents/305/2605/", "Решение Коллегии ЕЭК от 15.11.2016 № 149"),
                                                                                   ("/documents/315/2971/", "Решение Коллегии ЕЭК от 16.05.2017 № 54"),
                                                                                   ("/documents/335/4893/", "Решение Коллегии ЕЭК от 24.12.2019 № 235")]),
    ("008/2011", ("/documents/446/10145/", "Решение Коллегии ЕЭК от 26.08.2025 № 76"), []),
    ("009/2011", ("/documents/251/1083/", "Решение Коллегии ЕЭК от 31.01.2013 № 12"), [("/docs/ru-ru/0043735/clcd_26062013_140", "Решение Коллегии ЕЭК от 25.06.2013 № 140"), ("/documents/254/8668/", "Решение Коллегии ЕЭК от 25.08.2014 № 145")]),
    ("010/2011", ("/documents/253/3433/", "Решение Коллегии ЕЭК от 16.01.2018 № 6"), [("/documents/335/4809/", "Решение Коллегии ЕЭК от 26.11.2019 № 203"), ("/documents/379/6235/", "Решение Коллегии ЕЭК от 23.11.2021 № 151")]),
    ("011/2011", ("/documents/251/9473/", "Решение Коллегии ЕЭК от 19.03.2013 № 44"), []),
    ("013/2011", ("/documents/277/1170/", "Решение Коллегии ЕЭК от 25.12.2012 № 298"), [("/docs/ru-ru/0043931/clcd_11062014_88", "Решение Коллегии ЕЭК от 10.06.2014 № 88")]),
    ("015/2011", ("/documents/254/298/", "Решение Коллегии ЕЭК от 11.02.2014 № 20"), []),
    ("016/2011", ("/documents/251/1154/", "Решение Коллегии ЕЭК от 24.04.2013 № 92"), [("/docs/ru-ru/0043735/clcd_26062013_140", "Решение Коллегии ЕЭК от 25.06.2013 № 140"),
                                                                                   ("/documents/254/8482/", "Решение Коллегии ЕЭК от 23.09.2014 № 175"),
                                                                                   ("/documents/254/8449/", "Решение Коллегии ЕЭК от 02.12.2014 № 214"),
                                                                                   ("/docs/ru-ru/0143544/clcd_03122014_215", "Решение Коллегии ЕЭК от 02.12.2014 № 215"),
                                                                                   ("/documents/292/1791/", "Решение Коллегии ЕЭК от 01.09.2015 № 109"),
                                                                                   ("/documents/315/2971/", "Решение Коллегии ЕЭК от 16.05.2017 № 54")]),
    ("017/2011", ("/documents/251/195/", "Решение Коллегии ЕЭК от 15.10.2013 № 228"), [("/documents/292/1791/", "Решение Коллегии ЕЭК от 01.09.2015 № 109"), ("/documents/399/6965/", "Решение Коллегии ЕЭК от 04.10.2022 № 136")]),
    ("018/2011", ("/documents/292/1711/", "Решение Коллегии ЕЭК от 14.07.2015 № 77"), [("/documents/315/2858/", "Решение Коллегии ЕЭК от 21.03.2017 № 30")]),
    ("019/2011", ("/documents/277/1185/", "Решение Коллегии ЕЭК от 13.06.2012 № 79"), [("/docs/ru-ru/0043735/clcd_26062013_140", "Решение Коллегии ЕЭК от 25.06.2013 № 140"),
                                                                                   ("/docs/ru-ru/0143544/clcd_03122014_215", "Решение Коллегии ЕЭК от 02.12.2014 № 215"),
                                                                                   ("/documents/315/2858/", "Решение Коллегии ЕЭК от 21.03.2017 № 30"),
                                                                                   ("/documents/335/4820/", "Решение Коллегии ЕЭК от 03.12.2019 № 210"),
                                                                                   ("/documents/379/6304/", "Решение Коллегии ЕЭК от 21.12.2021 № 177")]),
    ("020/2011", ("/docs/ru-ru/01441021/err_17032023", "Решение Коллегии ЕЭК от 16.01.2014 № 2 (в ред. Решения Коллегии ЕЭК от 14.03.2023 № 28)"), []),
    ("023/2011", ("/documents/254/8561/", "Решение Коллегии ЕЭК от 26.05.2014 № 76"), [("/documents/305/2327/", "Решение Коллегии ЕЭК от 07.06.2016 № 70"),
                                                                                   ("/documents/315/2971/", "Решение Коллегии ЕЭК от 16.05.2017 № 54"),
                                                                                   ("/documents/379/6251/", "Решение Коллегии ЕЭК от 29.11.2021 № 159")]),
    ("024/2011", ("/documents/429/8050/", "Решение Коллегии ЕЭК от 16.04.2024 № 39"), []),
    ("025/2012", ("/documents/254/207/", "Решение Коллегии ЕЭК от 18.03.2014 № 44"), [("/documents/292/1791/", "Решение Коллегии ЕЭК от 01.09.2015 № 109"),
                                                                                   ("/documents/315/2971/", "Решение Коллегии ЕЭК от 16.05.2017 № 54"),
                                                                                   ("/documents/379/6341/", "Решение Коллегии ЕЭК от 28.12.2021 № 191")]),
    ("027/2012", ("/documents/253/3911/", "Решение Коллегии ЕЭК от 16.10.2018 № 166"), [("/documents/379/6269/", "Решение Коллегии ЕЭК от 29.11.2021 № 164")]),
    ("028/2012", ("/documents/254/8634/", "Решение Коллегии ЕЭК от 13.05.2014 № 70"), []),
    ("029/2012", ("/documents/335/4722/", "Решение Коллегии ЕЭК от 08.10.2019 № 172"), [("/documents/379/6292/", "Решение Коллегии ЕЭК от 14.12.2021 № 175")]),
    ("030/2012", ("/documents/254/315/", "Решение Коллегии ЕЭК от 06.03.2014 № 37"), []),
    ("031/2012", ("/documents/414/7635/", "Решение Коллегии ЕЭК от 05.09.2023 № 136"), []),
    ("032/2013", ("/documents/335/4165/", "Решение Коллегии ЕЭК от 22.01.2019 № 12"), [("/documents/379/6271/", "Решение Коллегии ЕЭК от 29.11.2021 № 165"),
                                                                                    ("/documents/399/6457/", "Решение Коллегии ЕЭК от 01.03.2022 № 34")]),
    ("033/2013", ("/documents/414/7821/", "Решение Коллегии ЕЭК от 05.12.2023 № 170"), []),
    ("034/2013", ("/documents/399/6969/", "Решение Коллегии ЕЭК от 04.10.2022 № 140"), []),
    ("035/2014", ("/documents/305/2322/", "Решение Коллегии ЕЭК от 07.06.2016 № 66"), []),
    ("036/2016", ("/documents/399/6724/", "Решение Коллегии ЕЭК от 14.06.2022 № 91"), []),
    ("037/2016", ("/documents/253/3910/", "Решение Коллегии ЕЭК от 16.10.2018 № 167"), [("/documents/379/6309/", "Решение Коллегии ЕЭК от 21.12.2021 № 180")]),
    ("038/2016", ("/documents/335/4126/", "Решение Коллегии ЕЭК от 15.01.2019 № 3"), [("/documents/379/6341/", "Решение Коллегии ЕЭК от 28.12.2021 № 191")]),
    ("039/2016", ("/documents/253/3830/", "Решение Коллегии ЕЭК от 21.08.2018 № 133"), []),
    ("040/2016", ("/documents/414/7404/", "Решение Коллегии ЕЭК от 11.05.2023 № 58"), []),
    ("042/2017", ("/documents/253/3706/", "Решение Коллегии ЕЭК от 29.05.2018 № 91"), []),
    ("043/2017", ("/documents/335/4720/", "Решение Коллегии ЕЭК от 08.10.2019 № 170"), [("/documents/379/6340/", "Решение Коллегии ЕЭК от 28.12.2021 № 190")]),
    ("044/2017", ("/documents/253/3638/", "Решение Коллегии ЕЭК от 10.05.2018 № 75"), []),
    ("045/2017", ("/documents/335/4487/", "Решение Коллегии ЕЭК от 18.06.2019 № 101"), []),
    ("046/2018", ("/documents/399/6357/", "Решение Коллегии ЕЭК от 11.01.2022 № 6"), []),
    ("048/2019", ("/documents/399/6419/", "Решение Коллегии ЕЭК от 08.02.2022 № 23"), []),
    ("050/2021", ("/documents/429/8014/", "Решение Коллегии ЕЭК от 26.03.2024 № 29"), []),
    ("051/2021", ("/documents/429/9770/", "Решение Коллегии ЕЭК от 23.12.2024 № 146"), []),
    ("052/2021", ("/documents/429/8083/", "Решение Коллегии ЕЭК от 06.05.2024 № 45"), []),
]


def amend(gs, lines, reg, act, warn):
    """Applies an act amending a list, as it reads: in item N (or wherever the code stands), codes replaced ("слова «из X»
    заменить словами «из Y»", "код «X» заменить кодом «Y»"), added ("в графе 2 дополнить кодом «X»"), struck ("слова «X»
    исключить"), a document changed ("в графе 3 слова «…» заменить словами «…»"), items added ("Дополнить пунктами …
    следующего содержания: «N. | … | codes | document | …»")."""
    text = re.sub(r"\s+", " ", " ".join(lines))
    text = text[:text.find("_____")] if "ИЗМЕНЕНИЯ," in text[:400] and "_____" in text else text
    cut = lambda c: [x for x, _ in codes_of(c)]
    # (the items a clause names: "в позиции 5", "в позициях 48, 64 и 88")
    items = lambda t: (lambda m: [int(x) for x in re.findall(r"\d{1,3}", m.group(1))] if m else [])(re.search(r"(?:^|\s)(?:[Вв] )?(?:[Пп]ункт(?:е|ах)?|[Пп]озици(?:и|ях|я)) (\d{1,3}(?:(?:,\s*|\s+и\s+)\d{1,3})*)\b", t))
    clauses = []
    for top in re.split(r"\s(?=\d{1,2}\. (?:В |Пункт|Позици|Дополнить|Наименование|Примечани|Внести))", text):
        # (a clause's lettered parts, and within one the items it changes in turn: "…; в позиции 7: …; в позиции 12 …")
        parts = [q for x in re.split(r"\s(?=[а-я]\) )", top) for q in re.split(r";\s(?=[Вв] (?:позици|пункт))", x)]
        head = items(parts[0])
        clauses += [(pos, x) for x in parts for pos in (items(x) or head or [None])]
    # (only text of codes is a code added: "дополнить словами «(ТР ТС 019/2011)»" names the list)
    coded = lambda q: bool(codes_of(q)) and len(re.sub(r"(из\s+)?\d[\d\s]*|[,;]|ТН ВЭД (ЕАЭС|ТС)", "", q).strip()) < 3
    for pos, clause in clauses:
        scope = lambda g: g["regs"] == [reg] and (pos is None or g.get("pos") == pos)
        for old, new in re.findall(r"(?:слова|коды?) «([^»]+)»(?: ТН ВЭД (?:ЕАЭС|ТС))? заменить (?:словами|код(?:ом|ами)) «([^»]+)»", clause):
            olds, news = codes_of(old), codes_of(new)
            if not olds:
                continue
            hit = [g for g in gs if scope(g) and g["code"] in [c for c, _ in olds]]
            if not hit:
                warn.append(f"ТР {reg} · {act}: «{old}» not in the list" + (f" (item {pos})" if pos else ""))
                continue
            for h in {(g["pos"], g["doc"], g.get("name", "")) for g in hit}:
                gs[:] = [g for g in gs if not (scope(g) and g["code"] in [c for c, _ in olds] and (g["pos"], g["doc"], g.get("name", "")) == h)]
                gs += [{"code": c, "part": part, "doc": h[1], "regs": [reg], "act": act, "pos": h[0], "name": h[2]} for c, part in news]
        for m2 in re.finditer(r"(?:в графе 2 )?дополнить(?: в графе 2)? (?:кодом|кодами|словами) «([^»]+)»", clause):
            if not coded(m2.group(1)):
                continue
            if pos is None:
                warn.append(f"ТР {reg} · {act}: codes «{m2.group(1)}» added, but to which item not read"); continue
            docs = {g["doc"] for g in gs if scope(g)}
            if not docs:
                warn.append(f"ТР {reg} · {act}: item {pos} not in the list"); continue
            named = next((g.get("name") for g in gs if scope(g) and g.get("name")), "")
            gs += [{"code": c, "part": part, "doc": sorted(docs)[0], "regs": [reg], "act": act, "pos": pos, "name": named} for c, part in codes_of(m2.group(1))]
        for m2 in re.finditer(r"(?:в графе 2 )?(?:слова|коды?) ((?:«[^»]+»(?:,| и)? ?)+)(?:ТН ВЭД (?:ЕАЭС|ТС) )?исключить", clause):
            drop = [c for q in re.findall(r"«([^»]+)»", m2.group(1)) for c in cut(q)]
            gs[:] = [g for g in gs if not (scope(g) and g["code"] in drop)]
        for a, b in re.findall(r"в графе 3 слова «([^»]+)» заменить словами «([^»]+)»", clause):
            for g in gs:
                if scope(g) and pos is not None and doc_of(a) == g["doc"]:
                    g["doc"] = doc_of(b) or g["doc"]
        for m2 in re.finditer(r"[Дд]ополнить (?:пункт(?:ом|ами)|позици(?:ей|ями))[^«]*?следующего содержания: «(.+?)»\s*(?:[;.]|$)", clause):
            for row in re.split(r"(?=\b\d{1,3}\. \|)", m2.group(1)):
                cells = [c.strip() for c in row.split("|")]
                n = re.match(r"(\d{1,3})\.", cells[0])
                code_cells = [c for c in cells if codes_of(c) and len(re.sub(r"(из\s+)?\d[\d\s]*", "", c).strip()) < 3]
                doc = next((doc_of(c) for c in cells if doc_of(c)), None)
                # (the item's products: its first cell that is neither its number, a code nor its document)
                named = next((re.sub(r"^\d{1,3}\.\s*", "", c).strip() for c in cells if c and c not in code_cells and not doc_of(c) and re.sub(r"^\d{1,3}\.\s*", "", c).strip()), "")
                if code_cells and doc:
                    gs += [{"code": c, "part": part, "doc": doc, "regs": [reg], "act": act, "pos": int(n.group(1)) if n else None, "name": named}
                           for cell in code_cells for c, part in codes_of(cell)]
    return gs


def text_groups(lines, reg, act):
    """A list whose items the file sets as paragraphs under its table's header (no rows of their own): from the header's
    column numbers ("1 | 2 | 3 | 4") to its notes, each code takes the document written nearest to it."""
    start = next((i for i, l in enumerate(lines) if re.fullmatch(r"1 \| 2 \| 3( \| 4)?", l.strip())), None)
    if start is None:
        return []
    body = []
    for l in lines[start + 1:]:
        if re.match(r"^(Примечани|ЕВРАЗИЙСКАЯ|_{3,})", l.strip()):
            break
        body.append(l)
    events = [(i, doc_of(l)) for i, l in enumerate(body) if doc_of(l)]
    out = []
    for i, l in enumerate(body):
        for c, part in codes_of(l):
            near = min(events, key=lambda e: (abs(e[0] - i), e[0] > i), default=None)
            if near:
                out.append({"code": c, "part": part, "doc": near[1], "regs": [reg], "act": act, "pos": None})
    # (one code named for two kinds of the goods, a certificate for one and a declaration for the other, as the
    # attractions' list does by risk class: both stand)
    for i, l in enumerate(body):
        if doc_of(l) and not codes_of(l) and out:
            for c in {g["code"] for g in out}:
                if not any(g["code"] == c and g["doc"] == doc_of(l) for g in out):
                    out.append({"code": c, "part": False, "doc": doc_of(l), "regs": [reg], "act": act, "pos": None})
    return out


def heading_groups(lines, reg, act):
    """A list that names its form in a heading over each table ("Пиротехнические изделия, подлежащие обязательной
    сертификации" / "… обязательному декларированию") and its codes once for the whole table, beside its items (ТР ТС
    006/2011, Decision No. 30 of 2012): each item of the table under each of its codes, with the heading's form. An item
    starts with a capital letter (its "— " kinds and the lines that run on don't); its name is its words up to ", в том
    числе" or the colon."""
    out, sec = [], None
    def close():
        if sec and sec["codes"]:
            for pos, item in enumerate(sec["items"], 1):
                name = re.split(r",\s*в том\s+числе|:", re.sub(r"\s+", " ", item))[0].strip(" ,;")
                for c, part in sec["codes"]:
                    out.append({"code": c, "part": part, "doc": sec["doc"], "regs": [reg], "act": act, "pos": pos, "name": name})
    for l in lines:
        t = l.strip()
        if re.search(r"подлежащ\w*\s+обязательн", t) and doc_of(t):
            close()
            sec = {"doc": doc_of(t), "codes": [], "items": []}
            continue
        if sec is None:
            continue
        # (the table's header, set again over a page: not an item)
        if re.search(r"ТН ВЭД|п/п|Перечень", t):
            continue
        for c in codes_of(t):
            if c not in sec["codes"]:
                sec["codes"].append(c)
        # (the line without its codes and the items' numbers the layout sets in it)
        w = re.sub(r"\s+", " ", re.sub(r"(?<!\S)\d{1,2}(?!\S)", " ", CODE.sub(" ", t))).strip()
        if not w:
            continue
        if re.match(r"^[А-ЯЁ]", w):
            sec["items"].append(w)
        elif sec["items"] and not w.startswith("—") and not re.search(r",\s*в том\s+числе|:", sec["items"][-1]):
            # (a compound split at its hyphen, "учебно-" / "имитационные", joined whole)
            sec["items"][-1] += ("" if sec["items"][-1].endswith("-") else " ") + w
    close()
    return out


MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"]


def approved_by(act):
    """The decision that approved a list, as an amending act names it: "от 24 апреля 2013 г. № 91"."""
    d = re.search(r"от (\d{2})\.(\d{2})\.(\d{4}) № (\d+)", act)
    return f"от {int(d.group(1))} {MONTHS[int(d.group(2)) - 1]} {d.group(3)} г. № {d.group(4)}" if d else None


def own_part(lines, reg, act):
    """An act amending several lists at once ("О внесении изменений в некоторые решения Коллегии…", the ТН ВЭД's new
    editions): only its sections about this list. Each section opens on the list it changes, by the decision that
    approved it ("1. В Решении Коллегии … от 24 апреля 2013 г. № 91 …") or by its regulation ("6. В пунктах 1, 3 и 7
    перечня … (ТР ТС 007/2011)"): the first list of LISTS its opening words name (another act cited in passing isn't
    one). A section naming none of them changes something else (such acts amend the tariff, the benefits and the bodies'
    lists in the same annex) and is no list's; nor is the act's own preamble. An act about one list is read whole."""
    text = re.sub(r"\s+", " ", " ".join(lines))
    known = {r: r for r, _, _ in LISTS} | {approved_by(n): r for r, (_, n), _ in LISTS if approved_by(n)}
    target = re.compile("|".join(re.escape(k) for k in sorted(known, key=len, reverse=True)))
    secs = []
    for i, sec in enumerate(re.split(r"\s(?=\d{1,2}\. В )", text)):
        m = target.search(sec[:700]) if i else None
        secs.append([known[m.group(0)] if m else None, [sec]])
    if len({a for a, _ in secs if a}) <= 1:
        return lines
    return [" ".join(" ".join(parts) for a, parts in secs if a == reg)]


def amendment_lines(page, cache):
    """An amending act's text: its annex of changes from the Word file where the portal has one (a PDF's digits may be
    set apart wrongly, and the same changes would be read twice), else every file's text."""
    _, files = official.eaeu_files(page, cache)
    words = [f for f in files if f.lower().endswith((".docx", ".zip"))]
    if not words:
        return official.eaeu_text(page, cache)[0]
    out = []
    for f in words:
        raw = official._get(official.EAEU + f, cache)
        out += official.zip_lines(raw) if f.lower().endswith(".zip") else official.docx_lines(raw)
    return out


def read(cache=None):
    """Every list in force: its groups, and what could not be applied."""
    gs, warn, acts = [], [], []
    for reg, (page, name), amendments in LISTS:
        mine = groups(tables(page, cache), reg, name) or text_groups(lines_of(page, cache), reg, name) or heading_groups(lines_of(page, cache), reg, name)
        if not mine:
            warn.append(f"ТР {reg}: no rows read from {name}")
        for apage, aname in amendments:
            mine = amend(mine, own_part(amendment_lines(apage, cache), reg, name), reg, aname, warn)
        gs += mine
        acts.append({"reg": reg, "act": name, "amendedBy": [n for _, n in amendments], "rows": len(mine)})
        print(f"  ТР {reg}: {len(mine)} codes", file=sys.stderr, flush=True)
    return gs, warn, acts


if __name__ == "__main__":
    out = sys.argv[1]
    cache = sys.argv[2] if len(sys.argv) > 2 else None
    gs, warn, acts = read(cache)
    json.dump({"groups": gs, "acts": acts}, open(out, "w", encoding="utf-8"), ensure_ascii=False)
    for a in acts:
        print(f"  ТР {a['reg']}: {a['rows']:4d} codes · {a['act']}" + (f" (изм. {', '.join(a['amendedBy'])})" if a["amendedBy"] else ""))
    for w in warn:
        print("  !", w)
    print(len(gs), "codes from", len(acts), "lists")
