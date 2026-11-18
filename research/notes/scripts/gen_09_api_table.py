#!/usr/bin/env python3
"""Consolidate rows from gen_09_api_paths.py into a deduplicated endpoint list grouped by domain."""
import re, sys, collections, subprocess
rows = [l.rstrip('\n').split('\t') for l in open(sys.argv[1])]
def key(p):
    p = p.split('?')[0]
    p = re.sub(r'\{[^}]*\}', '{}', p)
    p = p.replace('/by-id/', '/')   # v3 hand-written 'by-id' == generated '{id}'
    p = re.sub(r'/self/', '/{}/', p)
    p = p.rstrip('/')
    return p
eps = collections.OrderedDict()
for r in rows:
    src, ln, method, path, op, kind, extra = (r + [''] * 7)[:7]
    if kind == 'lit' and src == 'app' and 28890 < int(ln) < 62990:
        continue  # queryKey duplicates inside generated client
    if not path.startswith('/api') and '/api/' not in path:
        continue
    k = (key(path))
    e = eps.setdefault(k, {'paths': set(), 'methods': set(), 'ops': [], 'refs': [], 'gen': False, 'hand': False})
    e['paths'].add(path)
    if method and not method.startswith('const') and method != '?':
        e['methods'].add(method)
    if op:
        e['ops'].append(f'{method} {op}')
    e['refs'].append(f'{src}:{ln}')
    if kind == 'gen': e['gen'] = True
    else: e['hand'] = True

def domain(k):
    m = re.match(r'/api/(v3/)?(companies/\{\}/)?([^/{]+)', k)
    if not m: return 'other'
    v3 = 'v3/' if m.group(1) else ''
    comp = 'companies/self/' if m.group(2) else ''
    d = m.group(3)
    if d == 'companies' and not comp:
        return 'v3/companies' if v3 else 'companies'
    return v3 + comp + d
groups = collections.OrderedDict()
for k, e in eps.items():
    groups.setdefault(domain(k), []).append((k, e))
tot = 0
for g in sorted(groups):
    print(f'### {g}  ({len(groups[g])})')
    for k, e in sorted(groups[g]):
        tot += 1
        p = sorted(e['paths'], key=len)[-1] if e['gen'] else sorted(e['paths'])[0]
        genp = [x for x in e['paths'] if '{' in x and not re.search(r'\{[a-z]\}', x)]
        if genp: p = sorted(genp)[0]
        src = ('G' if e['gen'] else '') + ('H' if e['hand'] else '')
        print(f"{'/'.join(sorted(e['methods'])) or '-'}\t{p}\t{src}\t{'; '.join(dict.fromkeys(e['ops']))}\t{', '.join(e['refs'][:3])}")
print('TOTAL', tot, file=sys.stderr)
