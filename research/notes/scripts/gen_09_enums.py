#!/usr/bin/env python3
"""Dump the orval-generated TypeScript enums (t.Name = {...}) from the cargox.digital app bundle."""
import re, sys
f = '/home/user/CargoX/research/corpus/bundles/documents-app/app.d1a54b45.js.pretty'
lines = open(f, encoding='utf-8').read().split('\n')
out = []
i = 0
while i < len(lines):
    m = re.match(r'\s*(?:var [a-zA-Z_$]+ = )?t\.([A-Z][A-Za-z0-9]+) = \{\s*$', lines[i]) or re.search(r't\.([A-Z][A-Za-z0-9]+) = \{\s*$', lines[i])
    if m:
        name = m.group(1); start = i + 1
        vals = []
        j = i + 1
        while j < len(lines) and not re.match(r'\s*\}', lines[j]):
            vm = re.match(r'\s*"?([^":]+)"?\s*:\s*(.+?),?\s*$', lines[j])
            if vm:
                k = vm.group(1).strip(); v = vm.group(2).strip().rstrip(',').strip('"')
                vals.append(v if k == v else f'{k}={v}')
            j += 1
        out.append((start, name, vals))
        i = j
    i += 1
for start, name, vals in out:
    print(f'{start}\t{name}\t{len(vals)}\t' + ', '.join(vals))
