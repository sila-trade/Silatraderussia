"""Read Sila's regulatory corpus from the official sources only (docs/adr/0025; the owner, 23 November 2026):

- Russia's federal acts (codes, federal laws, the President's and the Government's acts): the official internet portal
  of legal information (pravo.gov.ru), its service of the acts' texts with their amendments (actual.pravo.gov.ru), in
  the wording in force; its data service listens on port 8000. Where HTTPS_PROXY is set (a machine outside Russia, whose
  egress goes through a proxy), it is reached through that proxy as a tunnel; in Russia, directly.
- Russia's acts the data service doesn't carry (a ministry's order registered by the Ministry of Justice, an
  international treaty in force for Russia): the official internet portal of legal information's publication service
  (publication.pravo.gov.ru), the act's file as officially published, by its electronic publication number.
- The EAEU's acts (the Treaty, the Customs Code, the decisions of the Commission and of the Customs Union Commission,
  the technical regulations): the EAEU's legal portal (docs.eaeunion.org), each act's official file as adopted, with the
  acts that amend it as the portal lists them.

Nothing here reads a commercial publisher's copy.
"""
import hashlib, html, io, json, os, re, time, urllib.parse, urllib.request, http.client

UA = "Mozilla/5.0 (X11; Linux x86_64) Chrome/124.0 Sila-corpus"
PRAVO_HOST, PRAVO_PORT, PRAVO_BASE = "actual.pravo.gov.ru", 8000, "/api/ebpi/"
EAEU = "https://docs.eaeunion.org"
PUB = "http://publication.pravo.gov.ru"


def _cached(cache, key, fetch):
    path = os.path.join(cache, hashlib.sha1(key.encode()).hexdigest()[:20]) if cache else None
    if path and os.path.exists(path):
        return open(path, "rb").read()
    data = fetch()
    if path:
        os.makedirs(cache, exist_ok=True)
        open(path, "wb").write(data)
    return data


def _retry(f, tries=6):
    for k in range(tries):
        try:
            return f()
        except Exception:  # noqa: BLE001
            if k == tries - 1:
                raise
            time.sleep(2 + 3 * k)


# ---------------------------------------------------------------- pravo.gov.ru: Russia's acts in the wording in force

def _pravo_get(path):
    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    def go():
        if proxy:
            p = urllib.parse.urlparse(proxy)
            c = http.client.HTTPConnection(p.hostname, p.port, timeout=180)
            c.set_tunnel(PRAVO_HOST, PRAVO_PORT)
        else:
            c = http.client.HTTPConnection(PRAVO_HOST, PRAVO_PORT, timeout=180)
        c.request("GET", PRAVO_BASE + path, headers={"User-Agent": UA, "Accept": "application/json"})
        r = c.getresponse()
        body = r.read()
        c.close()
        if r.status != 200:
            raise RuntimeError(f"pravo.gov.ru: HTTP {r.status}")
        return body
    return _retry(go)


def _pravo_json(path, cache):
    return json.loads(_cached(cache, "pravo:" + path, lambda: _pravo_get(path)).decode("utf-8"))


def _norm_num(n):
    """An act's number as the portal prints it, compared without its spaces and with the Roman I of the 1992–1993 laws
    ("2300-I") as the 1 the citations write."""
    return re.sub(r"\s+", "", n or "").replace("I", "1").replace("И", "и").lower()


def pravo_find(number, date, cache=None):
    """The act signed on `date` (dd.mm.yyyy) under `number`, as the portal lists it."""
    d = date.split(".")
    q = [{"AttrId": 5, "AttrMode": 0, "DateFrom": d[2] + d[1] + d[0], "DateTo": d[2] + d[1] + d[0]},
         {"AttrId": 999, "AttrMode": 1, "Words": [100, "-date", "20220701", 0, 0]}]
    r = _pravo_json("attrsearch/?bpa=ebpi&q=" + urllib.parse.quote(json.dumps(q, ensure_ascii=False)), cache)
    hits = [x for x in r.get("docs", []) if _norm_num(x.get("docpass0number")) == _norm_num(number)]
    if len(hits) != 1:
        raise LookupError(f"pravo.gov.ru: {len(hits)} acts numbered {number} of {date}")
    return hits[0]


def pravo_lines(html_text):
    """The act's text, a paragraph to a line. The portal sets the number of an inserted article or point apart as a raised
    figure ("Статья 7<sup>1</sup>"): it is read "7.1", as the citations write it."""
    h = re.sub(r'<span class="W9">(\d+)</span>', r".\1", html_text)
    h = re.sub(r"<(script|style|head)[\s\S]*?</\1>", "", h, flags=re.I)
    t = re.sub(r"<br\s*/?>|</p>|</h\d>|</li>|</tr>|</div>|</td>", "\n", h, flags=re.I)
    t = html.unescape(re.sub(r"<[^>]+>", "", t)).replace("\xa0", " ")
    return [re.sub(r"[ \t]+", " ", l).strip() for l in t.split("\n") if l.strip()]


def pravo_text(number, date, cache=None):
    """The act's wording in force on the portal: its lines, and where and in which wording it was read."""
    doc = pravo_find(number, date, cache)
    reds = _pravo_json("redactions/?bpa=ebpi&t=" + urllib.parse.quote(json.dumps({"hash": doc["dochash"], "ttl": 0})), cache)
    # (the wording in force with its text; the one the portal marks official, the act as officially published, first.
    # Where amendments followed, the portal's wording with them is its own consolidation, marked as such)
    actual = sorted([r for r in reds.get("redactions", []) if r.get("actual") and r.get("hascontent")], key=lambda r: not r.get("redofficial"))
    if not actual:
        # (the wording in force not yet prepared: the latest the portal has with its text, named as it names it)
        every = _pravo_json("redactions/?bpa=ebpi&t=" + urllib.parse.quote(json.dumps({"hash": doc["dochash"], "ttl": 3})), cache).get("redactions", [])
        actual = sorted([r for r in every if r.get("hascontent") and "не вступившая" not in (r.get("redcaption") or "")], key=lambda r: r.get("reddate") or "", reverse=True)[:1]
    if not actual:
        raise LookupError(f"pravo.gov.ru: no wording with its text for {number} of {date} ({doc.get('docstate')})")
    red = actual[0]
    raw = _cached(cache, f"pravo:redtext:{red['redid']}", lambda: _pravo_get(f"redtext?bpa=ebpi&t={red['redid']}&ttl=0"))
    text = json.loads(raw.decode("utf-8"))["redtext"]
    meta = {
        "url": f"http://actual.pravo.gov.ru/content/content.html#hash={doc['dochash']}",
        "published": doc.get("publications") or [],
        "publication": doc.get("docimagepath") or "",
        "state": doc.get("docstate") or "",
        "wording": red.get("redcaption", "").strip(),
        # (the act's title as the portal prints it: the library's own title for the act is checked against it, L1-06)
        "title": re.sub(r"\s+", " ", doc.get("docnames") or "").strip(),
        # (true: the text as officially published; false: the portal's consolidation of it with its amendments)
        "wordingOfficial": bool(red.get("redofficial")),
        "sha256": hashlib.sha256(text.encode("utf-8")).hexdigest(),
    }
    return pravo_lines(text), meta


# ---------------------------------------------------------------- docs.eaeunion.org: the EAEU's acts

def _get(url, cache):
    # (an address with Cyrillic in its path, as the Commission's site has, sent percent-encoded)
    safe = urllib.parse.quote(url, safe=":/?&=%#+,;@!$'()*~")
    # (the Bank of Russia's site answers a machine outside Russia over plain http only; the file is the same)
    if urllib.parse.urlparse(safe).hostname in ("www.cbr.ru", "cbr.ru"):
        safe = safe.replace("https://", "http://", 1)
    return _cached(cache, url, lambda: _retry(lambda: urllib.request.urlopen(urllib.request.Request(safe, headers={"User-Agent": UA}), timeout=180).read()))


def docx_lines(raw):
    """A Word file's paragraphs and table rows, in the order the document holds them."""
    import docx  # python-docx
    from docx.table import Table
    from docx.text.paragraph import Paragraph
    d = docx.Document(io.BytesIO(raw))
    out = []
    for el in d.element.body.iterchildren():
        tag = el.tag.split("}")[-1]
        if tag == "p":
            t = Paragraph(el, d).text
            out += [x for x in t.split("\n")]
        elif tag == "tbl":
            for row in Table(el, d).rows:
                cells, seen = [], set()
                for c in row.cells:
                    if id(c._tc) in seen:
                        continue
                    seen.add(id(c._tc))
                    cells.append(" ".join(p.text for p in c.paragraphs).strip())
                out.append(" | ".join(x for x in cells if x))
    return [re.sub(r"[ \t\xa0]+", " ", l).strip() for l in out if l and l.strip()]


def pdf_lines(raw):
    """A PDF's text (its text layer, as the portal's files carry one), a paragraph to a line: pdftotext keeps the page's
    layout, where a paragraph's first line is indented and its other lines start at the margin; page numbers and running
    heads (a line of a number, or a line repeated on most pages) are dropped."""
    import subprocess, tempfile
    with tempfile.NamedTemporaryFile(suffix=".pdf") as f:
        f.write(raw)
        f.flush()
        span = OCR.get("pages")
        # (a page set in two columns is read in the columns' order, not across them)
        text = subprocess.run(["pdftotext", *([] if OCR.get("columns") else ["-layout"]), *(["-f", str(span[0]), "-l", str(span[1])] if span else []), f.name, "-"],
                              capture_output=True, check=True).stdout.decode("utf-8", "ignore")
    pages = text.split("\f")
    # (a scan, with no text layer: read by OCR, and said so where the act is recorded)
    if OCR.get("force") or len(re.sub(r"\s", "", text)) < 100 * max(1, len(pages) - 1):
        return ocr_lines(raw)
    # (a Russian text whose layer is a poor earlier recognition, its Cyrillic letters set as Latin look-alikes: read again)
    lat, cyr = len(re.findall(r"[A-Za-z]", text)), len(re.findall(r"[А-Яа-яЁё]", text))
    if (OCR.get("lang") or "rus") == "rus" and not span and lat > 0.1 * (lat + cyr):
        return ocr_lines(raw)
    if span:
        pages = [pg for pg in pages if in_language(pg)]
        text = "\f".join(pages)
    rows = [l.rstrip() for pg in pages for l in pg.split("\n")]
    heads = {}
    for pg in pages:
        for l in {x.strip() for x in pg.split("\n") if x.strip()}:
            heads[l] = heads.get(l, 0) + 1
    running = {l for l, n in heads.items() if n >= max(3, len(pages) // 2) and len(l) < 80}
    out = []
    for l in rows:
        # (a page's number a brochure sets before its first line: "| 15 СТАТЬЯ 4A")
        t = re.sub(r"^\|\s*\d{1,3}\s+", "", re.sub(r"\s+", " ", l).strip())
        if not t or re.fullmatch(r"\d{1,4}", t) or t in running:
            continue
        indent = len(l) - len(l.lstrip(" "))
        # (a point's number, a list's mark, or an article's or annex's heading starts a line of its own)
        if out and indent == 0 and not re.match(r"^(\d{1,3}(\.\d{1,3})*[.)]|[а-я]\)|–|-|•)\s|^(Статья|СТАТЬЯ|Article|ARTICLE|ПРИЛОЖЕНИЕ|Приложение|Annex|ANNEX)\s+[\dA-ZА-Я]", t):
            prev = out[-1]
            out[-1] = prev[:-1] + t if re.search(r"[а-яё]-$", prev) and re.match(r"[а-яё]", t) else prev + " " + t
        else:
            out.append(t)
    return out


OCR = {"used": False}


def in_language(text):
    """Whether a page of a treaty's copy in several languages is in the language read (OCR["lang"]): Russian, where its
    Cyrillic letters outnumber its Latin ones; English, where its English words outnumber its French ones."""
    if (OCR.get("lang") or "rus") == "rus":
        return len(re.findall(r"[А-Яа-яЁё]", text)) > len(re.findall(r"[A-Za-z]", text))
    words = re.findall(r"[a-zé]+", text.lower())
    en = sum(w in ("the", "of", "and", "shall", "to", "be", "carrier", "which") for w in words)
    fr = sum(w in ("le", "la", "les", "des", "du", "et", "transporteur", "sera") for w in words)
    return en > fr


def ocr_lines(raw):
    """A scanned PDF's text, read by OCR (tesseract, Russian; pdftoppm renders each page at 300 dpi): a paragraph to a
    line, a page's number and a word broken at a line's end put back together."""
    import glob, subprocess, tempfile
    OCR["used"] = True
    out, pages = [], None
    # (the pages' text as OCR read them, kept beside the cache's files, so a change below needs no second reading)
    span = OCR.get("pages")
    keep = os.path.join(OCR["cache"], "ocr-" + hashlib.sha1(raw).hexdigest()[:20] + ("" if (OCR.get("lang") or "rus") == "rus" else "-" + OCR["lang"])
                        + (f"-{span[0]}-{span[1]}" if span else "") + ("-cols" if OCR.get("columns") else "") + ".json") if OCR.get("cache") else None
    if keep and os.path.exists(keep):
        pages = json.load(open(keep, encoding="utf-8"))
    if pages is None:
        pages = []
        with tempfile.TemporaryDirectory() as d:
            src = os.path.join(d, "act.pdf")
            open(src, "wb").write(raw)
            # (a span of pages only, where the file holds the text in several languages: a treaty's certified copy)
            subprocess.run(["pdftoppm", "-r", "300", "-gray", "-png", *(["-f", str(span[0]), "-l", str(span[1])] if span else []), src, os.path.join(d, "p")],
                           capture_output=True, check=True, timeout=3600)
            for png in sorted(glob.glob(os.path.join(d, "p-*.png")), key=lambda x: int(re.findall(r"(\d+)\.png$", x)[0])):
                # (a page set in two columns, a treaty's, is read with page segmentation 3, which finds the columns and the margin's headings; a single column, with 4)
                # (one thread each: tesseract's threads slow to a crawl when two readings share the machine)
                pages.append(subprocess.run(["tesseract", png, "-", "-l", OCR.get("lang") or "rus", "--psm", "3" if OCR.get("columns") else "4"], capture_output=True, timeout=600,
                                            env={**os.environ, "OMP_THREAD_LIMIT": "1"}).stdout.decode("utf-8", "ignore"))
        if keep:
            json.dump(pages, open(keep, "w", encoding="utf-8"), ensure_ascii=False)
    # (OCR reads a heading's figure 1 as "|", "l" or "I": "Статья |" is "Статья 1")
    fix = lambda l: re.sub(r"^(Статья|Глава|Раздел|ГЛАВА|РАЗДЕЛ)\s+([\d|lI!]+)(?=\s|\.|$)", lambda m: m.group(1) + " " + re.sub(r"[|lI!]", "1", m.group(2)), l)
    if span:
        pages = [t for t in pages if in_language(t)]
    for text in pages:
        for block in re.split(r"\n\s*\n", text):
            rows = [fix(r.strip()) for r in block.split("\n") if r.strip()]
            if not rows or (len(rows) == 1 and re.fullmatch(r"[\d\s—–-]{1,6}", rows[0])):
                continue
            para = rows[0]
            for r in rows[1:]:
                # (a new numbered point, an article's heading, or a line in capitals starts a line of its own)
                if re.match(r"^(Статья\s+\d|\d{1,3}(\.\d{1,3})*\.?\s|[а-я]\)\s|[А-ЯЁ\s]{8,}$)", r):
                    out.append(para); para = r
                elif re.search(r"[а-яё]-$", para) and re.match(r"[а-яё]", r):
                    para = para[:-1] + r
                else:
                    para += " " + r
            out.append(para)
    return [re.sub(r"\s+", " ", l).strip() for l in out if l.strip()]


def doc_lines(raw):
    """An old-format Word file (.doc, as the portal keeps the Customs Union Commission's annexes): converted to .docx by
    LibreOffice (`soffice`), then read as one."""
    import subprocess, tempfile
    with tempfile.TemporaryDirectory() as d:
        src = os.path.join(d, "act.doc")
        open(src, "wb").write(raw)
        # (a profile of its own: two conversions at once on one profile fail)
        subprocess.run(["soffice", f"-env:UserInstallation=file://{d}/profile", "--headless", "--convert-to", "docx", "--outdir", d, src],
                       capture_output=True, timeout=600, check=True)
        out = os.path.join(d, "act.docx")
        return docx_lines(open(out, "rb").read()) if os.path.exists(out) else []


def zip_lines(raw):
    """A zip of the act's Word files (the portal's "in Word format", where its PDF is a scan): the act first, then its
    annexes in order. A name the archive doesn't mark as UTF-8 is in the DOS Cyrillic code page (cp866)."""
    import zipfile
    out = []
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        named = [(i.filename if i.flag_bits & 0x800 else i.filename.encode("cp437").decode("cp866", "replace"), i.filename)
                 for i in z.infolist() if i.filename.lower().endswith((".docx", ".doc"))]
        for name, raw_name in sorted(named, key=lambda n: (not re.match(r"(Решение|Распоряжение)", n[0]), n[0])):
            got = docx_lines(z.read(raw_name)) if name.lower().endswith(".docx") else doc_lines(z.read(raw_name))
            # (the act the decision adopts, "Приложение (технический регламент)": its "ПРИНЯТ / Решением …" sits in a
            # frame the conversion drops, so its file's name says where it starts)
            if re.match(r"Приложение \(", name) and not any(re.match(r"(ПРИНЯТ|Принят|УТВЕРЖДЕН|Утвержден|ПРИЛОЖЕНИЕ|Приложение)", x) for x in got[:5]):
                got = ["ПРИНЯТ", "Решением Евразийской экономической комиссии"] + got
            out += got
    return out


def html_lines(raw):
    """An HTML file's text, a paragraph to a line."""
    return pravo_lines(raw.decode("utf-8", "ignore") if isinstance(raw, bytes) else raw)


HEAD_APPROVED = re.compile(r"^(УТВЕРЖДЕН[АОЫ]?|Утвержден[аоы]?|ПРИНЯТ[АОЫ]?|Принят[аоы]?)\s+((?:[Рр]ешением|[Пп]остановлением|[Пп]риказом|[Рр]аспоряжением)\b.*)$", re.S)
HEAD_ANNEX = re.compile(r"^((?:ПРИЛОЖЕНИЕ|Приложение)\s*(?:N|№)?\s*\d*)\s+(к\s+.*)$", re.S)


def split_heads(lines):
    """A Word file sets an annex's heading on one line where a page sets it on several ("УТВЕРЖДЕНА Решением Комиссии
    …", "Приложение № 2 к Решению …"): split as the page does, so each annex is found (segment_ru.py)."""
    out = []
    for l in lines:
        m = HEAD_APPROVED.match(l) or HEAD_ANNEX.match(l)
        out += [m.group(1), m.group(2)] if m else [l]
    return out


def eaeu_files(page, cache=None):
    """The act's files in Russian on its portal page, in the page's order: the act, then the annexes sent with it."""
    h = _get(EAEU + page, cache).decode("utf-8", "ignore")
    files = []
    for m in re.finditer(r'<a[^>]+href="(/upload/[^"]+)"[^>]*>(.*?)</a>', h, re.S):
        if re.sub(r"<[^>]+>|\s", "", m.group(2)) == "Рус" and m.group(1) not in files:
            files.append(m.group(1))
    return h, files


def eaeu_text(page, cache=None):
    """An act on the EAEU's legal portal (`page`: its /documents/<section>/<id>/ path): its official files in Russian
    (Word, PDF or HTML) in the page's order, and the acts the portal lists as amending it."""
    h, files = eaeu_files(page, cache)
    if not files:
        raise LookupError(f"docs.eaeunion.org: no file in Russian on {page}")
    lines, digest, seen = [], hashlib.sha256(), set()
    OCR["used"], OCR["cache"] = False, cache
    for f in files:
        raw = _get(EAEU + f, cache)
        digest.update(raw)
        ext = f.rsplit(".", 1)[-1].lower()
        got = (zip_lines(raw) if ext == "zip" else docx_lines(raw) if ext == "docx" else doc_lines(raw) if ext == "doc"
               else pdf_lines(raw) if ext == "pdf" else html_lines(raw) if ext in ("html", "htm") else [])
        # (the portal may publish one annex twice, as HTML and as Word: a file whose lines were all read already is
        # the same text again)
        key = [re.sub(r"\W+", "", x).lower() for x in got if len(x) > 40]
        if key and sum(k in seen for k in key) >= 0.8 * len(key):
            continue
        seen.update(key)
        lines += got
    t = re.sub(r"\s+", " ", html.unescape(re.sub(r"<(script|style)[\s\S]*?</\1>|<[^>]+>", " ", h)))
    m = re.search(r"имеются изменения и дополнения:([^)]{0,4000})\)", t)
    meta = {"url": EAEU + page, "files": [EAEU + f for f in files], "amendedBy": m.group(1).strip() if m else "",
            "sha256": digest.hexdigest(), **({"ocr": True} if OCR["used"] else {})}
    OCR["used"], OCR["lang"], OCR["pages"], OCR["columns"], OCR["force"] = False, None, None, False, False
    return split_heads(lines), meta


# ---------------------------------------------------------------- eec.eaeunion.org: the technical regulations

def eec_text(pages, cache=None):
    """A technical regulation's text as the Commission publishes it: on its page (eec.eaeunion.org/…/deptexreg/tr/…),
    the file its "Текст" link names; several pages (a decision that adopts several regulations) in their order."""
    lines, digest, files = [], hashlib.sha256(), []
    for page in pages:
        h = _get(page, cache).decode("utf-8", "ignore")
        # (its file: the link named "Текст", or the one named as the regulation itself, to the Commission's media library)
        anchors = [(m.group(1), re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", m.group(2)))).strip()) for m in re.finditer(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', h, re.S)]
        link = next((u for u, t in anchors if t == "Текст"), None) or next((u for u, t in anchors if "/upload/medialibrary/" in u and t.startswith("Технический регламент")
                                                                           and re.search(r"\.(pdf|docx?)$", u, re.I)), None)
        if not link:
            raise LookupError(f"eec.eaeunion.org: no text on {page}")
        url = urllib.parse.urljoin(page, link)
        raw = _get(url, cache)
        digest.update(raw)
        files.append(url)
        ext = url.rsplit(".", 1)[-1].lower()
        lines += (docx_lines(raw) if ext == "docx" else doc_lines(raw) if ext == "doc" else pdf_lines(raw) if ext == "pdf" else [])
    return split_heads(lines), {"url": pages[0], "files": files, "sha256": digest.hexdigest()}


# ---------------------------------------------------------------- publication.pravo.gov.ru: acts as officially published

def publication_text(eo, cache=None):
    """An act as the official portal published it (`eo`: its electronic publication number): its PDF's text, read by OCR
    where the file is a scan."""
    url = f"{PUB}/file/pdf?eoNumber={eo}"
    OCR["used"], OCR["cache"] = False, cache
    raw = _get(url, cache)
    lines = pdf_lines(raw)
    meta = {"url": f"{PUB}/document/{eo}", "files": [url], "sha256": hashlib.sha256(raw).hexdigest(),
            "wording": "как официально опубликовано", **({"ocr": True} if OCR["used"] else {})}
    OCR["used"], OCR["lang"], OCR["pages"], OCR["columns"], OCR["force"] = False, None, None, False, False
    return split_heads(lines), meta


# ---------------------------------------------------------------- an act's official files by their links

def files_text(urls, cache=None, page=None, lang="rus", pages=None, columns=False, reocr=False):
    """An act read from its official files, in order (the Commission's own current wording of a list on its site, the
    Bank of Russia's act on cbr.ru, a treaty's authentic text at its depositary): Word, PDF (by OCR where a scan) or
    HTML. `page`, where given, is the page that publishes them, recorded as the source; `lang`, the language a scan is
    read in (tesseract's: "rus", "eng"); `pages`, a scan's span of pages to read ([first, last]), of which those in Russian
    are kept where the language is Russian; `reocr`, a file whose text layer is a poor earlier recognition (a treaty's copy
    in two columns) is read again by OCR whatever the layer holds."""
    OCR["used"], OCR["cache"], OCR["lang"], OCR["pages"], OCR["columns"], OCR["force"] = False, cache, lang, pages, columns, reocr
    lines, digest = [], hashlib.sha256()
    for u in urls:
        raw = _get(u, cache)
        digest.update(raw)
        ext = re.sub(r"[?#].*$", "", u).rsplit(".", 1)[-1].lower()
        # (the CIS's register gives an act's text in force as HTML in its answer's "actualText", base64)
        if raw[:1] == b"{" and b'"actualText"' in raw[:200]:
            import base64
            body = base64.b64decode(json.loads(raw.decode("utf-8"))["actualText"])
            enc = re.search(rb"charset=([\w-]+)", body[:2000])
            lines += html_lines(body.decode(enc.group(1).decode() if enc else "utf-8", "ignore"))
            digest.update(raw)
            continue
        head = raw[:5]
        got = (zip_lines(raw) if ext == "zip" else docx_lines(raw) if ext == "docx" or head.startswith(b"PK") else doc_lines(raw) if ext == "doc" or head.startswith(b"\xd0\xcf")
               else pdf_lines(raw) if head.startswith(b"%PDF") else html_lines(raw))
        # (a commercial publisher's own notes the Commission's file keeps from the copy it was made from are not the act's text)
        lines += [l for l in got if not l.startswith("КонсультантПлюс")]
    meta = {"url": page or urls[0], "files": list(urls), "sha256": digest.hexdigest(), **({"ocr": True} if OCR["used"] else {})}
    OCR["used"], OCR["lang"], OCR["pages"], OCR["columns"], OCR["force"] = False, None, None, False, False
    return split_heads(lines), meta
