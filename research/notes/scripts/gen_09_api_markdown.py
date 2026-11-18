#!/usr/bin/env python3
"""Render the consolidated endpoint list (output of gen_09_api_table.py) as markdown tables grouped by business domain."""
import re, sys, collections
lines = open(sys.argv[1]).read().split('\n')
rows = []
for l in lines:
    if not l or l.startswith('###'): continue
    p = l.split('\t')
    if len(p) < 5: continue
    rows.append(p)
def bdomain(path):
    p = path
    rules = [
        (r'^/api/adminx', 'Back-office (adminx)'),
        (r'^/api/(subscriptions|billing)|/payment-intents|/proforma-invoices|/invoices|^/api/invoices|/units|/transfer-price|/transfers-units-spent|/company-units-spent|/referrals|/credit-packages|/payment-types|/forex|/promotions|number2words|/additional-billing-address|/has-paid-invoice|bank-reverification|/additional-vat', 'Monetisation / billing / tax'),
        (r'company-statistics|aggregate-statistics|/counts/|/filings/statistics', 'Statistics & reports'),
        (r'^/api/company-network|^/api/company-merge', 'Company network & merge'),
        (r'^/api/company-security|^/api/external-auth|/login-attempt|/jwt-token|/tfa/|/login-challenge|/sso/|get-temporary-login-token|/login-token/|/password/|forgotten-password|reset-codes|contact-consent', 'Auth, sessions & security'),
        (r'^/api/filings|adc-crn|/aci-filing|/v3/aci/|aci-validation|internal-api|/fiata', 'Filings & customs (ADC, MPCI, ACI, FIATA)'),
        (r'/notifications|/rules|top-bar-notification|close-popup|close-top-bar|/changelog', 'Notifications, rules & announcements'),
        (r'/audit-log', 'Audit log'),
        (r'/contacts|/external-contacts|/invitations|/delegations|/lookup/', 'Contacts, invitations & delegations'),
        (r'login-with-cargox|connected-applications|authorization-code-apps|/v3/apps|registrations/companies/tokens|^/oauth', 'Apps / OAuth / 3rd-party access'),
        (r'ocr-reviews', 'OCR pre-check (TradeSun)'),
        (r'structured-documents|/location/', 'Structured documents (Document Creator)'),
        (r'/ebl|/inboxes|/attachments|/envelopes|/search/|/media-files|pending-docs|/blockchain/|/relay|/logos', 'Envelopes, documents, eBL & blockchain'),
        (r'/users|/user/|user-status|department|phone-numbers|/registrations|/v3/companies/?$|/v3/companies/\{|/v3/companies/list|short-id|/company/validate|/verify/|details-change|company-details-field-history|accept-terms|accept-dpa|dpa', 'Company & user administration'),
        (r'.*', 'Platform config & collections'),
    ]
    for rx, name in rules:
        if re.search(rx, p): return name
order = ['Company & user administration','Monetisation / billing / tax','Statistics & reports','Company network & merge','Auth, sessions & security','Notifications, rules & announcements','Audit log','Contacts, invitations & delegations','Apps / OAuth / 3rd-party access','Back-office (adminx)','Filings & customs (ADC, MPCI, ACI, FIATA)','OCR pre-check (TradeSun)','Structured documents (Document Creator)','Envelopes, documents, eBL & blockchain','Platform config & collections']
g = collections.OrderedDict((k, []) for k in order)
for r in rows:
    g[bdomain(r[1])].append(r)
out = []
out.append('| Business domain | Endpoint groups | Methods (operations) |')
out.append('|---|---|---|')
tot_ops = 0
for k, rs in g.items():
    n_ops = sum(max(1, len(r[0].split('/'))) if r[0] != '-' else 1 for r in rs)
    tot_ops += n_ops
    out.append(f'| {k} | {len(rs)} | {n_ops} |')
out.append(f'| **Total** | **{len(rows)}** | **{tot_ops}** |')
out.append('')
for k, rs in g.items():
    if not rs: continue
    out.append(f'#### {k} ({len(rs)} paths)')
    out.append('')
    out.append('| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |')
    out.append('|---|---|---|---|---|')
    for r in sorted(rs, key=lambda x: x[1]):
        m, p, src, ops, ev = r[0], r[1], r[2], r[3], r[4]
        ops = re.sub(r'\b(GET|POST|PUT|PATCH|DELETE) ', '', ops)
        p = p.replace('|', '\\|')
        out.append(f'| {m} | `{p}` | {src} | {ops} | {ev} |')
    out.append('')
print('\n'.join(out))
