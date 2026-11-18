#!/usr/bin/env python3
"""Generate the domain-grouped compact schema catalogue embedded in 07_api_and_data_model.md (section 5).

Usage: python3 gen_07_schema_groups.py OUT_DIR
Writes schemas_A.md, schemas_B.md, schemas_C.md. Every component schema of every spec is emitted exactly once
(the script aborts if a schema is not assigned to a group). Format per schema:
  - **Name** — `field`*:type (flags)   * = required; flags: ro=readOnly, wo=writeOnly, null=nullable, ≤n=maxLength, default=
Enums are listed with all values.
"""
import json, os, re, sys

API = '/home/user/CargoX/research/corpus/api/'
OUT = sys.argv[1]
REF = '#/components/schemas/'


def rn(r):
    return r[len(REF):] if r.startswith(REF) else r


def t(p):
    if not isinstance(p, dict) or not p:
        return 'any'
    if '$ref' in p:
        return rn(p['$ref'])
    for c in ('allOf', 'oneOf', 'anyOf'):
        if c in p:
            xs = [t(x) for x in p[c] if not (isinstance(x, dict) and x.get('type') == 'null')]
            nul = any(isinstance(x, dict) and x.get('type') == 'null' for x in p[c])
            return '\\|'.join(xs) + ('?' if nul else '')
    ty = p.get('type', 'any')
    if isinstance(ty, list):
        ty = '\\|'.join(x for x in ty if x != 'null')
    if ty == 'array':
        return t(p.get('items')) + '[]'
    if 'enum' in p:
        return 'enum(' + '\\|'.join(str(v) for v in p['enum'] if v is not None) + ')'
    if ty == 'object':
        return 'object'
    if 'format' in p:
        return {'uuid': 'uuid', 'date-time': 'datetime', 'binary': 'file', 'email': 'email', 'uri': 'uri'}.get(p['format'], ty + '(' + p['format'] + ')')
    return ty


def flags(p, req):
    f = []
    if p.get('readOnly'):
        f.append('ro')
    if p.get('writeOnly'):
        f.append('wo')
    if p.get('nullable') or (isinstance(p.get('type'), list) and 'null' in p['type']):
        f.append('null')
    if 'maxLength' in p:
        f.append('≤%s' % p['maxLength'])
    if 'minLength' in p and p['minLength'] > 1:
        f.append('≥%s' % p['minLength'])
    if 'pattern' in p:
        f.append('/%s/' % p['pattern'].replace('|', '\\|'))
    if 'default' in p:
        f.append('default=' + json.dumps(p['default'])[:40].replace('|', '\\|'))
    return ('*' if req else ''), (' (' + ', '.join(f) + ')' if f else '')


def enum_labels(s):
    return {m.group(1): m.group(2).strip() for m in re.finditer(r'\*\s+`([^`]*)`\s+-\s+(.*)', s.get('description') or '')}


def render(spec, groups, fname):
    d = json.load(open(API + spec))
    S = d['components']['schemas']
    assigned = [n for _, names in groups for n in names]
    missing = sorted(set(S) - set(assigned))
    extra = sorted(set(assigned) - set(S))
    if missing or extra:
        raise SystemExit(f'{spec}: unassigned={missing} unknown={extra}')
    L = []
    for gname, names in groups:
        L.append(f'**{gname}**')
        L.append('')
        for n in names:
            s = S[n]
            if 'enum' in s:
                if n == 'CountryEnum':
                    L.append(f'- `{n}` (enum, {len(s["enum"])} ISO-3166-1 alpha-2 codes incl. `KW`, `EG`, `AE`, `SI`; full list in 07b)')
                    continue
                lab = enum_labels(s)
                vals = ', '.join(f'`{v}`' + (f' ({lab[str(v)]})' if str(v) in lab and lab[str(v)].replace('_', ' ').upper() != str(v).replace('_', ' ').upper() else '') for v in s['enum'])
                L.append(f'- `{n}` (enum {s.get("type", "")}): {vals}')
                continue
            if s.get('type') == 'array':
                L.append(f'- **{n}** = array of `{t(s.get("items"))}` (minItems={s.get("minItems", 0)})')
                continue
            req = set(s.get('required', []))
            parts = []
            for f, p in s.get('properties', {}).items():
                rq, fl = flags(p, f in req)
                parts.append(f'`{f}`{rq}:{t(p)}{fl}')
            desc = (' — _' + re.sub(r'\s+', ' ', s['description']).strip()[:160] + '_') if s.get('description') and 'enum' not in s else ''
            L.append(f'- **{n}**{desc}: ' + ', '.join(parts))
        L.append('')
    open(os.path.join(OUT, fname), 'w').write('\n'.join(L) + '\n')
    return len(assigned)


GROUPS_A = [
    ('A-1 Company / organisation', ['CompanyDto', 'CompanyTicker', 'CompanyTickerRequest', 'CompanyCreditsBalanceDto',
                                     'PerCompanyPermissionsDto', 'ConnectedCompanyDetails', 'CountryEnum']),
    ('A-2 Users, preferences, blockchain keys', ['User', 'UserRequest', 'UserData', 'UserDto', 'UserTicker', 'UserTickerRequest',
                                                 'UserDepartment', 'UserDepartmentRequest', 'UserSecuritySettings',
                                                 'UserSecuritySettingsRequest', 'LocaleEnum', 'BlockchainKeyDto']),
    ('A-3 Inboxes and contacts (address book)', ['InboxDto', 'InboxWithCompany', 'InboxWithCompanyRequest', 'ContactDto',
                                                 'CreateContactIntegrationsDtoRequest', 'ContactGrantIntegrationsDtoRequest',
                                                 'ContactGrantIntegrationsDtoStatusEnum', 'InviteDto', 'ProcessedInvitesDto']),
    ('A-4 Envelopes (incl. Egypt ACI specialisation)', ['EnvelopeDto', 'EnvelopeDtoTypeEnum', 'EnvelopeDtoSpecializationTypeEnum',
                                                        'EnvelopeDtoPayToCollectResponseEnum', 'SimpleEnvelope', 'SimpleEnvelopeRequest',
                                                        'SimpleEnvelopeSpecializationTypeEnum', 'ForwardEnvelopeIntegration',
                                                        'ForwardEnvelopeIntegrationRequest', 'ForwardEnvelopeIntegrationTypeEnum',
                                                        'PayToCollectResponseB87Enum', 'EnvelopeTransferPrice',
                                                        'StandardEnvelopeIntegrationRequest', 'SimpleStandardEnvelopeIntegrationRequest',
                                                        'AcidEnvelopeIntegrationRequest', 'SimpleAcidEnvelopeIntegrationRequest',
                                                        'ACIFilingNotificationStatus']),
    ('A-5 Attachments, document tokens, documents, document types, validation, OCR',
     ['Attachment', 'AttachmentRequest', 'AttachmentDto', 'DocumentToken', 'DocumentTokenRequest', 'Document', 'DocumentRequest',
      'DocumentType', 'BlockchainSupportEnum', 'StorageTypeEnum', 'AttachmentThirdPartyValidation',
      'AttachmentThirdPartyValidationRequest', 'AttachmentThirdPartyValidationStatusEnum', 'ThirdPartyEnum', 'OCRReview',
      'OCRReviewRequest', 'OCRReviewStatusEnum']),
    ('A-6 Signing, relaying, blockchain transactions, audit log',
     ['UnsignedEnvelopeDto', 'UnsignedDocument', 'UnsignedDocumentDto', 'SignedEnvelopeDataRequest', 'SignedDocumentDataRequest',
      'RemoteSignedEnvelopeDataRequest', 'RemoteSigningAccess', 'RemoteSigningAccessRedirectRequest',
      'GenerateDocumentHashesRequest', 'RelayDataDto', 'RelayTransaction', 'Transaction', 'TransactionRequest',
      'TransactionStatusEnum', 'AuditLogDto', 'AuditLogDtoActionEnum']),
    ('A-7 eBL (structured bill of lading bound to a document token)',
     ['EBLDocument', 'EBLDocumentRequest', 'EblParty', 'EblPartyRequest', 'EblPartyTypeEnum', 'EblStateEnum', 'EndorsementTypeEnum']),
    ('A-8 DCSA interoperability (carrier issuance / surrender, HMM profile)',
     ['HMMIssuanceRequestDTORequest', 'HMMIssueToDTORequest', 'DocumentDTORequest', 'DocumentPartyDTORequest', 'PartyDTORequest',
      'PartyCodeDTORequest', 'PartyFunctionEnum', 'CodeListNameEnum', 'SendToPlatformEnum', 'SupportingDocumentDTORequest',
      'SurrenderResponseFromCarrierDtoRequest', 'SurrenderResponseFromCarrierDtoActionEnum', 'LegacyDcsaErrorResponseDto',
      'ErrorDTO', 'HttpMethodEnum']),
    ('A-9 Delegations (company acting for another company, payee)',
     ['Delegation', 'DelegationRequest', 'DelegationDto', 'DelegationPayeeChangeRequest', 'DelegationPayeeChangeStatusEnum']),
    ('A-10 Rules, rule actions (webhooks) and in-app notifications',
     ['integrations_rule_serializer', 'IntegrationsRule', 'RuleAction', 'RuleActionChild', 'RuleActionDto', 'RuleActionHeader',
      'RuleActionHeaderRequest', 'RuleActionTypeEnum', 'Type5feEnum', 'CreateRuleDtoRequest', 'CreateRuleActionDtoRequest',
      'AddRuleActionDtoRequest', 'PatchedUpdateRuleDtoRequest', 'PatchedUpdateRuleActionDtoRequest', 'EventEnum',
      'Notification', 'NotificationRequest', 'NotificationData', 'NotificationDataRequest', 'NotificationTypeEnum']),
    ('A-11 Registration tokens (onboarding/consent) and OAuth',
     ['RegistrationTokenDto', 'RegistrationTokenRequestDtoRequest', 'RegistrationAllowedForEnum', 'Token', 'TokenDataRequest',
      'GrantTypeEnum', 'Introspection', 'IntrospectionDataRequest']),
]

GROUPS_B = [
    ('B-1 Abu Dhabi Customs (ADC) filings', ['FilingRequest', 'CreateFilingDocument', 'ADCFiling', 'FilingDocument', 'FailedFilingCreation',
                                             'ADCDeclarationType', 'ADCDocumentType', 'ADCFilingState', 'CreatedDocument',
                                             'UploadADCDocument', 'FilingsList', 'RequestSigningChallenges',
                                             'PreparedSigningChallenges', 'SigningChallenge', 'UnsuccessfulChallenge',
                                             'UnsuccessfulChallengeReason', 'SignedData']),
    ('B-2 UAE MPCI (Maritime pre-arrival cargo information) filings',
     ['MPCIIntegratorCreateFilingRequest', 'MPCIIntegratorCreateFilingWithCuscarRequest', 'MPCIIntegratorUpdateFilingRequest',
      'MPCIIntegratorUpdateFilingWithCuscarRequest', 'CreatedFilingResponse', 'PreValidationFailedResponse',
      'MpciFilingDetailsResponse', 'MPCIAuditLogResponse', 'MPCIAttachmentResponse', 'MPCIAttachmentPayload', 'AttachmentStatus',
      'Action', 'OperatorType', 'TermsAndConditions', 'FilingsListQueryParameters']),
    ('B-3 eBL v1 (integrator eBL API)', ['EblDocumentData', 'PagedEblDocumentData', 'EblPartyData', 'EBLPartyType', 'EBLState',
                                         'EndorsementType', 'EblSendCopyRequest', 'EblSigningDataRequest', 'EblSigningData',
                                         'IntegrationsEBLActionType', 'DocumentTokenTransactionType', 'Input']),
    ('B-4 Organisations lookup / subscription', ['ExporterLookupRequest', 'ExporterLookupResponse', 'ExporterLookupDetails',
                                                 'NotFoundErrorResponse', 'MergedErrorResponse', 'FindCompaniesRequest',
                                                 'FindCompaniesResponse', 'FindCompaniesMetaResponse']),
    ('B-5 Errors', ['ErrorResponse']),
]

GROUPS_C = [
    ('C-1 Company management (inbox registration on-chain)', ['CompanyCreationData', 'CompanyDetail', 'CreateCompanyResponse',
                                                              'UserCreationData', 'UserDeletionData']),
    ('C-2 Cases, envelopes, documents', ['CaseDetail', 'UpdateCase', 'CreateEnvelope', 'EnvelopeDetail', 'EBLEnvelopeAction',
                                        'EBLTransaction', 'EBLActions', 'CreateDocumentMetadata', 'DocumentListDetail',
                                        'SupportingDocument', 'CodeListName']),
    ('C-3 DCSA party model', ['ActorParty', 'RecipientParty', 'RepresentedParty4', 'RepresentedParty5', 'IdentifyingCode',
                              'TaxLegalReference']),
    ('C-4 eBL data and DCSA transaction chain (audit log)', ['Ebl', 'TransactionChain', 'TransactionChainItem']),
    ('C-5 Blockchain transaction management', ['PreprocessedTransactionData', 'SignedTransactionData', 'Signature',
                                               'TransactionData', 'TransactionStatus']),
    ('C-6 Administration, rules and webhook payloads', ['AdminAccountCreationRequest', 'AdminAccountCreationResponse', 'CreateRule',
                                                        'UpdateRule', 'RuleDetail', 'RuleHeader', 'RuleAction', 'RuleEvent',
                                                        'EnvelopeReceivedWebhookPayload', 'EnvelopeReceivedData',
                                                        'BlockchainFinishedWebhookPayload', 'BlockchainFinishedData']),
    ('C-7 Errors', ['Error']),
]

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    print('A', render('openapi_integrations.json', GROUPS_A, 'schemas_A.md'))
    print('B', render('openapi_integrators_ninja.json', GROUPS_B, 'schemas_B.md'))
    print('C', render('openapi_bdt_ninja.json', GROUPS_C, 'schemas_C.md'))
