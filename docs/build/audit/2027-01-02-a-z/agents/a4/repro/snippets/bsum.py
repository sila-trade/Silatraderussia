import json,sys,re
f=sys.argv[1]; W=int(sys.argv[2]) if len(sys.argv)>2 else 260
pat=re.compile(r"bank|collect|present|accept|pays|paid|protest|return|draft|credit|waiv|refus|honour|settle|guarant|amend|advice|original|instruct|maturity|unpaid|proforma|letter|dishon|trust|draw",re.I)
roles={"importer","seller","importer's bank","seller's bank","broker"}
on=False
for l in open(f):
    d=json.loads(l)
    if d['part']=='step':
        on=bool(pat.search(d['text'])); 
        if on: print(f"== {d['step']}: {d['text']}")
        continue
    if not on or d['role'] not in roles or d['part'] not in('plan','notice','mail'): continue
    t=json.loads(d['text'])
    if d['part']=='plan': s=' | '.join(x for x in t[0][4:] if x) if t and len(t[0])>4 else str(t)
    else: s=(t[2] or t[0])+' :: '+re.sub(r'\s+',' ',(t[3] or t[1]))
    print(f"  [{d['role']}] {d['part']}: {s[:W]}")
