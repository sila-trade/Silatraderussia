# Incident response

## Report

Anyone who sees something wrong reports it at once to the information security officer (security@ the company's
domain, or the owner directly). Outsiders report through `/.well-known/security.txt` and the disclosure policy.

## Severity

| Level | Examples | Response |
|---|---|---|
| Critical | Users' documents or personal data exposed; a key compromised; records altered | At once, around the clock; regulators' clocks start |
| High | An account taken over; a vulnerability exploitable from outside; the service down | Within 4 hours |
| Medium | A vulnerability needing access or user action; a supplier incident without data exposure | Within 1 working day |
| Low | A weakness with no exploitation path | Within the vulnerability deadlines (policies.md §6) |

## Steps

1. **Contain**: revoke sessions (Keycloak and Sila's own), disable the account or the key (a person's chain key is
   disabled on chain by removing them from the team), block the route if needed, preserve logs.
2. **Assess**: what, whose data, since when; from the audit log, request logs, the ledger and the chain.
3. **Notify**:
   - **Roskomnadzor**: a personal data breach within **24 hours** of becoming aware, and its findings within 72 hours (152-ФЗ, ст. 21 п. 3.1).
   - **EU or UK data protection authority**: within **72 hours** where EU or UK people's data is affected (GDPR Art. 33).
   - **The people affected**, without undue delay when the risk to them is high (GDPR Art. 34), and the companies whose
     files were affected.
   - **Customs and the controlling bodies** when their shared files are affected.
   - **The police** for criminal acts (Criminal Code, Art. 272–274).
4. **Eradicate and recover**: fix the cause, rotate the secrets involved, restore from backup if needed
   (`continuity.md`), verify the ledger (`/api/ledger/check`).
5. **Learn**: a written review within 10 working days: timeline, cause, what stops it recurring; actions tracked to
   closure; this procedure updated.

## Playbooks

- **Account takeover**: end the person's sessions in Keycloak and Sila; reset credentials; review their actions in
  the audit log since the first suspicious sign-in; tell their company's admin.
- **Secret exposed** (repository, log, message): rotate it at once at the provider; review its use since exposure;
  purge it from where it appeared where possible.
- **Chain key compromised**: disable the key on chain (`disableKey`), or deregister the company's inbox; rotate the
  seed's derived keys for the company; for the relayer, revoke its roles from the contract's admin (multisig) and set a
  new relayer.
- **Malicious upload found later**: remove the blob from every file, tell everyone it reached, add the signature to
  the scan, review how it passed.
- **Supplier incident**: follow the supplier's notice; assess our exposure; notify as above if personal data is involved.

## Records

Every incident: when detected, by whom, severity, decisions and who made them, notifications with their times, the
review. Kept with this system for at least 5 years.
