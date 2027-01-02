"""Library sweep: fetch each text's source again and compare the sha256 the library records (same recipe as
scripts/law/official.py: files concatenated; actual.pravo.gov.ru: the wording in force's redtext)."""
import json, glob, hashlib, os, sys, re, urllib.request, urllib.parse, http.client, time, csv
LAW = sys.argv[1]; OUT = sys.argv[2]
UA = "Mozilla/5.0 (audit library check)"
def get(url):
    safe = urllib.parse.quote(url, safe=":/?&=%#+,;@!$'()*~")
    if urllib.parse.urlparse(safe).hostname in ("www.cbr.ru", "cbr.ru"): safe = safe.replace("https://", "http://", 1)
    return urllib.request.urlopen(urllib.request.Request(safe, headers={"User-Agent": UA}), timeout=90).read()
def pravo(path):
    return json.loads(get("http://pravo.gov.ru/proxy/ips/?" + path if False else "http://actual.pravo.gov.ru:8000/api/ebpi/" + path).decode("utf-8"))
rows = []
done = set()
if os.path.exists(OUT):
    for r in csv.DictReader(open(OUT)): done.add(r["id"]); rows.append(r)
files = sorted(f for f in glob.glob(os.path.join(LAW, "*.json")) if not f.endswith("index.json"))
w = open(OUT, "a", newline=""); cw = csv.DictWriter(w, ["id", "kind", "read", "wording", "result", "sha_lib", "sha_now", "note"])
if not done: cw.writeheader()
for f in files:
    d = json.load(open(f)); i = d.get("id") or os.path.basename(f)[:-5]
    if i in done: continue
    s = d.get("source", {}); r = {"id": i, "read": s.get("read", ""), "wording": s.get("wording", ""), "sha_lib": s.get("sha256", "")}
    try:
        if s.get("files"):
            r["kind"] = "files"; h = hashlib.sha256()
            for u in s["files"]: h.update(get(u))
            r["sha_now"] = h.hexdigest()
        elif "actual.pravo.gov.ru" in s.get("url", ""):
            r["kind"] = "pravo"; H = s["url"].split("hash=")[1]
            reds = pravo("redactions/?bpa=ebpi&t=" + urllib.parse.quote(json.dumps({"hash": H, "ttl": 0})))
            act = sorted([x for x in reds.get("redactions", []) if x.get("actual") and x.get("hascontent")], key=lambda x: not x.get("redofficial"))
            if not act: raise LookupError("no wording in force with text")
            red = act[0]; r["note"] = (red.get("redcaption") or "").strip()
            text = json.loads(get("http://actual.pravo.gov.ru:8000/api/ebpi/redtext?bpa=ebpi&t=" + str(red["redid"]) + "&ttl=0").decode("utf-8"))["redtext"]
            r["sha_now"] = hashlib.sha256(text.encode("utf-8")).hexdigest()
        else:
            r["kind"] = "other"; r["result"] = "no source to fetch"
        if r.get("sha_now"): r["result"] = "same" if r["sha_now"] == r["sha_lib"] else "CHANGED"
    except Exception as e:
        r["result"] = "unreachable"; r["note"] = (r.get("note", "") + " " + type(e).__name__ + ": " + str(e)[:150]).strip()
    cw.writerow(r); w.flush()
    print(i, r.get("result"), r.get("note", "")[:80], flush=True)
