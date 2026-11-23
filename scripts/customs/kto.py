"""Check Sila's customs posts (web/src/lib/sila/catalog.ts, POSTS) against the official classifier of customs bodies.

The classifier: «Классификатор таможенных органов государств – членов Евразийского экономического союза» (КТО,
ЕК 054), kept by the Eurasian Economic Commission in the EAEU's register of reference data (nsi.eaeunion.org,
dictionary 2054). Each post's eight-digit code, its name, and the customs office above it (the same code with its last
three digits 000) are read from it as in force on the day given, and every post in the catalogue must match: its code
in force, its Russian name and its office's name as the classifier writes them (letter case aside).

    python3 -I scripts/customs/kto.py [YYYY-MM-DD] [--save <file>]

`--save` keeps the classifier's values as read (JSON), for a record of what was checked.
"""
import json, os, re, sys, time, urllib.request

API = "https://nsi.eaeunion.org/portal/api/dictionaries/2054/get-list-data"
CATALOG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../web/src/lib/sila/catalog.ts")


def fetch(day):
    out, offset = [], 0
    while True:
        body = json.dumps({"date": day, "offset": offset, "limit": 1000}).encode()
        req = urllib.request.Request(API, data=body, method="POST", headers={"Content-Type": "application/json", "User-Agent": "Sila-kto/1"})
        for k in range(6):
            try:
                page = json.loads(urllib.request.urlopen(req, timeout=120).read())
                break
            except Exception:  # noqa: BLE001 (the portal drops a connection now and then)
                if k == 5:
                    raise
                time.sleep(2 + 3 * k)
        items = page if isinstance(page, list) else page.get("items") or page.get("data") or []
        out += items
        if len(items) < 1000:
            return out
        offset += 1000


def posts():
    """The catalogue's posts: id, code, the post's Russian name, its office's Russian name."""
    src = open(CATALOG, encoding="utf-8").read()
    block = src[src.index("export const POSTS"):]
    block = block[:block.index("\n};")]
    rows = []
    for m in re.finditer(r'^\s*(\w+): \{ name: .*?customs: post\("[^"]*", "([^"]*)"\).*?code: "(\d{8})", parent: post\("[^"]*", "([^"]*)"\)', block, re.M):
        rows.append({"id": m.group(1), "name": m.group(2), "code": m.group(3), "parent": m.group(4)})
    return rows


def main():
    args = sys.argv[1:]
    save = args[args.index("--save") + 1] if "--save" in args else None
    day = next((a for a in args if re.fullmatch(r"\d{4}-\d{2}-\d{2}", a)), time.strftime("%Y-%m-%d"))
    values = fetch(day)
    by = {}
    for v in values:
        if v.get("status") == "actual" and v.get("dateFrom", "") <= day <= v.get("dateTo", "9999"):
            by[v["data"]["Code"]] = v["data"]["CustomsOfficeFullName"].strip()
    same = lambda a, b: re.sub(r"\s+", " ", a).lower() == re.sub(r"\s+", " ", b).lower()
    bad, rows = [], posts()
    for p in rows:
        office = p["code"][:5] + "000"
        if p["code"] not in by:
            bad.append(f"{p['id']}: {p['code']} is not in the classifier on {day}")
            continue
        if not same(p["name"], by[p["code"]]):
            bad.append(f"{p['id']}: the classifier names {p['code']} «{by[p['code']]}», the catalogue «{p['name']}»")
        if office not in by or not same(p["parent"], by[office]):
            bad.append(f"{p['id']}: the classifier's office above {p['code']} is {office} «{by.get(office, '—')}», the catalogue «{p['parent']}»")
    if save:
        json.dump({"source": "nsi.eaeunion.org, dictionary 2054 (КТО, ЕК 054)", "date": day, "values": values}, open(save, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"КТО on {day}: {len(by)} customs bodies in force; {len(rows)} posts in the catalogue")
    for p in rows:
        print(f"  {p['code']} {by.get(p['code'], '—')}  ←  {p['code'][:5]}000 {by.get(p['code'][:5] + '000', '—')}")
    if not rows:
        bad.append("no posts read from the catalogue")
    for b in bad:
        print("MISMATCH", b)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
