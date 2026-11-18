#!/usr/bin/env python3
"""Extract every internal /api/... path from the cargox.digital Vue bundle (app + lazy chunks).

Two sources:
 1. orval-generated client: `(0, X.request)({ url: <expr>, method: "M", ... })` followed by `t.<opName> = <var>`
 2. everything else: any string literal containing "/api/" (hand-written axios calls, constants, computed URLs);
    the HTTP verb is taken from a preceding `.get(`/`.post(`/`.patch(`/`.put(`/`["delete"](` on the same line if present.
Output: TSV to stdout: source  line  method  normalized_path  opName
"""
import re, sys, glob, os, json

BASE = '/home/user/CargoX/research/corpus/bundles/documents-app'
files = [os.path.join(BASE, 'app.d1a54b45.js.pretty')] + sorted(glob.glob(os.path.join(BASE, 'lazy-chunks', '*.pretty')))

STR = r'"(?:[^"\\]|\\.)*"'

def normalize(expr, varmap):
    """turn  "/a/".concat(n, "/b/")  or "/a/" + n + "/b"  into /a/{n}/b"""
    toks = re.findall(r'"(?:[^"\\]|\\.)*"|[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*|[(),+\[\]]', expr.strip())
    out = []
    for i, t in enumerate(toks):
        nxt = toks[i+1] if i + 1 < len(toks) else ''
        if t.startswith('"'):
            out.append(t[1:-1])
        elif t in '(),+[]':
            continue
        else:
            if nxt == '(':          # function call name (concat, encodeURIComponent, ...)
                continue
            last = t.split('.')[-1]
            if last == 'concat':
                continue
            name = varmap.get(t, last)
            out.append('{%s}' % name)
    return ''.join(out)

rows = []
for f in files:
    src = os.path.basename(f).replace('.js.pretty', '')
    if src.startswith('app.'):
        src = 'app'
    text = open(f, encoding='utf-8', errors='replace').read()
    lines = text.split('\n')
    # line offsets
    offs = [0]
    for l in lines:
        offs.append(offs[-1] + len(l) + 1)
    import bisect
    def lineno(pos):
        return bisect.bisect_right(offs, pos)
    gen_spans = []
    # 1. generated client
    for m in re.finditer(r'\.request\)\(\{\s*url:\s*(.+?),\s*\n\s*method:\s*"(\w+)"', text):
        url_expr, method = m.group(1), m.group(2)
        # function start: look back for 'function(' within 600 chars to build var map
        back = text[max(0, m.start()-700):m.start()]
        fstart = back.rfind('function(')
        body = back[fstart:] if fstart >= 0 else back
        varmap = {}
        for vm in re.finditer(r'\b([A-Za-z_$][\w$]*)\s*=\s*[a-z]\.([A-Za-z_]\w*)\b', body):
            varmap[vm.group(1)] = vm.group(2)
        path = normalize(url_expr, varmap)
        # op name: next "t.<name> = <ident>;" after match
        after = text[m.end():m.end()+1500]
        om = re.search(r'\bt\.([A-Za-z_]\w*)\s*=\s*[A-Za-z_$][\w$]*;', after)
        op = om.group(1) if om else ''
        # params present?
        seg = text[m.end():m.end()+300]
        extra = []
        for k in ('params', 'data', 'headers', 'responseType'):
            if re.search(r'^\s*,?\s*' + k + r'\s*:', seg.split('})')[0], re.M) or (k + ':') in seg.split('})')[0]:
                extra.append(k)
        rows.append((src, lineno(m.start()), method, path, op, 'gen', ','.join(extra)))
        gen_spans.append((m.start(), m.end()))
    # 2. all other string literals with /api/
    for m in re.finditer(r'"(?:[^"\\\n]|\\.)*?/api/(?:[^"\\\n]|\\.)*"', text):
        if any(a <= m.start() <= b for a, b in gen_spans):
            continue
        ln = lineno(m.start())
        line = lines[ln-1]
        # take the full expression from the literal to end-of-call on the line
        col = m.start() - offs[ln-1]
        rest = line[col:]
        # cut at first ')' that closes concat chain roughly: take up to ', {' or ');' etc
        expr_m = re.match(r'("(?:[^"\\]|\\.)*"(?:\s*\.concat\([^()]*(?:\([^()]*\))?[^()]*\)|\s*\+\s*(?:"(?:[^"\\]|\\.)*"|[\w$.\[\]]+(?:\([^()]*\))?))*)', rest)
        expr = expr_m.group(1) if expr_m else m.group(0)
        pre = line[:col]
        mm = re.search(r'(?:\.|\[")(get|post|patch|put|delete|head)"?\]?\(\s*$', pre)
        method = mm.group(1).upper() if mm else ''
        if not method:
            km = re.search(r'(\w+)\s*:\s*$', pre)
            method = ('const:' + km.group(1)) if km else '?'
        path = normalize(expr, {})
        rows.append((src, ln, method, path, '', 'lit', ''))

for r in rows:
    print('\t'.join(str(x) for x in r))
