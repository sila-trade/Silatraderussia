#!/usr/bin/env python3
"""Generate mechanical fragments embedded in 07_api_and_data_model.md (endpoint tables, enum catalogue,
Postman catalogue, document-type catalogue). Output dir = argv[1]."""
import json, sys, re, os, collections
OUT = sys.argv[1]
API = '/home/user/CargoX/research/corpus/api/'
REF = '#/components/schemas/'
def rn(r): return r[len(REF):] if r.startswith(REF) else r
def esc(s): return re.sub(r'\s+', ' ', str(s or '').replace('|', '\\|')).strip()

def tstr(p):
    if not p: return 'any'
    if '$ref' in p: return rn(p['$ref'])
    for c in ('allOf', 'oneOf', 'anyOf'):
        if c in p:
            xs = [tstr(x) for x in p[c] if x.get('type') != 'null']
            return ' \\| '.join(xs) + (' \\| null' if any(x.get('type') == 'null' for x in p[c]) else '')
    t = p.get('type')
    if t == 'array': return 'array<' + tstr(p.get('items')) + '>'
    if 'enum' in p: return 'enum'
    return (t or 'any') + (f'({p["format"]})' if 'format' in p else '')

PURPOSE_A = {
 'getAttachmentAuditLogs': 'Audit trail of one attachment (upload / create_on_blockchain / transfer / reject / accomplish / destroy) incl. blockchain record URL and delegation',
 'api_v3_integrations_attachments_file_retrieve': 'Stream the attachment file with correct Content-Type; `watermark=true` returns the watermarked (copy) rendering',
 'api_v3_integrations_companies_list': 'List all companies managed by the calling 3rd-party system (incl. inboxes, users, delegations)',
 'api_v3_integrations_companies_retrieve': 'One managed company (full CompanyDto)',
 'api_v3_integrations_companies_third_party_permissions_retrieve': 'Which per-company permissions the company granted to this 3rd-party system',
 'api_v3_integrations_companies_units_balance_retrieve': 'Units (credits) balance and reserved credits of a managed company',
 'api_v3_integrations_companies_users_list': 'Users of a managed company',
 'api_v3_integrations_contacts_list': 'Address-book contacts (inbox-to-inbox connections) of a managed company',
 'api_v3_integrations_contacts_create': 'Send contact invitations by e-mail on behalf of a managed company',
 'api_v3_integrations_contacts_retrieve': 'One contact',
 'api_v3_integrations_contacts_grant_create': 'Accept or reject a pending contact invitation on behalf of `accepting_company_id`',
 'requestIssueEbl': 'Carrier-to-platform eBL issuance (DCSA_EBL_ISS 3.0.0-Beta-1, HMM profile). Accepted once per transportDocumentReference; result confirmed asynchronously',
 'surrenderRequestResponses': 'Carrier answers a surrender request (DCSA_SUR_RSP): SURR=accept, SREJ=reject; signed via X-Signature header',
 'getPlatformConnection': 'Read the company\'s connection to an external eBL platform/code provider',
 'createPlatformConnection': 'Create a connection between the company and an external platform (receiver)',
 'deletePlatformConnection': 'Delete a platform connection',
 'getEnvelopeList': 'Paged envelope list for a managed company, filtered by folder (inbox/sent/draft/archived), ownership and date window',
 'getEnvelope': 'One envelope; also callable with the remote-signing JWT',
 'getTransferPrice': 'Price (units) to issue/transfer this envelope and required regular (non-promotional) units',
 'createAciEnvelope': 'Create Egypt ACI (ACID) envelope WITHOUT hashes — signing offloaded to the user (remote signing)',
 'createAciEnvelopeForSigning': 'Create Egypt ACI envelope AND return per-document relayed-transaction hashes for the given ethereum_address to sign',
 'issueEnvelope': 'Submit signatures of document hashes → issue on blockchain and send envelope (empty list for non-blockchain docs)',
 'createStandardEnvelope': 'Create standard envelope WITHOUT hashes (remote signing / non-blockchain docs)',
 'createStandardEnvelopeForSigning': 'Create standard envelope AND return per-document hashes to sign',
 'api_v3_integrations_filings_adc_documents_download_retrieve': 'Download a document belonging to an ADC (Abu Dhabi Customs) filing',
 'api_v3_integrations_forward_envelope_create': 'Forward an existing (received) envelope to another recipient, optionally adding documents',
 'api_v3_integrations_notifications_rule_actions_create': 'Add an action to a rule created by this app',
 'api_v3_integrations_notifications_rule_actions_partial_update': 'Update a rule action (type/data/headers)',
 'api_v3_integrations_notifications_rule_actions_destroy': 'Delete a rule action',
 'api_v3_integrations_notifications_rules_list': 'List rules created by this app for a company',
 'api_v3_integrations_notifications_rules_create': 'Create rule + actions (webhook subscription)',
 'api_v3_integrations_notifications_rules_retrieve': 'One rule',
 'api_v3_integrations_notifications_rules_partial_update': 'Rename/enable/disable/change event of a rule',
 'api_v3_integrations_notifications_rules_destroy': 'Delete a rule',
 'getRegistrationTokenList': 'List registration (onboarding/consent) tokens created by this app; filter `finished`',
 'createRegistrationToken': 'Create an onboarding/consent link (`registration_url`) pre-filled with company/user data',
 'getRegistrationToken': 'Poll one registration token (finished?)',
 'generateDocumentHashes': 'Remote-signing step 2: compute per-document hashes for `signing_ethereum_address`',
 'issueDocuments': 'Remote-signing step 3: submit signatures; envelope issued/sent',
 'requestAccessForRemoteSigning': 'Remote-signing step 1: integrator obtains a short-lived signing JWT + signing page path for a specific user/envelope',
 'api_v3_integrations_rules_list': 'DEPRECATED legacy rules list for a managed company',
 'api_v3_integrations_rules_create': 'DEPRECATED legacy rule create',
 'api_v3_integrations_rules_retrieve': 'DEPRECATED legacy rule read',
 'api_v3_integrations_rules_update': 'DEPRECATED legacy rule replace',
 'api_v3_integrations_rules_partial_update': 'DEPRECATED legacy rule patch',
 'api_v3_integrations_rules_destroy': 'DEPRECATED legacy rule delete',
 'getUser': 'One user of a managed company',
 'api_v3_integrations_users_blockchain_keys_list': 'A user\'s blockchain (login/signing) keys: address, type, relay nonce, active',
 'oauth_introspect_retrieve': 'RFC 7662-style token introspection (GET ?token=)',
 'oauth_introspect_create': 'Token introspection (POST token=)',
 'oauth_revoke_token_create': 'Revoke an access/refresh token (RFC 7009 style)',
 'oauth_token_create': 'OAuth2 token endpoint (grant_type password | client_credentials in spec; authorization_code/refresh also used per docs)',
}

def op_rows(spec_file, letter, purpose=None):
    d = json.load(open(API + spec_file))
    S = d['components']['schemas']
    rows = []
    i = 0
    for path, item in d['paths'].items():
        for m, op in item.items():
            i += 1
            params = []
            for p in op.get('parameters', []):
                params.append(f'{p["in"][0]}:`{p["name"]}`' + ('*' if p.get('required') else ''))
            req = ''
            rb = op.get('requestBody')
            if rb:
                ct = list(rb['content'].keys())
                sch = rb['content'][ct[0]]['schema']
                name = tstr(sch)
                fields = ''
                target = S.get(name) if '$ref' in sch else (S.get(rn(sch['items']['$ref'])) if sch.get('type') == 'array' and '$ref' in sch.get('items', {}) else sch)
                if target and 'properties' in target:
                    rq = set(target.get('required', []))
                    fields = ', '.join(('**' + k + '**') if k in rq else k for k in target['properties'])
                req = f'`{name}` ({"/".join(c.split("/")[-1] for c in ct)})' + (f': {fields}' if fields else '')
            resp = []
            for code, r in op.get('responses', {}).items():
                c = r.get('content', {})
                if c:
                    s = list(c.values())[0].get('schema')
                    resp.append(f'{code}→{tstr(s)}')
                else:
                    resp.append(code)
            sec = '/'.join(sorted({k for s in op.get('security', []) for k in s.keys()})) or '—'
            pur = (purpose or {}).get(op.get('operationId')) or esc(op.get('summary') or op.get('description') or '')
            dep = ' **(deprecated)**' if op.get('deprecated') else ''
            rows.append(f'| {letter}{i} | {m.upper()} | `{path}` | {esc(pur)}{dep} | {sec} | {" ".join(params) or "—"} | {req or "—"} | {"; ".join(resp)} |')
    hdr = '| # | Method | Path | Purpose | Auth | Params (p=path,q=query,h=header; *=required) | Request body (schema: **required** fields) | Responses (code→schema) |\n|---|---|---|---|---|---|---|---|'
    return hdr + '\n' + '\n'.join(rows) + '\n'

open(os.path.join(OUT, 'endpoints_A.md'), 'w').write(op_rows('openapi_integrations.json', 'A', PURPOSE_A))
open(os.path.join(OUT, 'endpoints_B.md'), 'w').write(op_rows('openapi_integrators_ninja.json', 'B'))
open(os.path.join(OUT, 'endpoints_C.md'), 'w').write(op_rows('openapi_bdt_ninja.json', 'C'))

# ---------------- enum catalogue ----------------
def enum_labels(s):
    return {m.group(1): m.group(2).strip() for m in re.finditer(r'\*\s+`([^`]*)`\s+-\s+(.*)', s.get('description') or '')}
L = []
for spec_file, letter in (('openapi_integrations.json', 'A'), ('openapi_integrators_ninja.json', 'B'), ('openapi_bdt_ninja.json', 'C')):
    d = json.load(open(API + spec_file))
    S = d['components']['schemas']
    for n in sorted(S, key=str.lower):
        s = S[n]
        if 'enum' not in s or n == 'CountryEnum':
            continue
        lab = enum_labels(s)
        vals = ', '.join(f'`{v}`' + (f' ({lab[str(v)]})' if str(v) in lab and lab[str(v)].upper() != str(v).upper() else '') for v in s['enum'])
        L.append(f'| {letter} | `{n}` | {len(s["enum"])} | {vals} |')
    # inline enums inside properties / parameters
    for n in sorted(S, key=str.lower):
        for f, p in S[n].get('properties', {}).items():
            e = p.get('enum') or next((x.get('enum') for x in p.get('anyOf', []) if isinstance(x, dict) and x.get('enum')), None)
            if e and len(e) <= 120:
                L.append(f'| {letter} | `{n}.{f}` (inline) | {len(e)} | {", ".join("`%s`" % v for v in e)} |')
hdr = '| Spec | Enum | # | Values (label) |\n|---|---|---|---|'
open(os.path.join(OUT, 'enums_spec.md'), 'w').write(hdr + '\n' + '\n'.join(L) + '\n')

# bundle (Orval generated client) enums
src = open('/home/user/CargoX/research/corpus/bundles/documents-app/app.d1a54b45.js.pretty').read().split('\n')
B = []
for i, l in enumerate(src):
    m = re.search(r't\.([A-Za-z0-9_]+Enum) = \{\s*$', l)
    if m:
        vals = []
        j = i + 1
        while not src[j].strip().startswith('}'):
            mm = re.match(r'\s*"?([^":]+)"?\s*:\s*(.+?),?\s*$', src[j])
            if mm: vals.append(mm.group(2).rstrip(',').strip('"'))
            j += 1
        if m.group(1) in ('CountryEnum',):
            continue
        B.append(f'| `{m.group(1)}` | L{i+1} | {len(vals)} | {", ".join("`%s`" % v for v in vals)} |')
open(os.path.join(OUT, 'enums_bundle.md'), 'w').write('| Enum (generated client model) | app.d1a54b45.js.pretty line | # | Values |\n|---|---|---|---|\n' + '\n'.join(B) + '\n')

# ---------------- Postman platform catalogue ----------------
d = json.load(open(API + 'postman_CargoX-Platform-API.postman_collection.json'))
rows = []
def dd(x): return (x.get('content') if isinstance(x, dict) else x) or ''
def walk(items, path):
    for it in items:
        if 'item' in it: walk(it['item'], path + [it['name']]); continue
        r = it['request']; u = r.get('url'); url = (u.get('raw') if isinstance(u, dict) else u).replace('{{baseUrl}}', '')
        url = url.split('?')[0]
        errs = sorted({str(x.get('code')) for x in it.get('response', []) if x.get('code') and int(x.get('code')) >= 400})
        b = r.get('body') or {}
        keys = []
        if b.get('mode') == 'raw' and b.get('raw'):
            try:
                j = json.loads(b['raw']); keys = list(j.keys()) if isinstance(j, dict) else ['[list]']
            except Exception: pass
        for mm in ('formdata', 'urlencoded'):
            keys += [x.get('key') for x in (b.get(mm) or [])]
        rows.append(f'| {r.get("method")} | `/api/v3{url}` | {esc(it["name"])} | {esc(dd(r.get("description")))[:220]} | {", ".join(dict.fromkeys(keys))[:260]} | {", ".join(errs)} |')
walk(d['item'], [])
open(os.path.join(OUT, 'postman_platform.md'), 'w').write('| Method | Path (`:company`/`:inbox`/… accept `self`, `by-id/{id}`, `by-eth-addr/{addr}` …) | Name | Description (truncated) | Body keys | Error codes documented |\n|---|---|---|---|---|---|\n' + '\n'.join(rows) + '\n')
print('ok', len(rows))
