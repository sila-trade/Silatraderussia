"""Build Sila's regulatory corpus (docs/adr/0025): each instrument's text, article by article, from its source.

    python3 scripts/law/build.py            # every instrument in sources.json
    python3 scripts/law/build.py pafn-res-6-2023 kw-law-43-1964

Writes web/public/law/<id>.json: the instrument's provisions verbatim, where and when they were read, and the source's
fingerprint (the regulation watcher compares it to see when the publisher changes the text). Needs Python 3.10+ and
PyMuPDF (`pip install pymupdf`) for PDF sources. Sources are read from the network; `--cache DIR` keeps them.
"""
import argparse, datetime, hashlib, html, json, os, re, sys, urllib.request

sys.path.insert(0, os.path.dirname(__file__))
from segment import segment  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "web", "public", "law")
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) Chrome/120 Sila-corpus"}


def fetch(url, cache):
    key = hashlib.sha1(url.encode()).hexdigest()[:16]
    path = os.path.join(cache, key) if cache else None
    if path and os.path.exists(path):
        return open(path, "rb").read()
    data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()
    if path:
        os.makedirs(cache, exist_ok=True)
        open(path, "wb").write(data)
    return data


def page_lines(raw: bytes):
    """A legislation page's article text: between its two share bars (the publisher's layout), tags removed."""
    h = raw.decode("utf-8", "ignore")
    h = re.sub(r"<(script|style|noscript)[\s\S]*?</\1>", "", h)
    t = re.sub(r"<br\s*/?>|</p>|</h\d>|</li>|</tr>|</div>", "\n", h)
    t = html.unescape(re.sub(r"<[^>]+>", "", t))
    lines = [l.strip() for l in t.split("\n") if l.strip()]
    marks = [i for i, l in enumerate(lines) if l.startswith("FacebookXEmailLinkedInWhatsApp")]
    if len(marks) >= 2:
        lines = lines[marks[0]:marks[1]]
        lines[0] = lines[0].replace("FacebookXEmailLinkedInWhatsApp", "")
    return [l for l in lines if l]


def pdf_lines(raw: bytes, pages=None):
    import pymupdf  # noqa: WPS433
    doc = pymupdf.open(stream=raw, filetype="pdf")
    out = []
    for i, p in enumerate(doc):
        if pages and not (pages[0] <= i + 1 <= pages[1]):
            continue
        out += [l.strip() for l in p.get_text().split("\n") if l.strip() and not re.fullmatch(r"\d{1,3}", l.strip())]
    return out


def numbered_items(lines):
    """A list document (numbered items, no articles): each item is a provision."""
    # a number the PDF set apart from its full stop ("10" / ". text") is one marker
    joined = []
    for l in lines:
        if joined and re.fullmatch(r"[0-9]{1,2}", joined[-1].strip()) and l.lstrip().startswith("."):
            joined[-1] = joined[-1].strip() + l.strip()
        else:
            joined.append(l)
    lines = joined
    out, cur = [], None
    for l in lines:
        m = re.match(r"^\s*([0-9]{1,2})\s*[.\-–)]\s*(.*)$", l)
        if m:
            cur = {"id": m.group(1), "marker": f"{m.group(1)}.", "chapter": None, "text": m.group(2).strip()}
            out.append(cur)
        elif cur is not None:
            cur["text"] = (cur["text"] + "\n" + l).strip()
    return out


def sections(lines, heading):
    """A guideline with headed sections: each heading starts a provision (id: its number, or its order)."""
    out, cur, n = [], None, 0
    rx = re.compile(heading)
    for l in lines:
        m = rx.match(l)
        if m:
            n += 1
            g = m.groupdict()
            sid = (g.get("id") or g.get("part") or str(n)).rstrip(".")
            cur = {"id": sid, "marker": l, "chapter": None, "text": ""}
            out.append(cur)
        elif cur is not None:
            cur["text"] = (cur["text"] + "\n" + l).strip()
    return out


def build(src, cache):
    raw = fetch(src["url"], cache)
    kind = src["kind"]
    if kind == "manual":
        m = json.load(open(os.path.join(os.path.dirname(__file__), "manual", f"{src['id']}.json")))
        return {"id": src["id"], "source": {"url": src["url"], "lang": src.get("lang", "ar"), "official": src.get("official", False), "sha256": hashlib.sha256(raw).hexdigest(),
                "read": datetime.date.today().isoformat(), "note": m.get("note", src.get("note", ""))}, **({"heading": m["heading"]} if m.get("heading") else {}), "provisions": m["provisions"]}
    if kind == "page":
        lines = page_lines(raw)
    elif kind in ("pdf", "pdf-list", "pdf-sections"):
        lines = pdf_lines(raw, src.get("pages"))
    else:
        raise ValueError(kind)
    if kind == "pdf-list":
        provs = numbered_items(lines)
    elif kind == "pdf-sections":
        provs = sections(lines, src["heading"])
    else:
        provs = segment(lines, src.get("scheme", "main"))
    lang = src.get("lang", "ar")
    clean = lambda x: re.sub(r"[ \t\u00a0]+", " ", x).strip()  # noqa: E731
    # an article the publisher prints as its number alone (repealed, or not published) is kept, marked blank
    body = [{"id": p["id"], "marker": clean(p["marker"]), **({"chapter": clean(p["chapter"])} if p.get("chapter") else {}), "text": {lang: "\n".join(clean(x) for x in p["text"].split("\n"))},
             **({} if p["text"].strip() else {"blank": True})} for p in provs]
    return {
        "id": src["id"],
        "source": {"url": src["url"], "lang": lang, "official": src.get("official", False), "sha256": hashlib.sha256(raw).hexdigest(),
                   "read": datetime.date.today().isoformat(), **({"note": src["note"]} if src.get("note") else {})},
        "provisions": body,
    }


def merge(a, b):
    """Two sources for one instrument (the Arabic and an English translation): provisions joined by id."""
    by = {p["id"]: p for p in a["provisions"]}
    for p in b["provisions"]:
        if p["id"] in by:
            by[p["id"]]["text"].update(p["text"])
    a["translations"] = [b["source"]]
    return a


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ids", nargs="*")
    ap.add_argument("--cache", default=os.environ.get("LAW_CACHE"))
    args = ap.parse_args()
    manifest = json.load(open(os.path.join(os.path.dirname(__file__), "sources.json")))
    os.makedirs(OUT, exist_ok=True)
    for inst in manifest:
        if args.ids and inst["id"] not in args.ids:
            continue
        srcs = inst["sources"]
        try:
            doc = build({"id": inst["id"], **srcs[0]}, args.cache)
            for extra in srcs[1:]:
                doc = merge(doc, build({"id": inst["id"], **extra}, args.cache))
        except Exception as e:  # noqa: BLE001
            print(f"{inst['id']}: not built ({e})", file=sys.stderr)
            continue
        want = inst.get("expect")
        n = len(doc["provisions"])
        flag = "" if not want or n >= want else f"  (expected at least {want})"
        json.dump(doc, open(os.path.join(OUT, f"{inst['id']}.json"), "w"), ensure_ascii=False, indent=0)
        print(f"{inst['id']}: {n} provisions{flag}")


if __name__ == "__main__":
    main()
