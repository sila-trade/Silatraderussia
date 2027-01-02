# Summarise a walk's SAME_OUT log: each step, and per role the plan (ru), the bank card/set words, notices and mails (ru).
import json,sys,re
f=sys.argv[1]; roles=set(sys.argv[2].split(',')) if len(sys.argv)>2 and sys.argv[2] else None
parts=sys.argv[3].split(',') if len(sys.argv)>3 else ['plan','notice','mail','card for set at the bank',"a set's page","its page on the file"]
W=int(sys.argv[4]) if len(sys.argv)>4 else 400
for l in open(f):
    d=json.loads(l)
    if d['part']=='step': print(f"\n== {d['step']}: {d['text']}"); continue
    if d['part']=='cast': continue
    if roles and d['role'] not in roles: continue
    p=d['part']
    if not any(p.startswith(x) or x in p for x in parts): continue
    t=json.loads(d['text']) if d['text'].startswith('[') else d['text']
    if p=='plan': s=' | '.join(x for x in t[0][4:] if x) if t and len(t[0])>4 else str(t)
    elif p in('mail','notice'): s=(t[2] or t[0])+' :: '+re.sub(r'\s+',' ',(t[3] or t[1]))
    else: s=' / '.join(' '.join(x) for x in t)
    print(f"  [{d['role']}] {p[:30]}: {s[:W]}")
