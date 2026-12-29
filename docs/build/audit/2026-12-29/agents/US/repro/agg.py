import json, glob, os, collections, csv, re, sys
OUT = "/tmp/claude-0/s/147744282917/scratchpad/audit3/US/run/out"
recs = []
for f in sorted(glob.glob(f"{OUT}/*/*.jsonl")):
    for l in open(f):
        try: recs.append(json.loads(l))
        except: pass
json.dump(recs, open("/tmp/claude-0/s/147744282917/scratchpad/audit3/US/an/all.json", "w"))
users = sorted({r["user"] for r in recs})
print(len(recs), "records,", len(users), "users")
# issues by kind per user (ru-1440 + ru-390)
kinds = collections.Counter(); per = collections.defaultdict(collections.Counter)
for r in recs:
    for i in r.get("issues", []):
        kinds[i["k"]] += 1; per[r["user"]][i["k"]] += 1
print("issue pages by kind:", dict(kinds))
# error screens and api errors
for r in recs:
    if r.get("errorScreen") or r.get("errs"):
        print("ERR", r["user"], r["combo"], r["route"], str(r.get("errorScreen"))[:120], str(r.get("errs"))[:200])
