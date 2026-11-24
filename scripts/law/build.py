"""Build Sila's regulatory corpus (docs/adr/0025): each instrument's text, article by article, from its official source.

    python3 scripts/law/build.py            # every instrument in sources.json
    python3 scripts/law/build.py eaeu-customs-code ru-fz-289-2018

Writes web/public/law/<id>.json: the instrument's provisions verbatim, where and when they were read, the wording read
and the source's fingerprint (the regulation watcher compares it to see when the publisher changes the text).

The sources are official only (official.py): Russia's acts from the official internet portal of legal information
(pravo.gov.ru) in the wording in force (or, for an act its data service doesn't carry, as the portal's publication service
published it), the EAEU's from the EAEU's legal portal (docs.eaeunion.org), the technical
regulations from the Eurasian Economic Commission's page for each (eec.eaeunion.org). A source of any other kind is
refused. Sources are read from the network; `--cache DIR` keeps them. Needs Python 3.10+, python-docx and
pdftotext (poppler) for the EAEU's Word and PDF files.
"""
import argparse, datetime, json, os, re, sys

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
        lines, meta = files_text(src["files"], cache, src.get("page"), src.get("ocr", "rus"))
    else:
        lines, meta = eaeu_text(src["page"], cache)
    ranges = src.get("articles")
    provs = segment_ru(lines, src.get("scheme", "code"), ranges)
    if ranges:
        provs = [p for p in provs if within(p["id"], ranges)]
    if src.get("only"):
        provs = [p for p in provs if any(p["id"].startswith(x) for x in src["only"])]
    return finish(src, provs, meta)


def finish(src, provs, meta):
    """The instrument's file: its provisions, where and when it was read, in which wording, and the source's
    fingerprint."""
    clean = lambda x: re.sub(r"[ \t ]+", " ", x).strip()  # noqa: E731
    # an article the publisher prints as its number alone (repealed, or not published) is kept, marked blank
    body = [{"id": p["id"], "marker": clean(p["marker"]), **({"chapter": clean(p["chapter"])} if p.get("chapter") else {}),
             "text": {src.get("lang", "ru"): "\n".join(clean(x) for x in p["text"].split("\n"))}, **({} if p["text"].strip() else {"blank": True})} for p in provs]
    source = {"url": meta["url"], "lang": src.get("lang", "ru"), "official": True, "sha256": meta["sha256"], "read": datetime.date.today().isoformat()}
    for k in ("wording", "state", "publication", "published", "files", "amendedBy", "ocr"):
        if meta.get(k):
            source[k] = meta[k]
    if "wordingOfficial" in meta:
        source["wordingOfficial"] = meta["wordingOfficial"]
    return {"id": src["id"], "source": source, "provisions": body}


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
        try:
            doc = build({"id": inst["id"], **inst["sources"][0]}, args.cache)
        except Exception as e:  # noqa: BLE001
            print(f"{inst['id']}: not built ({e})", file=sys.stderr, flush=True)
            continue
        want = inst.get("expect")
        n = len(doc["provisions"])
        flag = "" if not want or n >= want else f"  (expected at least {want})"
        json.dump(doc, open(os.path.join(OUT, f"{inst['id']}.json"), "w"), ensure_ascii=False, indent=0)
        print(f"{inst['id']}: {n} provisions{flag}", flush=True)


if __name__ == "__main__":
    main()
