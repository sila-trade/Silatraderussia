"""Build Sila's regulatory corpus (docs/adr/0025): each instrument's text, article by article, from its official source.

    python3 scripts/law/build.py            # every instrument in sources.json
    python3 scripts/law/build.py eaeu-customs-code ru-fz-289-2018

Writes web/public/law/<id>.json: the instrument's provisions verbatim, where and when they were read, the wording read
and the source's fingerprint (the regulation watcher compares it to see when the publisher changes the text). An EAEU act
the portal holds as adopted lists the acts that amend it ("amendments" in sources.json: their portal pages): each is read
into web/public/law/amendments/<page>.json, and the act's file indexes them.

The sources are official only (official.py): Russia's acts from the official internet portal of legal information
(pravo.gov.ru) in the wording in force (or, for an act its data service doesn't carry, as the portal's publication service
published it), the EAEU's from the EAEU's legal portal (docs.eaeunion.org), the technical
regulations from the Eurasian Economic Commission's page for each (eec.eaeunion.org). A source of any other kind is
refused. Sources are read from the network; `--cache DIR` keeps them. Needs Python 3.10+, python-docx and
pdftotext (poppler) for the EAEU's Word and PDF files.
"""
import argparse, datetime, hashlib, json, os, re, sys

sys.path.insert(0, os.path.dirname(__file__))
from official import eaeu_text, eec_text, files_text, pravo_text, publication_text  # noqa: E402
from segment_ru import segment_ru  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "web", "public", "law")
OFFICIAL = ("pravo", "eaeu", "eec", "publication", "files")
# (the hosts an act's files may come from: the state's and the Union's portals, the Commission's site, the Bank of Russia,
# and a treaty's depositary or secretariat)
FILE_HOSTS = ("eec.eaeunion.org", "docs.eaeunion.org", "www.cbr.ru", "cbr.ru", "publication.pravo.gov.ru", "treaties.un.org",
              "www.basel.int", "www.pops.int", "www.pic.int", "osjd.org", "www.wcoomd.org", "e-cis.info", "cis.minsk.by", "www.imo.org")


def within(pid, ranges):
    """Whether a provision's article (its id's leading number) is one the instrument is read for."""
    m = re.match(r"(\d+)", pid)
    return bool(m) and any(a <= int(m.group(1)) <= b for a, b in ranges)


def build(src, cache):
    kind = src["kind"]
    if kind not in OFFICIAL:
        raise ValueError(f"{kind}: not an official source")
    if kind == "pravo":
        lines, meta = pravo_text(src["number"], src["date"], cache)
    elif kind == "eec":
        lines, meta = eec_text(src["pages"], cache)
    elif kind == "publication":
        lines, meta = publication_text(src["eo"], cache)
    elif kind == "files":
        from urllib.parse import urlparse
        bad = [u for u in src["files"] + ([src["page"]] if src.get("page") else []) if urlparse(u).hostname not in FILE_HOSTS]
        if bad:
            raise ValueError(f"not an official host: {bad}")
        if src.get("annexes"):
            return build_files_by_annex(src, cache)
        lines, meta = files_text(src["files"], cache, src.get("page"), src.get("ocr", "rus"), src.get("pages"), src.get("columns", False), src.get("reocr", False))
    else:
        lines, meta = eaeu_text(src["page"], cache)
    ranges = src.get("articles")
    provs = segment_ru(lines, src.get("scheme", "code"), ranges, lang=src.get("lang", "ru"))
    if ranges:
        provs = [p for p in provs if within(p["id"], ranges)]
    if src.get("only"):
        provs = [p for p in provs if any(p["id"].startswith(x) for x in src["only"])]
    return finish(src, provs, meta)


def build_files_by_annex(src, cache):
    """An act's current wording as the Commission posts it, one file to an annex (and files of other acts beside them):
    each file is cut by itself, as the annex the list `annexes` gives it ("2": annex 2 of the act; "x4": a file of
    another act, its provisions prefixed "x4-"), so the act's annexes carry the numbers the act gives them, not the
    order of the files."""
    provs, used, shas, files, ocr = [], set(), [], [], False
    for u, tag in zip(src["files"], src["annexes"]):
        lines, meta = files_text([u], cache, src.get("page"), src.get("ocr", "rus"), src.get("pages"), src.get("columns", False), src.get("reocr", False))
        got = segment_ru(lines, src.get("scheme", "code"), src.get("articles"), annex=tag if tag.isdigit() else None, lang=src.get("lang", "ru"))
        if not tag.isdigit():
            got = [{**p, "id": f"{tag}-{p['id']}"} for p in got]
        provs += [p for p in got if p["id"] not in used]
        used |= {p["id"] for p in got}
        shas.append(meta["sha256"]); files += meta["files"]; ocr = ocr or bool(meta.get("ocr"))
    return finish(src, provs, {"url": src.get("page") or src["files"][0], "files": files, "sha256": hashlib.sha256("".join(shas).encode()).hexdigest(), **({"ocr": True} if ocr else {})})


def finish(src, provs, meta):
    """The instrument's file: its provisions, where and when it was read, in which wording, and the source's
    fingerprint."""
    clean = lambda x: re.sub(r"[ \t ]+", " ", x).strip()  # noqa: E731
    # an article the publisher prints as its number alone (repealed, or not published) is kept, marked blank
    body = [{"id": p["id"], "marker": clean(p["marker"]), **({"chapter": clean(p["chapter"])} if p.get("chapter") else {}),
             "text": {src.get("lang", "ru"): "\n".join(clean(x) for x in p["text"].split("\n"))}, **({} if p["text"].strip() else {"blank": True})} for p in provs]
    # (what the OCR of a scan lost or garbled, set right from the authentic text and the Commission's translation, and
    # written in sources.json: the point numbers of art. 4.18 of the agreement with Vietnam, the mark «ISSUED RETROACTIVELY».
    # Each is found once or the build stops, so a re-read that reads it right says so)
    lang = src.get("lang", "ru")
    for r in src.get("repairs", []):
        text = next(p for p in body if p["id"] == r["id"])["text"]
        if text[lang].count(r["old"]) != 1:
            raise ValueError(f'{src["id"]} {r["id"]}: the repair {r["old"]!r} is not found once')
        text[lang] = text[lang].replace(r["old"], r["new"])
    source = {"url": meta["url"], "lang": src.get("lang", "ru"), "official": True, "sha256": meta["sha256"], "read": datetime.date.today().isoformat()}
    for k in ("wording", "title", "state", "publication", "published", "files", "amendedBy", "ocr"):
        if meta.get(k):
            source[k] = meta[k]
    if "wordingOfficial" in meta:
        source["wordingOfficial"] = meta["wordingOfficial"]
    return {"id": src["id"], "source": source, "provisions": body}


MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"]


def act_head(lines):
    """An act's own day, number and title, as its first lines give them ("2 марта 2011 г. № 570 … О внесении изменения в
    …"): (YYYY-MM-DD or None, number or None, title)."""
    head = re.sub(r"\s+", " ", " ".join(lines[:40]).replace("\u200b", ""))
    m = re.search(r"«?(\d{1,2})»? ([а-я]+) (\d{4}) г(?:ода|\.)?\s*(?:N|№) ?(\d+)", head)
    day = f"{m.group(3)}-{MONTHS.index(m.group(2)) + 1:02d}-{int(m.group(1)):02d}" if m and m.group(2) in MONTHS else None
    # (the title follows the act's number and place: "№ 570 г. Москва О внесении …", up to what the body opens with)
    after = head[m.end():] if m else head
    t = re.search(r"(О(?:б)? [^.]*?)(?=\s+(?:В соответствии|Комиссия|Коллегия|Совет|Высший|Межправ)[^ ]* [А-Яа-яё ]*?(?:решил|решила|постановил|\d)|\s+В соответствии|$)", after)
    return day, m.group(4) if m else None, (t.group(1) if t else after[:200]).strip()[:400]


def amending(page, cache):
    """One amending act, from the EAEU's legal portal, written to web/public/law/amendments/<id>.json: its index entry."""
    aid = page.strip("/").replace("/", "-")
    lines, meta = eaeu_text(page, cache)
    day, number, title = act_head(lines)
    doc = finish({"id": aid, "lang": "ru"}, segment_ru(lines, "decision", None), meta)
    doc["heading"] = {"ru": title}
    json.dump(doc, open(os.path.join(OUT, "amendments", f"{aid}.json"), "w"), ensure_ascii=False, indent=0)
    return {"id": aid, **({"issued": day} if day else {}), **({"number": number} if number else {}), "title": title, "url": meta["url"]}


def amendments(pages, cache):
    """The acts that amend an instrument, each from the EAEU's legal portal, as the operative clause of each names the
    instrument ("Внести в Решение …"): each written to web/public/law/amendments/<id>.json, and the instrument's index
    of them, oldest first. Read four at a time, each in a process of its own (a scan's OCR takes minutes)."""
    from concurrent.futures import ProcessPoolExecutor
    os.makedirs(os.path.join(OUT, "amendments"), exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        index = list(ex.map(amending, pages, [cache] * len(pages)))
    return sorted(index, key=lambda x: x.get("issued") or "")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ids", nargs="*")
    ap.add_argument("--cache", default=os.environ.get("LAW_CACHE"))
    # (the acts that amend an instrument only: its own text kept as last built, its amendments read and indexed)
    ap.add_argument("--amendments-only", action="store_true")
    ap.add_argument("--keep-amendments", action="store_true")
    args = ap.parse_args()
    manifest = json.load(open(os.path.join(os.path.dirname(__file__), "sources.json")))
    os.makedirs(OUT, exist_ok=True)
    for inst in manifest:
        if args.ids and inst["id"] not in args.ids:
            continue
        if args.amendments_only:
            if not inst["sources"][0].get("amendments"):
                continue
            path = os.path.join(OUT, f"{inst['id']}.json")
            doc = json.load(open(path, encoding="utf-8"))
            doc["amendments"] = amendments(inst["sources"][0]["amendments"], args.cache)
            json.dump(doc, open(path, "w"), ensure_ascii=False, indent=0)
            print(f"{inst['id']}: {len(doc['amendments'])} amending acts", flush=True)
            continue
        try:
            doc = build({"id": inst["id"], **inst["sources"][0]}, args.cache)
        except Exception as e:  # noqa: BLE001
            print(f"{inst['id']}: not built ({e})", file=sys.stderr, flush=True)
            continue
        if inst["sources"][0].get("amendments"):
            old = os.path.join(OUT, f"{inst['id']}.json")
            # (--keep-amendments: the text only is read again; the index of its amending acts stays as it was)
            if args.keep_amendments and os.path.exists(old):
                doc["amendments"] = json.load(open(old, encoding="utf-8")).get("amendments", [])
            else:
                doc["amendments"] = amendments(inst["sources"][0]["amendments"], args.cache)
        want = inst.get("expect")
        n = len(doc["provisions"])
        flag = "" if not want or n >= want else f"  (expected at least {want})"
        json.dump(doc, open(os.path.join(OUT, f"{inst['id']}.json"), "w"), ensure_ascii=False, indent=0)
        print(f"{inst['id']}: {n} provisions{flag}", flush=True)


if __name__ == "__main__":
    main()
