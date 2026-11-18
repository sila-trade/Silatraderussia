# 09 — cargox.digital main app: business, account and admin functionality

Scope: the main Vue 2 SPA at `https://cargox.digital/` (release `v1.288.0`, see `bundles/documents-app/version.js`). This note covers what the app shows and calls for **money** (units, price lists, buying units, invoices, subscriptions, add-ons, postpay, affiliate), **company and user administration** (company details, KYB verification, VAT, users, roles, delegations, contacts, company network, merge, audit log), **security** (company security, sessions), **notifications and automation** (notification centre, rules, statistics), the **back-office ("adminx") surface** visible in the client, and **apps/integrations, whitelabel, i18n and feature flags**.

Note 08 already covers the envelope/document/eBL workflow, the crypto layer, login and the base route map. This note does not repeat those, except where the business logic depends on them.

**Evidence convention (same as note 08).**
- Paths are relative to `research/corpus/bundles/documents-app/`.
- `app:N` means `app.d1a54b45.js.pretty` line N.
- `chunk XXXX:N` means `lazy-chunks/XXXX.*.js.pretty` line N.
- `const` refers to the constants module `91060` at `app:1571-2714`.
- **(inferred)** marks my interpretation. **(live)** marks a public, unauthenticated GET made on 2026-09-30. **(help)** marks a cross-reference to the help-centre corpus (`corpus/help/`).
- Only short identifiers, string literals and enum values are quoted. No proprietary code blocks are reproduced.

**Method and scripts (re-runnable).** All scripts are in `research/notes/scripts/`:

| Script | What it does |
|---|---|
| `gen_09_api_paths.py` | Scans `app` + all 113 lazy chunks. It finds (1) every orval-generated operation, `(0,X.request)({url, method})`, together with its exported `operationId` and path-parameter names, and (2) every other string literal containing `/api/`, taking the HTTP verb from the surrounding axios call. Output: 950 raw rows. |
| `gen_09_api_table.py` | Deduplicates the raw rows. It normalises `by-id/{x}` and `self` so that hand-written and generated URLs merge. Output: **417 distinct paths / ≈476 method+path operations**. |
| `gen_09_api_markdown.py` | Renders §1.6 grouped by business domain. |
| `gen_09_enums.py` | Dumps the **137 exported objects** of the generated TypeScript client (135 enums + `OpenAPI` config + `StatusCodes`) (`t.<Name> = {…}`), listed in Appendix B. |

In addition, the vue-gettext catalogue at `app:80146` was parsed: 2,422 msgids in 12 locales. Every business-relevant lazy chunk was read (the list is at the end of each section).

---

## 0. Executive summary (what matters for a rebuild)

1. **Two backend API styles sit behind one SPA** (§1.2).
   - **(a)** The legacy DRF "v3" REST API: `/api/v3/companies/self/...`, drf-spectacular-style operationIds such as `apiV3CompaniesUsersListList`, `…Enum`-suffixed enums, 223+ operations.
   - **(b)** A newer set of per-domain services mounted at `/api/<domain>/`: `subscriptions`, `invoices`, `billing`, `company-network`, `company-merge`, `company-security`, `external-auth`, `notifications`, `users`, `filings`, `ocr-reviews`, `adminx`. Their operationIds look like `companyNetworkViewsGetMe` and `filingsAdcViewsGetAdcFilings`, i.e. `<module>_views_<function>`, which is the Django-Ninja default **(inferred)**.
   - The client is an **orval-generated TanStack-Query client split per tag** (29 webpack modules, `app:28813-62970`), plus about 200 older hand-written axios calls.
2. **The internal surface is about 9× the public API.** 476 operations are internal. The public `api/openapi_endpoints.txt` has 52 operations under `/api/v3/integrations/*` and `/oauth/*`. Only the DCSA `platform-connection` endpoint is shared verbatim (§1.4).
3. **Money has two layers.**
   - **(1) Pay-per-use "units" (𝕌), 1 𝕌 = 1 USD, stored in millicents** (`UNITS_DENOMINATOR=1e5`, `const`). Units pay for document issue/transfer, ACI envelopes, filings, verification, OCR pre-check and professional services.
     - Unit types: **regular** (bought), **promotional** (free, 3-month validity, only for blockchain document transfers, spent first) and **pooled** (statistics filter `include_pooled_units`). Units can also be **reserved** by pending transactions.
     - Purchase routes: pro-forma + bank transfer (SEPA/SWIFT), Adyen card (hosted redirect), or Freight Pay (PayCargo). There are volume bonus tiers of 2–15% promotional units.
   - **(2) Subscriptions**, launched in 2025, **billed per user license**.
     - Plan names: `FREE, FREE_VIP, FREE_LEGACY, BASIC, STANDARD, PROFESSIONAL, PREMIUM`.
     - Plan types: `CORE` and the add-on type `MPCI_PREPAID_FILINGS`.
     - Charge types: `FLAT | PER_USER`. Intervals: `MONTHLY | YEARLY`.
     - Payable by `CARD | CREDITS | PROFORMA`.
     - Features are unlocked through a map of **35 entitlement keys** (§2.5). The help centre says Basic is free with up to 10 users and Standard has unlimited users priced per user.
4. **Hard-coded price constants in the client** (`PRICING`, `const` ≈`app:2680`), in 𝕌:

   | Item | Price |
   |---|---|
   | eBL (list price) | 10 |
   | Company verification | 15 |
   | ADC export filing | 15 |
   | ADC import filing | 65 |
   | UAE MPCI filing | 2 |
   | Concierge account recovery | 50 |
   | Manual document preparation | 100 |
   | Paper-issue environmental fee | 100 |
   | Consultation call | 250 |
   | Customer internal-process assistance | 500 |
   | Company reactivation | 500 |
   | "Record authenticity on blockchain" for a no-blockchain document | 3 |

   Server-driven prices:
   - eBL prices come from a **monthly volume tier table**, `/api/v3/ebl/ebl-price-table/?month&year`.
   - Per-document-type issue/transfer prices come from `/api/v3/collections/list/`.
5. **KYB = two external checks.** A company is "Verified" only if it has **bank verification** and **3rd-party (Dun & Bradstreet) verification**.
   - **(a) Bank verification:** a bank-wire payment from the company's own account is matched on payee details. It is re-verified every 12 months (flag `enax663_bank_reverification`).
   - **(b) 3rd-party verification** costs 15 regular 𝕌. Two failures lead to a manual document upload.
   - Other checks:
     - Optional VIES VAT verification decides reverse-charge invoicing.
     - Carrier verification (HMM, YM) and Morocco customs verification.
     - Country connectors: UAE Abu-Dhabi-Customs CRN, UAE MPCI ID, TradeGo DCSA party code, Egypt NAFEZA SSO.
   - Changing key company fields voids the verification. Every change goes through a **CargoX-reviewed change request**.
6. **RBAC = 13 role keys** (§3.6) in 7 permission groups, stored as `user.roles[]`.
   - Two keys, `administrator_access` and `document_manager_standard_envelope`, are "blockchain-recorded": they cannot be changed while a key transaction is pending.
   - **Without the `GRANULAR_PERMISSIONS` entitlement (Basic plan) every new user is created with *all* roles**, admin included (chunk 7758:2746-2771).
7. **Company network** is a parent/child (HQ → child companies) hierarchy (flag `kbs_1201_enabled`) with:
   - invites by company or by email, and invite costs;
   - HQ user management of child companies (create/update/delete users, departments, approve/disable their blockchain keys, see login activity and subscription);
   - contact sharing (`share_all | no_sharing`);
   - an HQ-enforced `manageUsers` setting.

   **Company merge** resolves duplicate registrations. Duplicate-group states are `open → sealed → merge_in_progress → merged`. Admins accept or reject, with reasons.
8. **Security features, all Standard-plan entitlements** (help):
   - IP allow-list (single IPs or ranges);
   - approved e-mail domains;
   - additional login security `NONE | APPROVED_DOMAINS | THIRD_PARTY_LOGIN` (Google or Microsoft workspace SSO with home-realm discovery by e-mail);
   - advanced password policy (≥12 characters, lowercase, uppercase, digit and special character);
   - idle-session timeout, enforced client-side via a shared `lastActivity` cookie on `.cargox.digital` plus server logout;
   - force-logout-all, pushed to clients as a WebSocket `single_logout` message.
9. **Automation.** Rules & Filters has 10 events, 3 actions (e-mail list with max 10 addresses, e-mail all users, 1 webhook with custom and secret headers) and an AND/OR condition tree. The same model is exposed publicly under `/api/v3/integrations/rules/`. The notification centre has 42 notification type codes, WebSocket push and deep-link routing.
10. **Back office ("adminx")** is not rendered in this app, but its API is compiled into the shared client (`app:29952-30760`). CargoX staff can:
    - read a company's subscription and its event log;
    - charge credits for upgrades and licenses;
    - edit license counts;
    - configure **postpay** per service (`adc_import`, `adc_export`, `mpci`);
    - mark postpay invoices wait-for-payment or carry-forward;
    - override OCR pre-check review status;
    - use QA helpers to force, renew, retry and suspend.
11. **Tenancy.** `VUE_APP_WHITELABEL_STRATEGY` selects `cargox | est | demo`. The value is sent on every request as `Cargox-Whitelabel-Strategy`.
    - `est` = Egypt Smart Trade (NAFEZA SSO, "eBL envelope" naming).
    - `demo` = a generic "customs authority" demo: ACI allowed everywhere, stricter required documents, and 18 hard-coded demo accounts for a Somalia pilot.
    - A company can also be flagged `is_authority`, i.e. a customs authority account, which hides commercial menus.
    - **This is the direct template for a Kuwait deployment (inferred).**
12. **i18n:** the catalogue has 12 locales (`en_GB, ar_EG, zh_Hans, es_ES, pt_PT, fr_FR, sl_SI, hr_HR, hu_HU, nl_NL, sr_RS, ko_KR`), of which **9 are user-selectable**; hr/hu/sr are partial and hidden. Arabic and Chinese are fully translated (2,421 of 2,422 msgids), and Arabic switches the layout to RTL (§7.5).

---

## 1. Internal API surface

### 1.1 Extraction method

- **Generated operations: 453**, all with unique method+path pairs. Each maps to an exported `operationId` (for example `subscriptionsViewsCreateUpgradePaymentIntent`) and has typed path parameters (for example `{companyId}`, `{postpayConfigId}`).
- **Hand-written calls:** about 200 verb-attributed calls. Nineteen of them have no generated equivalent (§1.5).
- **Other strings:** about 100 URL builders (thumbnails, logos, download links with `?temporaryLoginToken=`) and 8 constants (`app:702-709`).
- **After deduplication:** 417 distinct paths.

### 1.2 Generated-client modules (one module = one OpenAPI tag file)

Grouping by webpack module shows which backend service owns which paths (script output):

| Module (app line) | Ops | Paths | Style |
|---|---|---|---|
| 39571 (`app:28813`) | 22 | `/api/companies/adc-crn/*`, `/api/filings/adc/*` | new ("ninja") |
| 92095 (`app:29952`) | 19 | `/api/adminx/*` | new |
| 48815 (`app:30761`) | 2 | `/api/billing/*` | new |
| 88111 (`app:30916`) | 2 | `/api/filings/available*` | new |
| 77111 (`app:31096`) | 3 | `/api/company-merge/*` | new |
| 15087 (`app:31274`) | 28 | `/api/company-network/*` | new |
| 38237 (`app:32745`) | 9 | `/api/company-security/*` | new |
| 87299 (`app:33429`) | 5 | `/api/external-auth/*` | new |
| 72665 (`app:33793`) | 2 | `/api/filings/statistics*` | new |
| 49221 (`app:34014`) | 2 | `/api/internal-api/*` | new |
| 8821 (`app:34245`) | 7 | `/api/invoices/*` | new |
| (enums `app:34815-39480`) | – | 75 enums, mostly without an `Enum` suffix | new |
| 8079 (`app:39524`) | 21 | `/api/filings/ae/mpci/*` | new |
| 43003 (`app:40524`) | 4 | `/api/notifications/*` | new |
| 2755 (`app:40784`) | 6 | `/api/ocr-reviews/*` | new |
| 14621 (`app:41181`) | 1 | `/api/phone-numbers/validate/` | new |
| 39215 (`app:41282`) | 16 | `/api/subscriptions/*` | new |
| 36127 (`app:42021`) | 1 | `/api/units/` | new |
| 18139 (`app:42147`) | 15 | `/api/user/`, `/api/users/*` | new |
| 66326 (`app:42743`) | 223 | `/api/v3/*` (companies, collections, registrations, relay, search…) + `/api/env-vars/`, `/api/number2words/`, `/api/pending-docs/`, `/api/dcsa-env-vars/` | DRF v3 |
| 1992 (`app:55219`) | 7 | `/api/v3/jwt-token/*`, `/api/v3/tfa/*` | DRF v3 |
| 24766 (`app:55428`) | 6 | `/api/v3/connected-applications/*`, `/api/v3/registrations/companies/tokens/*` | DRF v3 |
| 86246 (`app:55778`) | 12 | contacts (`/api/v3/contacts`, `/api/v3/companies/{c}/contacts`) | DRF v3 |
| 41546 (`app:56268`) | 14 | `/api/v3/ebl/*` | DRF v3 |
| 44050 / 72482 | 1 / 1 | `/api/v3/feature-flags/`, `/api/v3/media-files/{id}/image/` | DRF v3 |
| (enums `app:57092-61864`) | – | 60 `…Enum` enums (drf-spectacular naming, e.g. `Status5b5Enum`, `State40cEnum`) | DRF v3 |
| 84246 (`app:61886`) | 4 | `/oauth/introspect/`, `/oauth/revoke_token/`, `/oauth/token/` | django-oauth-toolkit |
| 53020 (`app:62045`) | 15 | `/api/v3/structured-documents/*` | DRF v3 |
| 12614 (`app:62709`) | 4 | `/api/v3/location/unlocode/*` | DRF v3 |
| 97622 (`app:62962`) | 1 | `/api/v3/whitelabel-config/` | DRF v3 |

**(inferred)** The hashed enum names (`Status5b5Enum`, `State40cEnum`, `TypeB30Enum`) are drf-spectacular's collision-resolution naming. The operationId pattern `<app>Views<Func>` / `<app>Api<Func>` (for example `usersApiConfirmCustomerRegistrationNumber`, `filingsStatisticsApiExportStatistics`) matches Django-Ninja's default `module_function` ids. So one Django monolith likely exposes both a DRF router (v3) and Ninja routers (new domains). The client package is shared by all sibling apps: `adminx` is compiled in here although nothing in this app calls it (§6).

### 1.3 Summary by business domain

(Generated by `gen_09_api_markdown.py`. "Operations" counts method × path. URL-builder-only paths count as 1.)

| Business domain | Endpoint paths | Operations |
|---|---|---|
| Company & user administration | 50 | 59 |
| Monetisation / billing / tax | 57 | 61 |
| Statistics & reports | 7 | 7 |
| Company network & merge | 30 | 31 |
| Auth, sessions & security | 35 | 37 |
| Notifications, rules & announcements | 16 | 22 |
| Audit log | 4 | 4 |
| Contacts, invitations & delegations | 29 | 37 |
| Apps / OAuth / 3rd-party access | 12 | 16 |
| Back-office (adminx) | 19 | 19 |
| Filings & customs (ADC, MPCI, ACI, FIATA) | 52 | 63 |
| OCR pre-check (TradeSun) | 6 | 6 |
| Structured documents (Document Creator) | 17 | 19 |
| Envelopes, documents, eBL & blockchain | 68 | 78 |
| Platform config & collections | 15 | 17 |
| **Total** | **417** | **476** |

### 1.4 Internal vs public v3 integrations API

The public spec (`api/openapi_endpoints.txt`) exposes only a partner/ERP subset under `/api/v3/integrations/…` and `/oauth/…`. Mapping to the internal equivalents:

| Capability | Public integrations API (52 ops) | Internal equivalent (this app) | Remarks |
|---|---|---|---|
| Company info | `GET /integrations/companies/`, `/{id}/` | `GET /api/v3/companies/self/`, `/api/v3/companies/{company}/` (CRUD), `details-change`, `verify`, `short-id` | Internally the company is always `self`. Changes go through `details-change` review. |
| Balance | `GET /integrations/companies/{id}/units-balance/` → `CompanyCreditsBalanceDto{credits,reserved_credits}` | `GET /api/v3/companies/self/units/`, `GET /api/units/` (`getCompanyBalance`) | Internal also returns `promotional_credits`. |
| 3rd-party permissions | `GET /integrations/companies/{id}/third_party_permissions/` → `PerCompanyPermissionsDto` (6 booleans) | `GET/DELETE /api/v3/connected-applications/`, `PUT /api/v3/registrations/companies/tokens/{id}/` (grant) | Same 6 booleans (§7.1). |
| Users | `GET /integrations/companies/{id}/users/`, `/users/{id}/`, `/users/{id}/blockchain-keys/` | 30 `/api/v3/companies/self/users/*` ops (CRUD, password, keys approve/disable, login attempts, notifications, DPA, T&C, temp login token) | Public is read-only. |
| Contacts | `GET/POST /integrations/contacts/`, `/{id}/`, `/{id}/grant/` | `/api/v3/contacts/*` + `reestablish`, `/api/v3/external-contacts/*` (incl. `egypt`, `bdt`) | External contacts are internal only. |
| Rules | `/integrations/rules/*` (CRUD) and `/integrations/notifications/rules/*` + `rule-actions/*` | `/api/v3/companies/self/rules/*` | Same `event / actions / enabled` model. The public API adds `for_company_id` (ERP acting for a company). |
| Registration | `GET/POST /integrations/registrations/app-tokens/` (`RegistrationTokenDto`) | `GET/PUT /api/v3/registrations/companies/tokens/{id}/`, `get-logo`, `get-image` | The partner creates a token; the user registers or grants on `/grant-access/`. |
| Envelopes | `/integrations/envelopes/*` (standard/ACI create, issue, ready-for-signing, transfer-price) | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/*` (36 ops) | See note 08. |
| Transfer price | `GET /integrations/envelopes/{id}/transfer-price/` | `POST /api/v3/companies/self/transfer-price/` (form `envelope_ids[]`, `app:17704`) | |
| DCSA | `ebl-issuance-requests`, `ebl-surrender-responses`, `platform-connection` (GET/POST/DELETE) | **Same path** `/api/v3/integrations/dcsa/v3/platform-connection/` called by hand from the company-details "TradeGo" box (chunk 4053:651-699) | The only overlap. |
| Remote signing | `/integrations/remote-signatures/*` | `…/prepare-ebl-transaction-info-for-signing/`, `submit-signed-ebl`, `…-hash/` | See note 08. |
| OAuth | `/oauth/token/`, `/introspect/`, `/revoke_token/` | Same ops generated (`app:61886`), plus `/api/v3/login-with-cargox/*` consent | |
| Not public at all | – | subscriptions, invoices/pro-formas/payment intents, company network/merge, company security, external auth, audit log, statistics, delegations, OCR reviews, filings (except ADC document download), adminx, notifications centre, feature flags | Everything commercial or administrative is internal only. |

### 1.5 Endpoints that exist only as hand-written calls (not in the generated spec)

| Method | Path | Evidence | Purpose |
|---|---|---|---|
| GET/POST/DELETE | `/api/v3/integrations/dcsa/v3/platform-connection/` | chunk 4053:651,676,699 | TradeGo/DCSA connection (public API) |
| GET | `/api/aci-validation/acid-number/{acid}` | app:64399 | NAFEZA ACID validation |
| GET | `/api/companies/adc-crn//` (template with empty id) | chunk 4053:2132 | ADC CRN lookup (bug-looking double slash) |
| GET | `/api/envelopes/detail/{id}/` | app:64395 | envelope detail (new service) |
| POST | `/api/envelopes/incoming-envelope/{id}/pay-to-collect/` | app:16270 | accept/reject pay-to-collect |
| GET | `/api/v3/blockchain/addresses/by-eth-addr/{addr}/` | app:1129 | address → owner |
| GET | `/api/v3/companies/self/delegations/by-acid-number/{acid}/` | app:24260 | find delegation for an ACID |
| GET | `/api/v3/login-with-cargox/by-client-id/{client_id}/` | app:4733 | OAuth client name for consent |
| GET | `/api/v3/registrations/invitations/by-invitation-code/{code}/` | app:13394 | contact invitation landing |
| GET/PATCH | `/api/v3/registrations/reset-codes/by-reset-code/{code}/` | chunk 5431:850,954 | password reset |
| PATCH | `/api/v3/aci/{id}/issue/`, `/reject/`, `/accomplish/` | app:16669-16723 | ACI actions |
| POST | `/api/v3/companies/self/payment-intents/by-id/{id}` (no trailing slash) | app:15067 | payment-intent poll |
| POST | `/api/v3/ebl/delete-ebl-reject-draft/` | app:64336 | eBL |
| POST | `/api/v3/` (empty `forwardEBLEnvelope` stub) | app:16215 | dead code |

### 1.6 Complete internal endpoint list, grouped by domain

Columns:
- **Src:** `G` = generated client, `H` = hand-written call, `GH` = both.
- **operationId:** the exported generated function name.
- **Evidence:** first occurrences.
- Path parameters are named as in the generated client. Where only hand-written, the original variable letter is kept.

#### Company & user administration (50 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| POST | `/api/phone-numbers/validate/` | GH | usersApiValidatePhoneNumber | app:41245, app:73471 |
| GET | `/api/user/` | G | getUserBasicData | app:42681 |
| POST | `/api/users/add-department/` | G | addUserDepartment | app:42623 |
| DELETE | `/api/users/delete-department/` | G | deleteUserDepartment | app:42652 |
| GET | `/api/users/departments/` | G | getUserDepartments | app:42569 |
| GET | `/api/users/get-details/` | G | getCurrentUserDetails | app:42427 |
| GET | `/api/users/get-preferences/` | G | getCurrentUserPreferences | app:42211 |
| POST | `/api/users/resend-2fa-new-email/` | G | resend2faToNewEmail | app:42398 |
| POST | `/api/users/send-2fa-current-email/` | G | send2faCodeToCurrentEmail | app:42317 |
| POST | `/api/users/send-2fa-current-phone/` | G | send2faCodeToCurrentPhone | app:42346 |
| POST | `/api/users/update-details/` | G | updateCurrentUserDetails | app:42481 |
| POST | `/api/users/update-logo/` | G | updateCurrentUserLogo | app:42511 |
| POST | `/api/users/update-notifications/` | G | updateCurrentUserNotifications | app:42540 |
| POST | `/api/users/update-preferences/` | G | updateCurrentUserPreferences | app:42265 |
| POST | `/api/users/validate-email/` | G | validateUserEmail | app:42294 |
| POST | `/api/users/verify-2fa-current-email/` | G | verifyCurrentEmail2faCode | app:42369 |
| POST | `/api/v3/companies/` | G | apiV3CompaniesCreate | app:43868 |
| GET | `/api/v3/companies/list/` | G | apiV3CompaniesListList | app:53192 |
| POST | `/api/v3/companies/self/users/by-id/{user_id}/blockchain-key/by-id/{id}/approval-hash/` | GH | apiV3CompaniesUsersBlockchainKeyApprovalHashCreate | app:51539, 2419.0685610f:723 |
| POST | `/api/v3/companies/self/users/by-id/{user_id}/blockchain-key/by-id/{id}/approve/` | GH | apiV3CompaniesUsersBlockchainKeyApproveCreate | app:51572, 2419.0685610f:740 |
| POST | `/api/v3/companies/self/users/by-id/{user_id}/blockchain-key/by-id/{id}/disable-hash/` | GH | apiV3CompaniesUsersBlockchainKeyDisableHashCreate | app:51638, 2419.0685610f:1347, 7758.37aac69d:3337 |
| POST | `/api/v3/companies/self/users/by-id/{user_id}/blockchain-key/by-id/{id}/disable/` | GH | apiV3CompaniesUsersBlockchainKeyDisableCreate | app:51605, 2419.0685610f:1364, 7758.37aac69d:3342 |
| GET | `/api/v3/companies/short-id/` | GH | apiV3CompaniesShortIdRetrieve | app:53247, app:27048 |
| DELETE/GET/PATCH/PUT | `/api/v3/companies/{company}/` | GH | apiV3CompaniesRetrieve; apiV3CompaniesUpdate; apiV3CompaniesPartialUpdate; apiV3CompaniesDestroy | app:43898, app:43972, app:44003 |
| POST | `/api/v3/companies/{company}/accept-terms-and-conditions/` | G | apiV3CompaniesAcceptTermsAndConditionsCreate | app:44060 |
| POST | `/api/v3/companies/{company}/add-department/` | GH | apiV3CompaniesAddDepartmentCreate | app:44091, app:64295 |
| GET | `/api/v3/companies/{company}/company-details-field-history/` | G | apiV3CompaniesCompanyDetailsFieldHistoryRetrieve | app:45058 |
| DELETE | `/api/v3/companies/{company}/delete-department/` | GH | apiV3CompaniesDeleteDepartmentDestroy | app:46084, app:64299 |
| POST | `/api/v3/companies/{company}/details-change/` | GH | apiV3CompaniesDetailsChangeCreate | app:46110, app:20557 |
| GET | `/api/v3/companies/{company}/user-departments/` | GH | apiV3CompaniesUserDepartmentsRetrieve | app:51002, app:64283 |
| PATCH | `/api/v3/companies/{company}/user-status/` | GH | apiV3CompaniesUserStatusPartialUpdate | app:51076, app:64264 |
| POST | `/api/v3/companies/{company}/users/` | GH | apiV3CompaniesUsersCreate | app:51107, app:64770 |
| GET | `/api/v3/companies/{company}/users/list/` | GH | apiV3CompaniesUsersListList | app:53014, app:12500, app:64271 |
| GET | `/api/v3/companies/{company}/users/signature-delegations/` | G | apiV3CompaniesUsersSignatureDelegationsList | app:53088 |
| DELETE/GET/PATCH/PUT | `/api/v3/companies/{company}/users/{user}/` | GH | apiV3CompaniesUsersRetrieve; apiV3CompaniesUsersUpdate; apiV3CompaniesUsersPartialUpdate; apiV3CompaniesUsersDestroy | app:51139, app:51225, app:51257 |
| POST | `/api/v3/companies/{company}/users/{user}/accept-dpa/` | GH | apiV3CompaniesUsersAcceptDpaCreate | app:51316, 7312.7dd81f1a:490 |
| POST | `/api/v3/companies/{company}/users/{user}/accept-terms-and-conditions/` | GH | apiV3CompaniesUsersAcceptTermsAndConditionsCreate | app:51348, app:27072 |
| POST | `/api/v3/companies/{company}/users/{user}/blockchain-key/` | GH | apiV3CompaniesUsersBlockchainKeyCreate | app:51380, app:14082 |
| GET | `/api/v3/companies/{company}/users/{user}/blockchain-key/list/` | GH | apiV3CompaniesUsersBlockchainKeyListList | app:51670, app:12568 |
| DELETE/GET | `/api/v3/companies/{company}/users/{user}/blockchain-key/{blockchainKey}/` | GH | apiV3CompaniesUsersBlockchainKeyRetrieve; apiV3CompaniesUsersBlockchainKeyDestroy | app:51413, app:51511, app:21210 |
| GET | `/api/v3/companies/{company}/users/{user}/check-missing-latin-fields/` | GH | apiV3CompaniesUsersCheckMissingLatinFieldsRetrieve | app:51756, app:12808 |
| GET | `/api/v3/companies/{company}/users/{user}/download-dpa-acceptance/` | GH | apiV3CompaniesUsersDownloadDpaAcceptanceRetrieve | app:51906, 7312.7dd81f1a:501 |
| GET | `/api/v3/companies/{company}/users/{user}/get-dpa-acceptance/` | GH | apiV3CompaniesUsersGetDpaAcceptanceRetrieve | app:51992, 7312.7dd81f1a:474 |
| PATCH | `/api/v3/companies/{company}/users/{user}/update-missing-latin-fields/` | GH | apiV3CompaniesUsersUpdateMissingLatinFieldsPartialUpdate | app:52897, app:12818 |
| GET | `/api/v3/companies/{company}/users/{user}/user-intercom-jwt/` | GH | apiV3CompaniesUsersUserIntercomJwtRetrieve | app:52929, app:26589 |
| POST | `/api/v3/companies/{company}/verify/` | GH | apiV3CompaniesVerifyCreate | app:53162, app:20518 |
| POST | `/api/v3/company/validate/` | GH | apiV3CompanyValidateCreate | app:53301, 6408.edfc02df:2575 |
| POST | `/api/v3/registrations/companies/` | GH | apiV3RegistrationsCompaniesCreate | app:54119, app:19916 |
| GET/PATCH/PUT | `/api/v3/registrations/users/by-id/{id}/` | GH | apiV3RegistrationsUsersRetrieve; apiV3RegistrationsUsersUpdate; apiV3RegistrationsUsersPartialUpdate | app:54328, app:54402, app:54433 |
| GET | `/api/v3/registrations/users/by-id/{id}/fetch-user-account/?signature={signature}` | GH | apiV3RegistrationsUsersFetchUserAccountRetrieve | app:54464, app:12744 |

#### Monetisation / billing / tax (57 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| GET | `/api/billing/active-postpay/` | G | getCompanyActivePostpayBilling | app:30825 |
| POST | `/api/billing/create-postpay-payment-intent/` | G | createPostpayPaymentIntent | app:30879 |
| GET | `/api/invoices/invoices/` | G | getCompanyInvoices | app:34339 |
| GET | `/api/invoices/invoices/has-unpaid/` | GH | getCompanyHasUnpaidInvoices | app:34394, app:20475 |
| GET | `/api/invoices/invoices/{invoiceId}/` | G | getCompanyInvoice | app:34449 |
| GET | `/api/invoices/invoices/{invoiceId}/download/` | G | downloadInvoice | app:34523 |
| GET | `/api/invoices/proforma-invoices/` | G | getCompanyProformaInvoices | app:34596 |
| GET | `/api/invoices/proforma-invoices/{proformaId}/` | G | getCompanyProformaInvoice | app:34652 |
| GET | `/api/invoices/proforma-invoices/{proformaId}/download/` | G | downloadProformaInvoice | app:34726 |
| GET | `/api/number2words/?number={e}&currency={t}` | GH | apiNumber2wordsRetrieve | app:42859, 1398.24e7f37e:10, 6662.6a4c815b:10 |
| POST | `/api/subscriptions/adyen-payment-details/` | G | subscriptionsViewsGetAdyenPaymentDetails | app:41512 |
| GET | `/api/subscriptions/adyen-payment-intent/{paymentIntentId}/` | G | subscriptionsViewsGetAdyenPaymentIntent | app:41542 |
| GET | `/api/subscriptions/adyen-payment-methods/` | G | subscriptionsViewsGetAdyenPaymentMethods | app:41400 |
| POST | `/api/subscriptions/cancel-downgrade/` | G | subscriptionsViewsCancelDowngrade | app:41483 |
| POST | `/api/subscriptions/create-adyen-session/` | G | subscriptionsViewsCreateAdyenSession | app:41719 |
| POST | `/api/subscriptions/create-settle-payment-intent/` | G | subscriptionsViewsCreateSettlePaymentIntent | app:41696 |
| POST | `/api/subscriptions/create-store-card-payment-intent/` | G | subscriptionsViewsCreateStoreCardPaymentIntent | app:41644 |
| POST | `/api/subscriptions/create-upgrade-payment-intent/` | G | subscriptionsViewsCreateUpgradePaymentIntent | app:41615 |
| GET | `/api/subscriptions/current-subscription/` | G | subscriptionsViewsGetCurrentSubscription | app:41959 |
| POST | `/api/subscriptions/delete-stored-payment-method/` | G | subscriptionsViewsDeleteStoredPaymentMethod | app:41748 |
| POST | `/api/subscriptions/downgrade/` | G | subscriptionsViewsDowngrade | app:41454 |
| GET | `/api/subscriptions/number-of-users-breakdown/` | G | subscriptionsViewsGetNumberOfUsersBreakdown | app:41905 |
| GET | `/api/subscriptions/overdue-price-breakdown/` | G | subscriptionsViewsGetOverduePriceBreakdown | app:41851 |
| GET | `/api/subscriptions/plans/` | GH | subscriptionsViewsGetSubscriptionPlans | app:41346, app:64441 |
| GET | `/api/subscriptions/price-breakdown/{subscriptionPlanId}/` | G | subscriptionsViewsGetPriceBreakdown | app:41778 |
| POST | `/api/subscriptions/settle-overdue/` | G | subscriptionsViewsSettleOverdue | app:41667 |
| GET | `/api/units/` | G | getCompanyBalance | app:42085 |
| GET | `/api/v3/collections/credit-packages/list/` | G | apiV3CollectionsCreditPackagesListList | app:43544 |
| GET | `/api/v3/collections/forex/list/` | GH | apiV3CollectionsForexListList | app:43652, app:14838 |
| GET | `/api/v3/collections/payment-types/list/` | GH | apiV3CollectionsPaymentTypesListList | app:43760, app:14858, 4240.ceeef184:395 |
| GET | `/api/v3/collections/promotions/list/` | GH | apiV3CollectionsPromotionsListList | app:43814, app:23128 |
| GET | `/api/v3/companies/self/invoices/by-id/{id}/attachment/?temporaryLoginToken=` | GH | apiV3CompaniesInvoicesAttachmentRetrieve | app:49627, app:11364 |
| POST | `/api/v3/companies/self/payment-intents/by-id/{id}/save-error/` | GH | apiV3CompaniesPaymentIntentsSaveErrorCreate | app:49937, app:15029 |
| GET | `/api/v3/companies/self/proforma-invoices/by-id/{id}/attachment/?temporaryLoginToken=` | GH | apiV3CompaniesProformaInvoicesAttachmentRetrieve | app:50308, app:11203 |
| GET | `/api/v3/companies/{company}/additional-billing-address/list/` | GH | apiV3CompaniesAdditionalBillingAddressListList | app:44122, 598.4f4dadf2:649 |
| POST | `/api/v3/companies/{company}/additional-vat/` | GH | apiV3CompaniesAdditionalVatCreate | app:44196, app:20584 |
| GET | `/api/v3/companies/{company}/additional-vat/list/` | G | apiV3CompaniesAdditionalVatListList | app:44436 |
| DELETE/GET/PATCH/PUT | `/api/v3/companies/{company}/additional-vat/{additionalVat}/` | GH | apiV3CompaniesAdditionalVatRetrieve; apiV3CompaniesAdditionalVatUpdate; apiV3CompaniesAdditionalVatPartialUpdate; apiV3CompaniesAdditionalVatDestroy | app:44228, app:44314, app:44346 |
| POST | `/api/v3/companies/{company}/additional-vat/{additionalVat}/verify/` | G | apiV3CompaniesAdditionalVatVerifyCreate | app:44405 |
| POST | `/api/v3/companies/{company}/bank-reverification/` | GH | apiV3CompaniesBankReverificationCreate | app:45027, app:20745 |
| GET | `/api/v3/companies/{company}/company-units-spent/` | GH | apiV3CompaniesCompanyUnitsSpentRetrieve | app:45354, app:14757 |
| GET | `/api/v3/companies/{company}/has-paid-invoice-in-re-verification-time-window/` | GH | apiV3CompaniesHasPaidInvoiceInReVerificationTimeWindowRetrieve | app:46339, app:20759 |
| GET | `/api/v3/companies/{company}/invoices/list/` | GH | apiV3CompaniesInvoicesListList | app:49713, app:14604 |
| GET | `/api/v3/companies/{company}/invoices/{invoice}/` | G | apiV3CompaniesInvoicesRetrieve | app:49541 |
| POST | `/api/v3/companies/{company}/payment-intents/` | GH | apiV3CompaniesPaymentIntentsCreate | app:49787, app:15004 |
| GET | `/api/v3/companies/{company}/payment-intents/adyen-payment-result/` | GH | apiV3CompaniesPaymentIntentsAdyenPaymentResultRetrieve | app:49968, 4240.ceeef184:348, 4366.0bdcd7b1:332 |
| GET | `/api/v3/companies/{company}/payment-intents/carrier-verification/` | GH | apiV3CompaniesPaymentIntentsCarrierVerificationRetrieve | app:50042, 4240.ceeef184:372, 4366.0bdcd7b1:356 |
| GET | `/api/v3/companies/{company}/payment-intents/list/` | G | apiV3CompaniesPaymentIntentsListList | app:50116 |
| GET/POST | `/api/v3/companies/{company}/payment-intents/{paymentIntent}/` | GH | apiV3CompaniesPaymentIntentsRetrieve | app:49819, app:15067 |
| POST | `/api/v3/companies/{company}/payment-intents/{paymentIntent}/get-invoice/` | GH | apiV3CompaniesPaymentIntentsGetInvoiceCreate | app:49905, 4240.ceeef184:322, 4366.0bdcd7b1:306 |
| POST | `/api/v3/companies/{company}/proforma-invoices/` | GH | apiV3CompaniesProformaInvoicesCreate | app:50190, app:15169 |
| GET | `/api/v3/companies/{company}/proforma-invoices/list/` | GH | apiV3CompaniesProformaInvoicesListList | app:50393, app:14604 |
| GET | `/api/v3/companies/{company}/proforma-invoices/{proformaInvoice}/` | G | apiV3CompaniesProformaInvoicesRetrieve | app:50222 |
| GET | `/api/v3/companies/{company}/referrals/summary/` | GH | apiV3CompaniesReferralsSummaryRetrieve | app:50467, app:22739, 4299.70c717fc:1132 |
| POST | `/api/v3/companies/{company}/transfer-price/` | GH | apiV3CompaniesTransferPriceCreate | app:50823, app:17704 |
| GET | `/api/v3/companies/{company}/transfers-units-spent/` | GH | apiV3CompaniesTransfersUnitsSpentRetrieve | app:50854, app:14738 |
| GET | `/api/v3/companies/{company}/units/` | GH | apiV3CompaniesUnitsRetrieve | app:50928, app:20703 |

#### Statistics & reports (7 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| GET | `/api/filings/statistics/` | G | filingsStatisticsApiGetFilingsStatisticsView | app:33887 |
| GET | `/api/filings/statistics/export/` | G | filingsStatisticsApiExportStatistics | app:33942 |
| GET | `/api/v3/companies/{company}/aggregate-statistics/` | GH | apiV3CompaniesAggregateStatisticsRetrieve | app:44510, app:14720 |
| GET | `/api/v3/companies/{company}/company-statistics-documents/` | GH | apiV3CompaniesCompanyStatisticsDocumentsRetrieve | app:45132, app:14670 |
| GET | `/api/v3/companies/{company}/company-statistics-envelopes/` | GH | apiV3CompaniesCompanyStatisticsEnvelopesRetrieve | app:45206, app:14623 |
| GET | `/api/v3/companies/{company}/company-statistics-units/` | GH | apiV3CompaniesCompanyStatisticsUnitsRetrieve | app:45280, app:14645 |
| GET | `/api/v3/companies/{company}/counts/` | GH | apiV3CompaniesCountsRetrieve | app:45428, app:20721 |

#### Company network & merge (30 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| GET | `/api/company-merge/` | G | getCompanyMergeData | app:31160 |
| PATCH | `/api/company-merge/accept/` | G | acceptCompanyMerge | app:31214 |
| PATCH | `/api/company-merge/reject/` | G | rejectCompanyMerge | app:31237 |
| GET | `/api/company-network/` | G | companyNetworkViewsGet | app:31368 |
| GET | `/api/company-network/companies-list/` | GH | companyNetworkViewsGetFullCompanyNetworkCompaniesList | app:31530, app:63756 |
| GET | `/api/company-network/company/{childCompanyId}/` | GH | companyNetworkViewsGetCompanyUsers | app:32157, app:63777 |
| POST | `/api/company-network/company/{childCompanyId}/blockchainkey/{blockchainkeyId}/approval-hash/` | GH | companyNetworkViewsGenerateApprovalBlockchainKeyHash | app:32675, app:63932 |
| POST | `/api/company-network/company/{childCompanyId}/blockchainkey/{blockchainkeyId}/approve/` | GH | companyNetworkViewsApproveBlockchainKey | app:32707, app:63938 |
| POST | `/api/company-network/company/{childCompanyId}/blockchainkey/{blockchainkeyId}/disable-hash/` | GH | companyNetworkViewsGenerateDisableBlockchainKeyHash | app:32611, app:63922 |
| POST | `/api/company-network/company/{childCompanyId}/blockchainkey/{blockchainkeyId}/disable/` | GH | companyNetworkViewsDisableBlockchainKey | app:32643, app:63928 |
| POST | `/api/company-network/company/{childCompanyId}/create-department/` | GH | companyNetworkViewsCreateNewDepartment | app:32579, app:63916 |
| GET | `/api/company-network/company/{childCompanyId}/subscription` | GH | companyNetworkViewsGetChildCompanySubscription | app:32231, app:63951 |
| GET | `/api/company-network/company/{childCompanyId}/user-departments/` | GH | companyNetworkViewsGetUserDepartments | app:32505, app:63904 |
| GET | `/api/company-network/company/{childCompanyId}/user/{userId}/blockchainkey-list` | GH | companyNetworkViewsGetBlockchainKeyListForUser | app:32393, app:63864 |
| DELETE | `/api/company-network/company/{childCompanyId}/user/{userId}/delete` | GH | companyNetworkViewsDeleteCompanyUser | app:32479, app:12685, app:63884 |
| GET | `/api/company-network/company/{childCompanyId}/user/{userId}/login-activity` | GH | companyNetworkViewsGetUsersLoginActivity | app:32306, app:63838 |
| POST | `/api/company-network/company/{n}/create-user/` | GH | companyNetworkViewsCreateCompanyUser | app:32091, app:63817 |
| POST | `/api/company-network/company/{t}/user/{n}/update-user/` | GH | companyNetworkViewsUpdateCompanyUser | app:32126, app:63797 |
| GET | `/api/company-network/connections/` | G | companyNetworkViewsConnectionsList | app:31950 |
| GET | `/api/company-network/invites/` | G | companyNetworkViewsInviteList | app:31584 |
| POST | `/api/company-network/invites/company/` | G | companyNetworkViewsInviteCompany | app:31840 |
| GET | `/api/company-network/invites/costs/{childCompanyId}/` | G | companyNetworkViewsInviteCosts | app:31767 |
| POST | `/api/company-network/invites/email/` | G | companyNetworkViewsInviteEmail | app:31869 |
| GET | `/api/company-network/invites/incoming/` | G | companyNetworkViewsIncomingInviteNoId | app:31638 |
| GET | `/api/company-network/invites/incoming/{inviteId}/` | G | companyNetworkViewsIncomingInvite | app:31693 |
| POST | `/api/company-network/invites/{inviteId}/accept/` | G | companyNetworkViewsPostAccept | app:31899 |
| POST | `/api/company-network/invites/{inviteId}/decline/` | G | companyNetworkViewsPostDecline | app:31925 |
| GET | `/api/company-network/me/` | GH | companyNetworkViewsGetMe | app:31476, app:63714 |
| GET | `/api/company-network/parent/` | G | companyNetworkViewsGetParent | app:31422 |
| GET/PUT | `/api/company-network/settings/` | GH | companyNetworkViewsGetSettings; companyNetworkViewsUpdateSettings | app:32004, app:32058, app:63735 |

#### Auth, sessions & security (35 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| GET | `/api/company-security/` | GH | companySecurityViewsCompanySecurityViewsGetCompanySecuritySettings | app:32809, 8853.78261d3c:311 |
| PATCH | `/api/company-security/additional-login-security/` | G | companySecurityViewsUserSecuritySettingsAdditionalLoginSecurityViewsSetAdditionalLoginSecurity | app:32973 |
| PATCH | `/api/company-security/advanced-password-strength/` | G | companySecurityViewsUserSecuritySettingsAdvancedPasswordStrengthViewsToggleAdvancedPasswordStrength | app:33002 |
| POST | `/api/company-security/approved-domains/` | G | companySecurityViewsApprovedDomainsViewsCreateApprovedDomain | app:32918 |
| DELETE | `/api/company-security/approved-domains/{approvedDomainId}/` | G | companySecurityViewsApprovedDomainsViewsDeleteApprovedDomain | app:32948 |
| POST | `/api/company-security/force-logout/` | G | companySecurityViewsUserSecuritySettingsForceLogoutViewsLogoutAllUsers | app:33060 |
| PATCH | `/api/company-security/idle-session-timeout/` | G | companySecurityViewsUserSecuritySettingsIdleSessionTimeoutViewsSetIdleSessionTimeout | app:33031 |
| POST | `/api/company-security/ip-addresses/` | G | companySecurityViewsIpAddressesViewsCreateWhitelistedIpAddress | app:32863 |
| DELETE | `/api/company-security/ip-addresses/{ipWhitelistId}/` | G | companySecurityViewsIpAddressesViewsDeleteWhitelistedIpAddress | app:32893 |
| GET | `/api/external-auth/connect-workspace-url/` | G | externalAuthViewsGetConnectWorkspaceUrl | app:33578 |
| POST | `/api/external-auth/disconnect-workspace/` | G | externalAuthViewsDisconnectWorkspace | app:33708 |
| GET | `/api/external-auth/login-url/` | G | externalAuthViewsGetLoginUrl | app:33523 |
| GET | `/api/external-auth/login/{provider}/callback/` | GH | externalAuthViewsExternalLoginCallback | app:33634, app:19636 |
| GET | `/api/external-auth/workspace-exists/` | G | externalAuthViewsWorkspaceExists | app:33731 |
| POST | `/api/v3/blockchain/login-challenge/` | GH | apiV3BlockchainLoginChallengeCreate | app:43359, app:706 |
| GET | `/api/v3/companies/{company}/users/{user}/get-temporary-login-token/` | GH | apiV3CompaniesUsersGetTemporaryLoginTokenRetrieve | app:52078, app:19990 |
| GET | `/api/v3/companies/{company}/users/{user}/login-attempt/list/` | GH | apiV3CompaniesUsersLoginAttemptListList | app:52262, app:12026 |
| GET | `/api/v3/companies/{company}/users/{user}/login-attempt/{loginAttempt}/` | G | apiV3CompaniesUsersLoginAttemptRetrieve | app:52165 |
| GET | `/api/v3/companies/{company}/users/{user}/login-token/` | G | apiV3CompaniesUsersLoginTokenRetrieve | app:52349 |
| POST | `/api/v3/companies/{company}/users/{user}/password/` | GH | apiV3CompaniesUsersPasswordCreate | app:52865, app:64758 |
| POST | `/api/v3/jwt-token/blacklist/` | GH | refreshTokenBlacklist | app:55227, app:705 |
| POST | `/api/v3/jwt-token/confirm/` | GH | authConfirmation | app:55256, app:702 |
| POST | `/api/v3/jwt-token/create/` | GH | tokenPairCreation | app:55282, app:703 |
| POST | `/api/v3/jwt-token/refresh/` | GH | tokenPairRefresh | app:55312, app:704 |
| GET/PATCH | `/api/v3/registrations/reset-codes/by-reset-code/{password_reset_code}/` | H |  | 5431.b40e8f0f:850, 5431.b40e8f0f:954 |
| GET/PATCH | `/api/v3/registrations/reset-codes/{id}/` | G | apiV3RegistrationsResetCodesRetrieve; apiV3RegistrationsResetCodesPartialUpdate | app:54223, app:54297 |
| POST | `/api/v3/registrations/users/forgotten-password/` | GH | apiV3RegistrationsUsersForgottenPasswordCreate | app:54537, 9499.6545b1c9:1777 |
| POST | `/api/v3/sso/nafeza/connect/` | GH | apiV3SsoNafezaConnectCreate | app:54966, 3738.d6f841fb:397 |
| GET | `/api/v3/sso/nafeza/prepare-session/` | GH | apiV3SsoNafezaPrepareSessionRetrieve | app:54995, 3738.d6f841fb:393 |
| - | `/api/v3/tfa/request/email/` | H |  | app:707 |
| POST | `/api/v3/tfa/request/email/registration/` | GH | tFAEmailRegistrationVerificationView | app:55363, app:709 |
| POST | `/api/v3/tfa/request/email/{loginType}/` | G | emailTfaVerificationRequest | app:55336 |
| - | `/api/v3/tfa/request/sms/` | H |  | app:708 |
| POST | `/api/v3/tfa/request/sms/{loginType}/` | G | smsTfaVerificationRequest | app:55393 |
| GET | `/api/v3/users/contact-consent/` | GH | apiV3UsersContactConsentRetrieve | app:55157, 5772.7a9ea4ac:970 |

#### Notifications, rules & announcements (16 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| GET | `/api/notifications/` | G | getNotifications | app:40618 |
| POST | `/api/notifications/seen-all/` | G | setAllNotificationsSeen | app:40699 |
| GET | `/api/notifications/unread-count/` | G | getUnreadCount | app:40722 |
| POST | `/api/notifications/{notificationId}/seen/` | G | setNotificationSeen | app:40674 |
| GET | `/api/v3/changelog/list/` | GH | apiV3ChangelogListList | app:43382, app:27309 |
| POST | `/api/v3/companies/{company}/rules/` | GH | apiV3CompaniesRulesCreate | app:50541, app:18385 |
| GET | `/api/v3/companies/{company}/rules/list/` | GH | apiV3CompaniesRulesListList | app:50749, app:18339 |
| DELETE/GET/PATCH/PUT | `/api/v3/companies/{company}/rules/{rule}/` | GH | apiV3CompaniesRulesRetrieve; apiV3CompaniesRulesUpdate; apiV3CompaniesRulesPartialUpdate; apiV3CompaniesRulesDestroy | app:50573, app:50659, app:50691 |
| POST | `/api/v3/companies/{company}/users/{user}/close-popup-notification/` | GH | apiV3CompaniesUsersClosePopupNotificationCreate | app:51842, app:30 |
| POST | `/api/v3/companies/{company}/users/{user}/close-top-bar-notification/` | GH | apiV3CompaniesUsersCloseTopBarNotificationCreate | app:51874, app:27290 |
| POST | `/api/v3/companies/{company}/users/{user}/notifications/clear-all/` | GH | apiV3CompaniesUsersNotificationsClearAllCreate | app:52660, app:35 |
| GET | `/api/v3/companies/{company}/users/{user}/notifications/list/` | GH | apiV3CompaniesUsersNotificationsListList | app:52692, app:21294 |
| GET | `/api/v3/companies/{company}/users/{user}/notifications/unread-count/` | GH | apiV3CompaniesUsersNotificationsUnreadCountRetrieve | app:52779, app:38 |
| DELETE/GET/PATCH/PUT | `/api/v3/companies/{company}/users/{user}/notifications/{notification}/` | G | apiV3CompaniesUsersNotificationsRetrieve; apiV3CompaniesUsersNotificationsUpdate; apiV3CompaniesUsersNotificationsPartialUpdate; apiV3CompaniesUsersNotificationsDestroy | app:52436, app:52534, app:52567 |
| POST | `/api/v3/companies/{company}/users/{user}/notifications/{notification}/seen/` | GH | apiV3CompaniesUsersNotificationsSeenCreate | app:52628, app:41 |
| GET | `/api/v3/top-bar-notification/list/` | GH | apiV3TopBarNotificationListList | app:55103, app:27317 |

#### Audit log (4 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| POST | `/api/v3/companies/{company}/audit-log-generate-report/` | GH | apiV3CompaniesAuditLogGenerateReportCreate | app:44584, app:20682 |
| GET | `/api/v3/companies/{company}/audit-log/list/` | GH | apiV3CompaniesAuditLogListList | app:44701, app:19011 |
| GET | `/api/v3/companies/{company}/audit-log/{id}/` | G | apiV3CompaniesAuditLogRetrieve | app:44616 |
| GET | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/attachments/{attachment}/document-tokens/{documenttoken}/audit-log/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsDocumentTokensAuditLogRetrieve | app:47276, app:17581 |

#### Contacts, invitations & delegations (29 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| GET | `/api/v3/companies/self/delegations/by-acid-number/{t}/` | H |  | app:24260 |
| GET/PATCH/PUT | `/api/v3/companies/self/delegations/by-id/{id}/` | GH | apiV3CompaniesDelegationsRetrieve; apiV3CompaniesDelegationsUpdate; apiV3CompaniesDelegationsPartialUpdate | app:45534, app:45620, app:45652 |
| DELETE | `/api/v3/companies/self/delegations/by-id/{id}/cancel-change-request/` | GH | apiV3CompaniesDelegationsCancelChangeRequestDestroy | app:45684, app:24173 |
| PUT | `/api/v3/companies/self/delegations/by-id/{id}/change-payee/` | GH | apiV3CompaniesDelegationsChangePayeeUpdate | app:45711, app:24103 |
| GET | `/api/v3/companies/self/delegations/by-id/{id}/history/` | GH | apiV3CompaniesDelegationsHistoryRetrieve | app:45743, app:24243 |
| GET | `/api/v3/companies/self/delegations/by-id/{id}/resend/` | GH | apiV3CompaniesDelegationsResendRetrieve | app:45829, app:24005 |
| PUT | `/api/v3/companies/self/delegations/by-id/{id}/respond/` | GH | apiV3CompaniesDelegationsRespondUpdate | app:45915, app:24139 |
| PUT | `/api/v3/companies/self/delegations/by-id/{id}/revoke/` | GH | apiV3CompaniesDelegationsRevokeUpdate | app:45947, app:24035 |
| PUT | `/api/v3/companies/self/delegations/by-id/{id}/terminate/` | GH | apiV3CompaniesDelegationsTerminateUpdate | app:45979, app:24069 |
| POST | `/api/v3/companies/{company}/contacts/` | G | apiV3CompaniesContactsCreate | app:55787 |
| GET | `/api/v3/companies/{company}/contacts/list/` | G | apiV3CompaniesContactsListList | app:55909 |
| POST | `/api/v3/companies/{company}/contacts/reestablish/` | G | apiV3CompaniesContactsReestablishCreate | app:55983 |
| DELETE/PATCH | `/api/v3/companies/{company}/contacts/{contactId}/` | G | apiV3CompaniesContactsPartialUpdate; apiV3CompaniesContactsDestroy | app:55819, app:55851 |
| POST | `/api/v3/companies/{company}/contacts/{contactId}/grant/` | G | apiV3CompaniesContactsGrantCreate | app:55878 |
| POST | `/api/v3/companies/{company}/delegations/` | GH | apiV3CompaniesDelegationsCreate | app:45502, app:23949 |
| GET | `/api/v3/companies/{company}/delegations/list/` | GH | apiV3CompaniesDelegationsListList | app:46010, app:23929, app:24206 |
| GET/POST | `/api/v3/contacts/` | GH | apiV3ContactsList; apiV3ContactsCreate | app:56013, app:56067, app:13321 |
| POST | `/api/v3/contacts/reestablish/` | GH | apiV3ContactsReestablishCreate | app:56184, app:13599 |
| DELETE/PATCH | `/api/v3/contacts/{contactId}/` | GH | apiV3ContactsPartialUpdate; apiV3ContactsDestroy | app:56097, app:56128, app:13440 |
| POST | `/api/v3/contacts/{contactId}/grant/` | GH | apiV3ContactsGrantCreate | app:56154, app:13477 |
| GET/POST | `/api/v3/external-contacts/` | GH | apiV3ExternalContactsList; apiV3ExternalContactsCreate | app:53330, app:53384, app:13321 |
| GET | `/api/v3/external-contacts/bdt/` | GH | apiV3ExternalContactsBdtRetrieve | app:53544, app:13321 |
| GET | `/api/v3/external-contacts/egypt/` | GH | apiV3ExternalContactsEgyptRetrieve | app:53598, app:13321 |
| DELETE/GET/PUT | `/api/v3/external-contacts/{contactId}/` | GH | apiV3ExternalContactsRetrieve; apiV3ExternalContactsUpdate; apiV3ExternalContactsDestroy | app:53414, app:53488, app:53519 |
| GET | `/api/v3/lookup/delegations/list/` | G | apiV3LookupDelegationsListList | app:54011 |
| GET | `/api/v3/lookup/delegations/{id}/` | G | apiV3LookupDelegationsRetrieve | app:53938 |
| GET | `/api/v3/lookup/exporters/list/` | G | apiV3LookupExportersListList | app:54065 |
| GET | `/api/v3/registrations/invitations/by-invitation-code/{invitationCode}/` | H |  | app:13394 |
| GET | `/api/v3/registrations/invitations/{contact}/` | G | apiV3RegistrationsInvitationsRetrieve | app:54149 |

#### Apps / OAuth / 3rd-party access (12 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| POST | `/api/v3/apps/` | G | apiV3AppsCreate | app:43162 |
| GET | `/api/v3/apps/{appId}/` | G | apiV3AppsRetrieve | app:43186 |
| GET | `/api/v3/companies/{company}/authorization-code-apps/list/` | GH | apiV3CompaniesAuthorizationCodeAppsListList | app:44953, app:21190 |
| DELETE/GET/PATCH/PUT | `/api/v3/companies/{company}/authorization-code-apps/{app}/` | G | apiV3CompaniesAuthorizationCodeAppsRetrieve; apiV3CompaniesAuthorizationCodeAppsUpdate; apiV3CompaniesAuthorizationCodeAppsPartialUpdate; apiV3CompaniesAuthorizationCodeAppsDestroy | app:44777, app:44863, app:44895 |
| GET | `/api/v3/connected-applications/` | GH | getConnectedApplicationList | app:55436, app:21166 |
| DELETE | `/api/v3/connected-applications/{id}/` | GH | removeConnectedApplication | app:55491, 3103.60051b0a:721 |
| POST | `/api/v3/login-with-cargox/authorize/` | GH | apiV3LoginWithCargoxAuthorizeCreate | app:53834, 8860.2bb1b0ff:582 |
| GET | `/api/v3/login-with-cargox/by-client-id/{client_id}/` | H |  | app:4733, 6191.123e9840:12818 |
| GET | `/api/v3/login-with-cargox/{clientId}/` | G | apiV3LoginWithCargoxRetrieve | app:53761 |
| GET/PUT | `/api/v3/registrations/companies/tokens/{id}/` | GH | getCompanyRegistrationToken; grantAccessToThirdParty | app:55517, app:55591, 1516.17f61e31:678 |
| GET | `/api/v3/registrations/companies/tokens/{id}/get-logo/` | GH | apiV3RegistrationsCompaniesTokensGetLogoRetrieve | app:55697, 6408.edfc02df:2437, 9499.6545b1c9:1459 |
| GET | `/api/v3/registrations/companies/tokens/{registrationTokenId}/get-image/` | G | getImage | app:55622 |

#### Back-office (adminx) (19 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| GET | `/api/adminx/company/{companyId}/postpay/` | G | getCompanyPostpayData | app:30387 |
| POST | `/api/adminx/company/{companyId}/postpay/add/` | G | addCompanyPostpayConfig | app:30461 |
| POST | `/api/adminx/company/{companyId}/postpay/{postpayConfigId}/update/` | G | updateCompanyPostpayConfig | app:30493 |
| POST | `/api/adminx/company/{companyId}/postpay/{serviceType}/qa/aggregate/` | G | qaAggregateCompanyPostpay | app:30728 |
| POST | `/api/adminx/company/{companyId}/postpay/{serviceType}/qa/suspend/` | G | qaSuspendCompanyPostpay | app:30701 |
| GET | `/api/adminx/company/{companyId}/subscription/` | G | getCompanySubscription | app:30091 |
| POST | `/api/adminx/company/{companyId}/subscription/credits-licenses/` | G | chargeCreditsLicenses | app:30325 |
| POST | `/api/adminx/company/{companyId}/subscription/credits-upgrade/` | G | chargeCreditsUpgrade | app:30294 |
| GET | `/api/adminx/company/{companyId}/subscription/events/` | G | getCompanySubscriptionEvents | app:30165 |
| PATCH | `/api/adminx/company/{companyId}/subscription/licenses/` | G | updateCompanySubscriptionLicenses | app:30356 |
| PATCH | `/api/adminx/company/{companyId}/subscription/qa/` | G | setCompanySubscription | app:30576 |
| POST | `/api/adminx/company/{companyId}/subscription/qa/renew/` | G | renewCompanySubscription | app:30607 |
| POST | `/api/adminx/company/{companyId}/subscription/qa/retry-renewal/` | G | retryCompanySubscriptionRenewal | app:30669 |
| POST | `/api/adminx/company/{companyId}/subscription/qa/send-renewal-reminder/` | G | sendCompanySubscriptionRenewalReminder | app:30638 |
| POST | `/api/adminx/invoices/{invoiceId}/carry-forward/` | G | carryForwardPostpayInvoicePayment | app:30550 |
| POST | `/api/adminx/invoices/{invoiceId}/wait-for-payment/` | G | waitForPostpayInvoicePayment | app:30524 |
| POST | `/api/adminx/precheck/check-transaction-status/{transactionId}/` | G | checkOcrReviewTransactionStatus | app:30268 |
| POST | `/api/adminx/precheck/set-ocr-review-status/` | G | setOcrReviewStatus | app:30238 |
| GET | `/api/adminx/subscription-plans/{planType}/` | G | getSubscriptionPlanNames | app:30017 |

#### Filings & customs (ADC, MPCI, ACI, FIATA) (52 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| GET | `/api/aci-validation/acid-number/{e}` | H |  | app:64399 |
| GET | `/api/companies/adc-crn//` | H |  | 4053.bcf2a2ff:2132 |
| POST | `/api/companies/adc-crn/confirm/` | GH | usersApiConfirmCustomerRegistrationNumber | app:28907, 4053.bcf2a2ff:2155 |
| GET | `/api/companies/adc-crn/{adcCrn}/` | G | usersApiGetCustomerRegistrationNumberDetails | app:28931 |
| GET | `/api/filings/adc/center-codes/` | G | filingsAdcViewsGetCenterCodes | app:29058 |
| GET | `/api/filings/adc/customer-registration-codes/` | G | filingsAdcViewsGetCustomerRegistrationCode | app:29113 |
| GET | `/api/filings/adc/declaration-types/` | G | filingsAdcViewsGetDeclarationTypes | app:29004 |
| DELETE/GET | `/api/filings/adc/filings/` | G | filingsAdcViewsGetAdcFilings; filingsAdcViewsDeleteFilingsView | app:29197, app:29252 |
| GET | `/api/filings/adc/filings/documents/{documentId}/download/` | G | filingsAdcViewsDownloadDocument | app:29519 |
| DELETE/PATCH | `/api/filings/adc/filings/documents/{filingDocumentId}/` | G | filingsAdcViewsUpdateFilingDocument; filingsAdcViewsDeleteFilingDocument | app:29314, app:29345 |
| GET | `/api/filings/adc/filings/{filingId}/` | G | filingsAdcViewsGetAdcFilingDetails | app:29371 |
| GET | `/api/filings/adc/filings/{filingId}/adc-charges/` | G | filingsAdcViewsGetFilingChargesFromAdc | app:29723 |
| POST | `/api/filings/adc/filings/{filingId}/assign-foreign-exporter/` | G | filingsAdcViewsAssignForeignExporterToFiling | app:29885 |
| GET | `/api/filings/adc/filings/{filingId}/documents/download-all/` | G | filingsAdcViewsDownloadAllDocuments | app:29594 |
| POST | `/api/filings/adc/filings/{filingId}/prepare-submission/` | G | filingsAdcViewsPrepareSubmission | app:29797 |
| GET | `/api/filings/adc/filings/{filingId}/price/` | G | filingsAdcViewsGetFilingTransferPrice | app:29445 |
| PATCH | `/api/filings/adc/filings/{filingId}/start-payment/` | G | filingsAdcViewsPay | app:29859 |
| POST | `/api/filings/adc/filings/{filingId}/submit/` | G | filingsAdcViewsSubmit | app:29828 |
| POST | `/api/filings/adc/filings/{filingId}/upload-document/` | G | filingsAdcViewsUploadFilingDocument | app:29283 |
| POST | `/api/filings/adc/invite-foreign-exporter-to-contacts/` | G | filingsAdcViewsInviteForeignExporterToContactView | app:29915 |
| GET | `/api/filings/adc/meta-data/` | G | filingsAdcViewsConstantsEndpoint | app:29668 |
| POST | `/api/filings/adc/request-filing/` | G | filingsAdcViewsPostAciFilingNumber | app:29168 |
| GET | `/api/filings/ae/mpci/carriers/` | G | filingsAeMpciViewsGetMpciCarriers | app:40296 |
| DELETE/GET/POST | `/api/filings/ae/mpci/connect/` | GH | filingsAeMpciViewsConnectMpciIdentifier; filingsAeMpciViewsGetMpciConnectionDetails; filingsAeMpciViewsDeleteMpciId | app:39618, app:39647, app:39701 |
| GET | `/api/filings/ae/mpci/connected-delegations/` | G | filingsAeMpciViewsGetMpciConnectedDelegations | app:40350 |
| DELETE | `/api/filings/ae/mpci/connected-delegations/{delegatorIdentifier}/` | G | filingsAeMpciViewsDeleteMpciConnectedDelegation | app:40405 |
| GET/POST | `/api/filings/ae/mpci/filings/` | G | filingsAeMpciViewsGetMpciFilings; filingsAeMpciViewsCreateMpciFiling | app:39724, app:39779 |
| DELETE/GET/PATCH | `/api/filings/ae/mpci/filings/{filingId}/` | G | filingsAeMpciViewsGetMpciFilingDetails; filingsAeMpciViewsUpdateMpciFiling; filingsAeMpciViewsDeleteMpciFiling | app:39809, app:39883, app:39914 |
| PATCH | `/api/filings/ae/mpci/filings/{filingId}/action/` | G | filingsAeMpciViewsUpdateMpciFilingCuscarAction | app:40014 |
| GET | `/api/filings/ae/mpci/filings/{filingId}/attachment/{filingAttachmentId}/` | G | filingsAeMpciViewsGetFilingAttachment | app:40185 |
| POST | `/api/filings/ae/mpci/filings/{filingId}/attachments/` | G | filingsAeMpciViewsUploadFilingAttachment | app:40153 |
| DELETE | `/api/filings/ae/mpci/filings/{filingId}/attachments/{filingAttachmentId}/` | G | filingsAeMpciViewsDeleteFilingAttachment | app:40271 |
| POST | `/api/filings/ae/mpci/filings/{filingId}/bill-of-lading/` | G | filingsAeMpciViewsUploadAndParseBillOfLading | app:40432 |
| POST | `/api/filings/ae/mpci/filings/{filingId}/convert/` | G | filingsAeMpciViewsConvert | app:40045 |
| GET | `/api/filings/ae/mpci/filings/{filingId}/price/` | G | filingsAeMpciViewsGetMpciFilingTransferPrice | app:39940 |
| POST | `/api/filings/ae/mpci/filings/{filingId}/submit/` | G | filingsAeMpciViewsSubmitMpciFiling | app:40071 |
| GET | `/api/filings/ae/mpci/shipping-lines/` | G | filingsAeMpciViewsGetMpciShippingLines | app:40462 |
| GET | `/api/filings/ae/mpci/undg/` | G | filingsAeMpciViewsFilterUndgChoices | app:40096 |
| GET | `/api/filings/available-connections/` | G | filingsViewsGetAvailableConnections | app:31034 |
| GET | `/api/filings/available/` | G | filingsViewsGetAvailableFilings | app:30980 |
| GET | `/api/internal-api/exporter-lookup` | G | getExporterLookup | app:34108 |
| GET | `/api/internal-api/user-profile/{userId}` | G | getUserProfile | app:34164 |
| POST | `/api/v3/aci-filing/notifications/` | G | apiV3AciFilingNotificationsCreate | app:42968 |
| POST | `/api/v3/aci-filing/notifications/create-draft/` | GH | apiV3AciFilingNotificationsCreateDraftCreate | app:43133, app:17748 |
| GET/PATCH/PUT | `/api/v3/aci-filing/notifications/{aciFilingNotification}/` | G | apiV3AciFilingNotificationsRetrieve; apiV3AciFilingNotificationsUpdate; apiV3AciFilingNotificationsPartialUpdate | app:42998, app:43072, app:43103 |
| PATCH | `/api/v3/aci/{r}/accomplish/` | H |  | app:16723 |
| PATCH | `/api/v3/aci/{r}/issue/` | H |  | app:16669 |
| PATCH | `/api/v3/aci/{r}/reject/` | H |  | app:16695 |
| GET | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/egypt-aci-validation/` | GH | apiV3CompaniesInboxesEnvelopesEgyptAciValidationRetrieve | app:49044, app:16009 |
| PATCH/POST | `/api/v3/companies/{company}/fiata/fiata-efbl-draft/` | GH | apiV3CompaniesFiataFiataEfblDraftCreate; apiV3CompaniesFiataFiataEfblDraftPartialUpdate | app:46203, app:46234, app:17174 |
| PATCH/POST | `/api/v3/companies/{company}/fiata/fiata-efbl/` | GH | apiV3CompaniesFiataFiataEfblCreate; apiV3CompaniesFiataFiataEfblPartialUpdate | app:46141, app:46172, app:17065 |
| GET | `/api/v3/companies/{company}/fiata/fiata-service-healthcheck/` | GH | apiV3CompaniesFiataFiataServiceHealthcheckRetrieve | app:46265, app:17158 |

#### OCR pre-check (TradeSun) (6 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| GET | `/api/ocr-reviews/review-price/{envelopeId}/` | GH | ocrReviewViewsGetOcrReviewPrice | app:40952, app:64421 |
| POST | `/api/ocr-reviews/review/` | GH | ocrReviewViewsCreateOcrReview | app:40848, app:64411 |
| GET | `/api/ocr-reviews/review/{ocrReviewId}/` | GH | ocrReviewViewsGetOcrReview | app:40878, app:64417 |
| POST | `/api/ocr-reviews/review/{ocrReviewId}/feedback/` | GH | submitOcrReviewFeedback | app:41026, app:64425 |
| POST | `/api/ocr-reviews/review/{ocrReviewId}/intercom-question/` | GH | submitOcrReviewIntercomQuestion | app:41057, app:64429 |
| GET | `/api/ocr-reviews/review/{ocrReviewId}/results-pdf/{mediaFileId}/download/` | GH | downloadOcrReviewResultsPdf | app:41089, app:78058, app:78705 |

#### Structured documents (Document Creator) (17 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| GET | `/api/v3/location/unlocode/` | G | apiV3LocationUnlocodeList | app:62717 |
| GET | `/api/v3/location/unlocode/functional_suggest/` | G | apiV3LocationUnlocodeFunctionalSuggestRetrieve | app:62846 |
| GET | `/api/v3/location/unlocode/suggest/` | G | apiV3LocationUnlocodeSuggestRetrieve | app:62900 |
| GET | `/api/v3/location/unlocode/{id}/` | G | apiV3LocationUnlocodeRetrieve | app:62773 |
| GET/POST | `/api/v3/structured-documents/` | G | apiV3StructuredDocumentsList; apiV3StructuredDocumentsCreate | app:62053, app:62108 |
| GET | `/api/v3/structured-documents/functional_suggest/` | G | apiV3StructuredDocumentsFunctionalSuggestRetrieve | app:62547 |
| GET | `/api/v3/structured-documents/suggest/` | G | apiV3StructuredDocumentsSuggestRetrieve | app:62601 |
| GET | `/api/v3/structured-documents/templates/` | GH | apiV3StructuredDocumentsTemplatesRetrieve | app:62655, 1629.a325889c:308 |
| GET/PATCH | `/api/v3/structured-documents/{id}/` | G | apiV3StructuredDocumentsRetrieve; apiV3StructuredDocumentsPartialUpdate | app:62138, app:62212 |
| PATCH | `/api/v3/structured-documents/{id}/archive/` | G | apiV3StructuredDocumentsArchivePartialUpdate | app:62243 |
| POST | `/api/v3/structured-documents/{id}/attach-to-envelope/` | G | apiV3StructuredDocumentsAttachToEnvelopeCreate | app:62269 |
| POST | `/api/v3/structured-documents/{id}/create-preview/` | GH | apiV3StructuredDocumentsCreatePreviewCreate | app:62295, app:64332 |
| GET | `/api/v3/structured-documents/{id}/download/` | GH | apiV3StructuredDocumentsDownloadRetrieve | app:62321, app:64326 |
| POST | `/api/v3/structured-documents/{id}/duplicate/` | G | apiV3StructuredDocumentsDuplicateCreate | app:62396 |
| GET | `/api/v3/structured-documents/{id}/requestor-party-changed-check/` | G | apiV3StructuredDocumentsRequestorPartyChangedCheckRetrieve | app:62422 |
| POST | `/api/v3/structured-documents/{id}/send-to-review/` | G | apiV3StructuredDocumentsSendToReviewCreate | app:62496 |
| PATCH | `/api/v3/structured-documents/{id}/unarchive/` | G | apiV3StructuredDocumentsUnarchivePartialUpdate | app:62522 |

#### Envelopes, documents, eBL & blockchain (68 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| GET | `/api/envelopes/detail/{e}/` | H |  | app:64395 |
| POST | `/api/envelopes/incoming-envelope/{i}/pay-to-collect/` | H |  | app:16270 |
| GET | `/api/pending-docs/` | G | apiPendingDocsList | app:42914 |
| DELETE | `/api/v3/attachments/bulk-delete/` | GH | apiV3AttachmentsBulkDeleteDestroy | app:43259, app:16339, 4555.e2edfc9e:2830 |
| - | `/api/v3/attachments/by-uuid/{uuid}/` | H |  | app:65349 |
| GET | `/api/v3/blockchain/addresses/by-eth-addr/{t}/` | H |  | app:1129 |
| GET | `/api/v3/blockchain/addresses/{blockchainAddress}/` | G | apiV3BlockchainAddressesRetrieve | app:43286 |
| POST | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/` | GH | apiV3CompaniesInboxesEnvelopesCreate | app:46503, app:16231 |
| DELETE/GET/PATCH/PUT | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/by-id/{active_draft_id}/attachments/by-id/{fiata_attachment_id}` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsRetrieve; apiV3CompaniesInboxesEnvelopesAttachmentsUpdate; apiV3CompaniesInboxesEnvelopesAttachmentsPartialUpdate; apiV3CompaniesInboxesEnvelopesAttachmentsDestroy | app:46769, app:46880, app:46915 |
| GET | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/by-id/{envelope_id}/attachments/by-id/{id}/view-file/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsViewFileRetrieve | app:48258, app:17610, app:17647 |
| POST | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/by-id/{envelope_id}/workflow/` | GH | apiV3CompaniesInboxesEnvelopesWorkflowCreate | app:48808, app:17473 |
| POST | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/by-id/{id}/attachments/by-id/{id}/accomplish-hash/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsAccomplishHashCreate | app:47014, 4555.e2edfc9e:7675 |
| POST | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/by-id/{id}/attachments/by-id/{id}/accomplish/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsAccomplishCreate | app:46979, 4555.e2edfc9e:7682 |
| POST | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/by-id/{id}/attachments/by-id/{id}/destroy-hash/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsDestroyHashCreate | app:47084, 4555.e2edfc9e:8279 |
| POST | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/by-id/{id}/attachments/by-id/{id}/destroy/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsDestroyCreate | app:47049, 4555.e2edfc9e:8286 |
| POST | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/by-id/{id}/attachments/by-id/{id}/prepare-ebl-transaction-info-for-signing/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsPrepareEblTransactionInfoForSigningCreate | app:47824, app:64313 |
| POST | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/by-id/{id}/attachments/by-id/{id}/submit-signed-ebl/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsSubmitSignedEblCreate | app:47894, app:64322 |
| GET | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/custom-list-from-db/` | GH | apiV3CompaniesInboxesEnvelopesCustomListFromDbRetrieve | app:48958, app:22010 |
| GET | `/api/v3/companies/self/inboxes/by-id/{id}/envelopes/custom-list/` | GH | apiV3CompaniesInboxesEnvelopesCustomListRetrieve | app:48872, app:16117 |
| GET | `/api/v3/companies/self/inboxes/by-id/{id}/incoming-envelopes/list/` | GH | apiV3CompaniesInboxesIncomingEnvelopesListList | app:49381, app:16078 |
| GET | `/api/v3/companies/self/inboxes/by-id/{owner_id}/envelopes/by-id/{id}/attachments/by-id/{id}/get-thumbnail/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsGetThumbnailRetrieve | app:47713, app:5056, app:8311 |
| GET | `/api/v3/companies/{company}/inboxes/list/` | G | apiV3CompaniesInboxesListList | app:49466 |
| GET | `/api/v3/companies/{company}/inboxes/{inbox}/` | G | apiV3CompaniesInboxesRetrieve | app:46414 |
| PATCH | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/batch-update/` | GH | apiV3CompaniesInboxesEnvelopesBatchUpdatePartialUpdate | app:48840, app:64391 |
| GET | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/list/` | G | apiV3CompaniesInboxesEnvelopesListList | app:49130 |
| DELETE/GET/PATCH/PUT | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/` | GH | apiV3CompaniesInboxesEnvelopesRetrieve; apiV3CompaniesInboxesEnvelopesUpdate; apiV3CompaniesInboxesEnvelopesPartialUpdate; apiV3CompaniesInboxesEnvelopesDestroy | app:46536, app:46637, app:46673 |
| POST | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/attachments/` | G | apiV3CompaniesInboxesEnvelopesAttachmentsCreate | app:46735 |
| POST | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/attachments/create-from-inbox/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsCreateFromInboxCreate | app:48478, app:11 |
| GET | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/attachments/list/` | G | apiV3CompaniesInboxesEnvelopesAttachmentsListList | app:48511 |
| GET | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/attachments/{attachment}/document-tokens/{documenttoken}/` | G | apiV3CompaniesInboxesEnvelopesAttachmentsDocumentTokensRetrieve | app:47119 |
| POST | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/attachments/{attachment}/document-tokens/{documenttoken}/access/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsDocumentTokensAccessCreate | app:47241, app:17545 |
| GET/PATCH/PUT | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/attachments/{attachment}/document-tokens/{documenttoken}/documents/{document}/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsDocumentTokensDocumentsRetrieve; apiV3CompaniesInboxesEnvelopesAttachmentsDocumentTokensDocumentsUpdate; apiV3CompaniesInboxesEnvelopesAttachmentsDocumentTokensDocumentsPartialUpdate | app:47399, app:47533, app:47569 |
| GET | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/attachments/{attachment}/get-fiata-json/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsGetFiataJsonRetrieve | app:47603, app:17298 |
| POST | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/attachments/{attachment}/retry-third-party-validation/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsRetryThirdPartyValidationCreate | app:47859, app:17797 |
| GET | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/attachments/{attachment}/validate-xml-invoice/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsValidateXmlInvoiceRetrieve | app:47928, app:17021 |
| GET | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/attachments/{attachment}/view-audit-log/` | GH | apiV3CompaniesInboxesEnvelopesAttachmentsViewAuditLogRetrieve | app:48038, app:68282 |
| GET | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/attachments/{attachment}/view-fiata-preview-file/` | G | apiV3CompaniesInboxesEnvelopesAttachmentsViewFiataPreviewFileRetrieve | app:48148 |
| GET | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/attachments/{attachment}/view-watermarked-file/` | G | apiV3CompaniesInboxesEnvelopesAttachmentsViewWatermarkedFileRetrieve | app:48368 |
| GET | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/bdt-payload/` | GH | apiV3CompaniesInboxesEnvelopesBdtPayloadRetrieve | app:48609, app:16062 |
| GET | `/api/v3/companies/{company}/inboxes/{inbox}/envelopes/{envelope}/download-documents/` | GH | apiV3CompaniesInboxesEnvelopesDownloadDocumentsRetrieve | app:48707, app:17670 |
| GET/PATCH/PUT | `/api/v3/companies/{company}/inboxes/{inbox}/incoming-envelopes/{envelope}/` | G | apiV3CompaniesInboxesIncomingEnvelopesRetrieve; apiV3CompaniesInboxesIncomingEnvelopesUpdate; apiV3CompaniesInboxesIncomingEnvelopesPartialUpdate | app:49218, app:49316, app:49349 |
| POST | `/api/v3/ebl/accept-surrender-for-amendment/` | GH | apiV3EblAcceptSurrenderForAmendmentCreate | app:56424, app:64342 |
| POST | `/api/v3/ebl/amend/` | G | apiV3EblAmendCreate | app:56447 |
| POST | `/api/v3/ebl/create-bulk-draft-envelopes/` | GH | apiV3EblCreateBulkDraftEnvelopesCreate | app:56478, app:64375 |
| POST | `/api/v3/ebl/create-draft-envelope/` | GH | apiV3EblCreateDraftEnvelopeCreate | app:56507, app:64368 |
| POST | `/api/v3/ebl/delete-ebl-reject-draft/` | H |  | app:64336 |
| GET | `/api/v3/ebl/ebl-action-price/` | GH | apiV3EblEblActionPriceRetrieve | app:56536, app:64348 |
| GET | `/api/v3/ebl/ebl-price-table/` | GH | apiV3EblEblPriceTableRetrieve | app:56591, app:64357 |
| POST | `/api/v3/ebl/generate-signing-hash/` | G | apiV3EblGenerateSigningHashCreate | app:56646 |
| POST | `/api/v3/ebl/generate-transfer-hash/` | G | apiV3EblGenerateTransferHashCreate | app:56677 |
| POST | `/api/v3/ebl/issue-on-paper/` | G | apiV3EblIssueOnPaperCreate | app:56739 |
| POST | `/api/v3/ebl/issue/` | G | apiV3EblIssueCreate | app:56708 |
| GET | `/api/v3/ebl/pdf-data/` | G | apiV3EblPdfDataRetrieve | app:56770 |
| POST | `/api/v3/ebl/transfer/` | G | apiV3EblTransferCreate | app:56825 |
| GET | `/api/v3/ebl/{eblDocumentId}/` | G | apiV3EblRetrieve | app:56277 |
| GET | `/api/v3/ebl/{eblDocumentId}/cards/` | GH | apiV3EblCardsList | app:56351, app:64381 |
| - | `/api/v3/logos/by-company-id/{data}` | H |  | 6191.123e9840:26642, 8893.375d813b:986 |
| - | `/api/v3/logos/by-company-id/{id}/{logo_name}/` | H |  | app:5402, app:5407, app:5694 |
| - | `/api/v3/logos/by-user-id/{id}/{logo_name}/` | H |  | app:10113, app:10118 |
| - | `/api/v3/logos/by-user-id/{id}/{logo_name}/{e}` | H |  | app:9661 |
| GET | `/api/v3/logos/{logo}/` | G | apiV3LogosRetrieve | app:53864 |
| GET | `/api/v3/media-files/{id}/image/` | GH | apiV3MediaFilesImageRetrieve | app:56943, 4183.fc1fd74c:129, 4555.e2edfc9e:2912 |
| GET | `/api/v3/relay/` | G | apiV3RelayList | app:54566 |
| GET | `/api/v3/relay/constants/` | G | apiV3RelayConstantsRetrieve | app:54620 |
| GET | `/api/v3/relay/gas/` | G | apiV3RelayGasRetrieve | app:54674 |
| GET | `/api/v3/relay/stats/` | G | apiV3RelayStatsRetrieve | app:54728 |
| GET | `/api/v3/search/envelopes/list/` | GH | apiV3SearchEnvelopesListList | app:54857, app:22010, app:22097 |
| GET | `/api/v3/search/envelopes/{id}/` | G | apiV3SearchEnvelopesRetrieve | app:54784 |

#### Platform config & collections (15 paths)

| Method(s) | Path | Src | operationId(s) (generated client) | Evidence |
|---|---|---|---|---|
| GET | `/api/dcsa-env-vars/` | G | apiDcsaEnvVarsRetrieve | app:42751 |
| GET | `/api/env-vars/` | GH | apiEnvVarsRetrieve | app:42805, app:3890, app:26307 |
| - | `/api/third-party-system/{id}/logo/` | H |  | 6191.123e9840:20936 |
| POST | `/api/v3/` | H |  | app:16215 |
| GET | `/api/v3/collections/blockchain-key-types/list/` | G | apiV3CollectionsBlockchainKeyTypesListList | app:43436 |
| GET | `/api/v3/collections/countries/list/` | GH | apiV3CollectionsCountriesListList | app:43490, app:26955 |
| GET | `/api/v3/collections/document-types/list/` | G | apiV3CollectionsDocumentTypesListList | app:43598 |
| GET | `/api/v3/collections/list/` | GH | apiV3CollectionsListList | app:43706, app:26902 |
| GET | `/api/v3/feature-flags/` | G | getFeatureFlags | app:56864 |
| GET | `/api/v3/finance/categories/list/` | G | apiV3FinanceCategoriesListList | app:53652 |
| GET | `/api/v3/finance/institutions/list/` | G | apiV3FinanceInstitutionsListList | app:53706 |
| DELETE/GET/POST | `/api/v3/integrations/dcsa/v3/platform-connection/` | H |  | 4053.bcf2a2ff:651, 4053.bcf2a2ff:676, 4053.bcf2a2ff:699 |
| GET | `/api/v3/service/health/list/` | G | apiV3ServiceHealthListList | app:54912 |
| GET | `/api/v3/terms-and-conditions/list/` | GH | apiV3TermsAndConditionsListList | app:55049, app:26983 |
| GET | `/api/v3/whitelabel-config/` | G | getWhitelabelConfig | app:62970 |


---

## 2. Monetisation

### 2.1 The unit (𝕌) ledger

| Concept | Rule / value | Evidence |
|---|---|---|
| Currency of account | "units" (𝕌, rendered `&Uopf;`); **1 𝕌 = 1 USD** | price list footer "…1 𝕌 = 1 USD." chunk 4786:794; help `398321` |
| Storage precision | millicents: `UNITS_DENOMINATOR = 1e5` (1 𝕌 = 100 000). All API prices are `*_millicents` (`issue_price_millicents`, `transfer_price_millicents`, `amount_milicents` [sic], `price_milicents`) | const `l=1e5`; chunk 4786:275-286; chunk 6662:900 |
| Balance object | `credits` (regular), `promotional_credits`, `reserved_credits` (WS `credits` push). Getters: `regularCredits`, `promotionalCredits`, `totalCredits = regular + promotional` | app:27388-27396; app:26516 |
| Reservation | A pending blockchain transaction (`document_token_transaction.reserved_credits`, status `PENDING=1/SUCCESS=2/FAILURE=3`) reserves units. The UI deducts the reserved amount from promotional units if they cover it, otherwise from regular units. | app:11537; app:26516; const `DOCUMENT_TOKEN_TRANSACTION_STATUSES` |
| Unit types (balance popup) | **Regular**: "purchased directly on the platform". **Reserved**: "Some actions might reserve the units temporarily…". **Promotional**: "free … issued by %{platformName} as rewards for loyalty or during promotions". | chunk 8933:50-100 |
| Promotional rules | "valid for 3 months … used automatically whenever possible, with priority over regular units … valid for blockchain document transfer payments only, and can not be used for ACI filing fees, verification fees, or professional services fees" | chunk 6662:406 |
| Expiry / refunds | "Units (𝕌) expire after 3 years of account inactivity. Purchased units (𝕌) are non-redeemable and non-refundable. Units (𝕌) can not be transferred between companies." Audit type `BILLING_EXPIRED_UNITS` ("Removed units due to inactivity") | chunk 6662:415; chunk 9205:1290 |
| "Only regular units" services | company (re)verification: "Only regular units can be used for this service." | chunk 633:2428, 5193 |
| Pooled units | statistics filter `include_pooled_units` (label "Regular") vs `include_promo_units` ("Promotional"). **(inferred)** "pooled" = regular units pooled at company level (possibly shared across a company network) | chunk 8315:1211-1218; app:14655 |
| Spend reasons (`SPEND_REASONS`) | `issue, issue_ptc` (pay-to-collect), `transfer_envelope, company_verification, company_re_verification, professional_services_manual_document_creation, professional_services_custom_document_handling, professional_services_environmental_fee, professional_services_account_reactivation, professional_services_blockchain_key_activation, professional_services_consultation_call, other, SUBSCRIPTIONS_UPGRADE` | const ≈app:2250 |
| Credits-history record (`credits_history`) | `id, title, type_id, value, is_promotional, is_spend, spend_reason, regular_balance_before/after, promotional_balance_before/after, valid_until, created, user_id, department_id` (the department gives per-department cost allocation) | app:11655-11676 |
| Unit transaction types | server-provided list `unit_transaction_types` `{id,label}` (bootstrap collection) | app:26904; chunk 8315:1024 |

### 2.2 Price catalogue

**(a) Hard-coded constants** (`PRICING`, `const` ≈app:2680, in 𝕌; shown on the Price list page, chunk 4786:1259-1340):

| Key | 𝕌 | Price-list label |
|---|---|---|
| `EBL` | 10 | eBL list price (overridden by the volume table) |
| `COMPANY_VERIFICATION` | 15 | "Company verification using 3rd party service provider" |
| (server) `REVERIFICATION_FEE` | from `verification_settings` | "Yearly company reverification" |
| `CONCIERGE_ACCOUNT_RECOVERY_SERVICE` | 50 | "%{platformName} Concierge account recovery service (includes the double verification of requesting party)" |
| `MANUAL_DOCUMENT_PREPARATION_SERVICE` | 100 | "Manual preparation of documents at the request of a customer" / "Manual processing of documents as per customer's requirements" (per document/hour) |
| `PAPER_ISSUE_ENVIRONMENTAL_FEE` | 100 | "Environmental fee for issuing physical documents on paper — Shipping costs are not included." |
| `CONSULTATION_CALL` | 250 | "Consultation conference call with %{platformName} team" (per hour) |
| `CUSTOMER_INTERNAL_SERVICES_ASSISTANCE` | 500 | "Assistance with customer's internal processes…" |
| `COMPANY_REACTIVATION` | 500 | "Reactivation of a disabled company account due to late payment" |
| `ADC_EXPORT` | 15 | "Abu Dhabi Customs – Export" |
| `ADC_IMPORT` | 65 | "Abu Dhabi Customs – Import" |
| `UAE_MPCI` | 2 | "UAE Maritime Preload Cargo Information (MPCI)" ("MPCI filings are also available in monthly packages – View MPCI packages") |
| `PUT_DOCUMENT_ON_BLOCKCHAIN_PRICE` | 3 (3e5 millicents) | charged when the user ticks "Record the authenticity on blockchain" for a document type whose `blockchain_support = none` in an ACI envelope |
| `VERIFICATION_PRICE_UNITS` | 15 | used in the buy-units calculator |
| `BANK_PAYMENT_FEE_BUFFER` | 60 | calculator buffer for intermediary-bank fees (USD 10–60 warning) |

Evidence: const; chunk 6191:18714; chunk 6662:180,851-860.

**(b) Server-driven prices:**
- **Document types** (`/api/v3/collections/list/` → `document_types[]`): `issue_price_millicents` ("First transfer price"), `transfer_price_millicents` ("Consecutive transfer price"), `blockchain_transfer_limit` ("Number of hops", `null` = "No limit"), `retention_period`, `categories` ("Suitable for" / industry filter), `blockchain_support ∈ {full, partial, none}`. The price list groups them as:
  - **full**: "Documents with transfer of ownership on blockchain";
  - **partial**: "a record of authenticity";
  - **none**: "Documents without blockchain support … transferred completely off-chain".

  Evidence: chunk 4786:73-470,1150-1210.
- **Envelopes** (`specialized_envelopes[acid]`):
  - `PRICE` = ACI envelope price;
  - `SUBSEQUENT_FILING_PRICE` = re-filing with the same ACID;
  - `DOCUMENTS_CREDITS_SPENT_LIMIT` + `…_ENABLED` = a cap on document fees per ACI envelope;
  - `ENABLED`.

  Price-list rows: "Standard envelope" (0), "Egypt ACI Maritime envelope", "Egypt ACI Aviation envelope" (price + subsequent price). "You cannot use promotional units for this service." Evidence: app:17957-17990; chunk 4786:463-511,1316-1330.
- **eBL volume tiers**: `GET /api/v3/ebl/ebl-price-table/?month=M&year=YYYY` → `{paid_possession_transfers_current_month, table:[{start,end,price…}]}`.
  - UI: "The price of eBL is determined by the number of eBLs you send per month. The counter resets at the beginning of each month."
  - Columns: "Number of eBLs / month", "Price per eBL".
  - The current tier is highlighted: `isInPriceRange` uses `paid_transfers + 1`.
  - Last row: "Enterprise – For Enterprise level agreements contact sales" (`mailto:sales@cargox.io`).
  - Controlled by bootstrap flag `show_ebl_price_with_discounts_table`.

  Evidence: app:64355-64362; chunk 4786:103-204,1370-1400.
- **eBL action price**: `GET /api/v3/ebl/ebl-action-price/?ebl_document_id&ebl_action_type` (per-action pricing, e.g. switch to paper). Bootstrap `ebl_pricing_table["default_cargox"].SWITCH_TO_PAPER.issue_price_millicents` (`DEFAULT_PRICING_STRATEGY = "default_cargox"`, i.e. there are named pricing strategies). eBL docs carry `issue_price_millicents` and `original_price_millicents` (strike-through when a promotion applies). Evidence: app:64346-64353; chunk 1115:190-199; chunk 4183:593,1980.
- **Promotions**:
  - `active_promotional_periods[]` has `{id, product:{type, price_milicents, description}, start/end_date}`, with `CompanyPromotionalProductTypeEnum = EBL_TRANSFER_PRICE | TRADESUN_FREE_PRECHECK`. A price of 0 renders "Free eBL until %{end_date}". It is updated live via WS `promotional_period`.
  - `/api/v3/collections/promotions/list/` → `referral_promotion{referrer_credits_amount, referral_credits_amount}`.

  Evidence: chunk 4786:1340-1365; app:23128-23142; app:26535.
- **Transfer price before signing**: `POST /api/v3/companies/self/transfer-price/` with multipart `envelope_ids[]` (app:17695-17720). Who pays is selected with `WHO_WILL_PAY_CHOICES = i_will_pay | pay_to_collect | defer_payment` (note 08).
- **OCR pre-check price**: `GET /api/ocr-reviews/review-price/{envelopeId}/` → `{total, originalPrice, hasFreePromo, remainingFreeOcrReviews, disableReview}`.
  - Button "Review documents (%{freeOcr} Free)". When `total > 0` the CTA reads "Continue and pay".
  - Tooltip "No additional free document reviews are available for this envelope."
  - Only PDFs are eligible, and at least one of COO/Invoice/Packing List/CopyBL is needed.

  Evidence: app:64406-64420, 79162; chunk 6191:12297-12340, 12930; app:78607.
- **Company-network invite cost**: `GET /api/company-network/invites/costs/{childCompanyId}/` (app:31767). The UI is in the settings app. **(inferred)** An HQ pays the child's per-user licenses (help: "HQ covers the subscription fees for all child company users").

### 2.3 Buy-units wizard (`account/company/buy-units/*`, chunk 1208 + steps)

Steps (`BUY_CREDITS_STEPS`): `choose-credits → payment-and-billing → review → completed | credit-card-completed | freight-pay-completed`. All steps require role `accounting_manager` (app:3384-3445). The wizard state lives in Vuex `billing`: `buy_credits_package, buy_credits_payment_type, buy_credits_step, buy_credits_invoice_id, payment_intent, purchase_order_reference, billing_attn_to, eu_company_not_wish_to_validate, billing_address, currency` (app:14530-14553).

**Step 1 – Choose amount** (chunk 6662):
- Slider plus number field. The default is 1500 𝕌.
- `minUnits = min(MIN_UNITS_CREDIT_CARD=25, MIN_UNITS_BANK_TRANSFER=15) = 15`; `MAX_UNITS = 150 000`.
- Errors: "Entered value is too high!" / "Entered value is too low!"; help text "Minimum purchase: %{min_units} 𝕌".
- **Promotional bonus tiers** (percentage of purchased units, granted only while `today < promo_units_not_create_date` from bootstrap):

  | Units bought | Bonus |
  |---|---|
  | < 1 500 | 0 % |
  | 1 500–2 999 | 2 % |
  | 3 000–8 999 | 5 % |
  | 9 000–14 999 | 8 % |
  | 15 000–29 999 | 12 % |
  | ≥ 30 000 | 15 % |

  Evidence: chunk 6662:819-830.
- **"You will receive … With N you can pay for …" calculator:**
  - 3rd-party verification: shown green if the amount exceeds 15 + 60 buffer.
  - "~N Egypt ACI filings": `(units − 15 if not verified) / (ACI envelope price + 5 × SWB issue price)`.
  - "~N UAE MPCI filings": `units / 2` ("with optional add-ons").
  - "~N documents with transfer of ownership (i.e. eBL)": `units / EBL.issue_price`.
  - "~N proof of authenticity (i.e. certificates)": `units / SWB.issue_price`.

  Evidence: chunk 6662:790-860.
- **Currency**: USD by default. **SEPA companies** (`company.is_sepa_company`) may choose EUR with `forex.usd_to_eur` from `/api/v3/collections/forex/list/`. "Due to exchange rate differences please be aware that additional 3,00% fee is added." "Amount in words" comes from `GET /api/number2words/?number=&currency=` (chunk 6662:331-382,900-940).
- The package object `custom_package` is built client-side: `{id:"custom_package", name:"Unit package - N U", amount, amount_milicents, promotional_amount(_milicents), total_amount(_milicents), promotional_credits_percent, price, currency}` (chunk 6662:900). A server catalogue `credit_packages` / `/api/v3/collections/credit-packages/list/` also exists (legacy fixed packages, **inferred**).

**Step 2 – Payment & billing** (chunk 4240 + `BillingDetailsForm` chunk 598):
- Payment types come from `GET /api/v3/collections/payment-types/list/?currency=`. Model `payment_types`: `id, name, type, description, service_fee_percent, payment_instructions, bank_name, bank_address, swift_code, account_number, beneficiary{name,address}, transfer_fees[{currency,amount}]`. Evidence: app:8960-8985; chunk 4240:395.
- `PAYMENT_TYPES` / `PaymentTypeKind`: `bank_transfer` ("Usually takes: 3-5 days"), `credit_card` ("Instant", processed by Adyen), `paypal` ("Instant", present in the enum, no UI flow found), `manual_intervention`, `freight_pay` (PayCargo, "3-5 days").
- **Gating rules** (chunk 4240:995-1025):
  - Credit card is disabled unless the amount is at least **25 𝕌** AND the company has **bank verification** or an **MPCI connection** or is **carrier-verified**. Carrier status comes from `GET /api/v3/companies/self/payment-intents/carrier-verification/` → `{carrier_verified}`. UI text: "Credit card and Freight Pay payments are only available for companies that have completed verification or have an active MPCI connection."
  - Freight Pay requires `company.verified_bank` AND currency USD ("Freight Pay payments are only available when paying with USD.").
  - The default selection is credit card if allowed, otherwise bank transfer.
  - Fee shown: bank transfer shows "Service fee: X {currency}" (a fixed per-currency transfer fee); others show "Service fee: X%".
  - Extra fields: "Purchase reference number" (PO), billing "attn to", billing address (company address or one of `/api/v3/companies/self/additional-billing-address/list/`), billing emails (edited in company details, max 10).

**Step 3 – Review** (chunk 1398):
- Table: Units, Promotional units, Subtotal, Service fee (fixed bank fee or `price × service_fee_percent`), VAT (`company.vat_rate`), Total. The formula is `total = (price + fee) × (100 + vat)/100`.
- Bank details block: beneficiary name/address, IBAN, bank name/address, SWIFT. When `show_bank_transition` is set: "Please note that payments should now be made to our new bank account."
- **VAT logic:**
  - If the company is an EU VAT company, not verified in VIES, and its country is not `SI`, the user must tick "I do not wish to validate my VAT, and agree to received pro-forma / invoice with VAT applied" or validate the VAT in Tax settings first ("already paid invoices can not be amended").
  - With a valid VAT: "Reverse Charge – VAT exempt under Article 44 Directive 2006/112/ES".
  - Server errors: `billing_country` → "Billing country is not valid."; `vat_number` → "VAT number is not valid."
- **Bank / Freight Pay** → `POST /api/v3/companies/self/proforma-invoices/` with `{credit_package_id, credit_package_amount_of_credits, payment_type_id, purchase_order_reference, eu_company_not_wish_to_validate, billing_address_id, billing_attn_to, currency}`. The response inserts `proforma_invoices[]`. Toast: "Pro-forma invoice generated – Units will be added to your account automatically after you make a deposit." Evidence: app:15120-15175.
- **Credit card** → `POST /api/v3/companies/self/payment-intents/` (same payload). The browser is then redirected to `data.payment_provider_data.url` (Adyen hosted checkout, "Redirect to payment portal"). Errors go to `…/payment-intents/by-id/{id}/save-error/`. Evidence: app:14989-15035; chunk 1398:850.

**Step 4 – Completion pages:**
- **Bank** (chunk 6750):
  - "Use a SEPA or SWIFT bank transfer to pay the required amount."
  - "Only send payments from your company's bank account. Payments from 3rd parties are prohibited and will be rejected."
  - "Include payment reference number … or the received funds might not be credited."
  - "For SWIFT payments, please select the SHA (Shared) option."
  - Shows payment amount (with words), payment reference (the pro-forma `number`), payment due date (`payment_deadline`) and bank details, then "View pro-forma invoice".
  - If the PDF is not ready after **300 s**: "The process is taking longer than usual. We will notify you when it is completed."
- **Credit card return** (chunk 4366, route `cc-completed`): the router stores the query string (`payment_id, sessionId, sessionResult`). The page then:
  1. calls `GET …/payment-intents/adyen-payment-result/?session_id=&session_result=` → `result ∈ ResultEnum {completed, paymentPending, refused, canceled, active, expired}`;
  2. if completed, polls `POST …/payment-intents/by-id/{id}/get-invoice/` with a linear back-off (1 s, 2 s, 3 s…) until an invoice exists;
  3. toasts "Payment processed – Units have been added to your account."

  Other states: "Could not retrieve result of your payment", "Payment has been canceled". Evidence: chunk 4366:858-940; app:3706 (router hook).
- **Freight Pay** (chunk 3421): opens `https://app.paycargo.com/?brand=fiata`. The user must confirm "I understand that on PayCargo site I need to select [CargoX] as vendor, enter [amount] as total amount and copy the payment reference into the description".

### 2.4 Pro-forma invoices and invoices

- **Models** (`proforma_invoices` app:11180-11348, `invoices` app:11360-11413) share these fields: `company_id, payment_type_id, document (PDF attachment), currency, amount_of_credits, amount_of_promotional_credits, subtotal, service_fee_amount, service_fee_percent, total_without_vat, vat_amount, vat_percent, total, payment_deadline, issue_date, number, type, created`.
  - Pro-forma only: `cancelled_at`.
  - Invoice only: `proforma_invoice_id, purchase_order_reference, subscription_meta_data{plan_type…}`.
  - UI flags: `is_invalid, payment_completed, is_overdue, is_unpaid`.
- **Types** (`ABSTRACT_INVOICE_TYPES` / `AbstractInvoiceTypes` / `UnpaidInvoiceTypeEnum`): `credits` ("Units purchase"), `upgrade_subscription` / `recurring_subscription` ("Subscription" if `plan_type=CORE`, "Add-on" if `MPCI_PREPAID_FILINGS`), `overdue_subscription`, `overdue_user_licenses`, `settle_overdue_subscription` ("Overdue Payment"), `subscription_user_licenses` ("Subscription user licenses"), `store_card_on_file`, `integration_billing`, `settle_excess_volume_subscription`, `postpay`. Evidence: const; chunk 9254:55-90,586-599.
- **Statuses:**
  - Pro-forma UI: `INVALID` ("Invalid due to changes of VAT verification at the time the pro-forma invoice was active"), `COMPLETED`, `CANCELLED`, `OVERDUE`, `UNPAID`.
  - Invoice UI: `CANCELLED, COMPLETED, OVERDUE, UNPAID`.
  - Server enum `InvoiceStatus = PAID, UNPAID, OVERDUE, CANCELLED, INVALID`.

  Evidence: chunk 7145:95-150; chunk 9254:110-145; app:37387.
- **Lists:**
  - Pro-forma columns: Pro-forma invoice number, Issue date, Type, Payment deadline, Payment type, To pay, Status, Download PDF.
  - The Invoices tab merges invoices with **unpaid overdue pro-formas** (`overdue_subscription`, `overdue_user_licenses`), sorted by created date (chunk 9254:560-570).
- **Downloads**:
  - v3: `…/proforma-invoices/by-id/{id}/attachment/?temporaryLoginToken=` and `…/invoices/by-id/{id}/attachment/?temporaryLoginToken=` (app:11203,11364).
  - New service: `/api/invoices/invoices/{id}/download/`, `/api/invoices/proforma-invoices/{id}/download/`.
- **Settings-app takeover**: if flag `dali2757_addons` is on, the `billing/invoices`, `billing/proforma-invoices` and `billing/:path*` routes render the **settings.cargox.digital iframe** instead (app:3322-3380). The flag is off live, so the Vue pages are current.
- **Unpaid indicator**:
  - `GET /api/invoices/invoices/has-unpaid/` → `{hasUnpaid}` at bootstrap; live updates via WS `unpaid_invoices {has_unpaid}`.
  - Used only as a red badge on "Invoices" (when add-ons are on) or on "Subscriptions" via `company.hasOverdueSubscription()` (chunk 6191:23344-23374, 24101-24104).
  - **No hard blocking was found in the client** (inferred: enforced server-side).

### 2.5 Subscriptions

**Constants / enums:**

| Enum | Values | Evidence |
|---|---|---|
| `SUBSCRIPTION_PLANS` / `SubscriptionPlanName` / `NameEnum` | `FREE, FREE_VIP, FREE_LEGACY, BASIC, STANDARD, PROFESSIONAL, PREMIUM` | const; app:38749 |
| `SUBSCRIPTION_PLAN_TYPES` / `PlanTypeEnum` | `CORE` (main plan), `MPCI_PREPAID_FILINGS` (add-on: prepaid volume of MPCI filings) | const; app:38832 |
| `SubscriptionPlanPricingChargeType` / `ChargeTypeEnum` | `FLAT, PER_USER` | app:38799 |
| `SubscriptionPeriodInterval` / `IntervalEnum` | `YEARLY, MONTHLY` | app:38710 |
| `SubscriptionPeriodStatus` | `UPCOMING, ACTIVE, COMPLETED, COMPLETED_WITH_PENDING_PAYMENT, UPGRADED` | app:38737 |
| `SUBSCRIPTION_PAYMENT_METHODS` / `PreferredNextPaymentMethodEnum` | `CARD, CREDITS, PROFORMA` | const; app:38700 |
| `SubscriptionsCurrency` | 32 ISO currencies + `CREDITS` | app:38889 |
| Payment-intent data discriminators | `base_payment_intent, upgrade_payment_intent, renewal, settle_overdue, user_licenses, debt` | app:35463, 39128, 38347, 38473, 39298, 36395 |
| `SubscriptionEventType` (29) | `FIRST…FOURTH_FAILED_PAYMENT_NOTIFICATION, RECURRING_SUBSCRIPTION_PAYMENT_RETRY, EXCESS_VOLUME_PAYMENT_RETRY, DOWNGRADE_SCHEDULED/EFFECTIVE/CANCELLED, CANCELLATION_SCHEDULED/EFFECTIVE/WITHDRAWN, INITIAL_SUBSCRIPTION, OVERDUE_SUBSCRIPTION, SETTLED_OVERDUE_SUBSCRIPTION, SETTLED_EXCESS_VOLUME_SUBSCRIPTION, RENEWAL_REMINDER, RENEWAL_SUCCESSFUL, UPGRADED, USER_LICENSES_PURCHASED, USER_LICENSES_PAYMENT_FAILED, USER_LICENSES_CC_NOTIFIED, USER_LICENSES_UPDATED_BY_ADMIN, RESTRICTED_ACCESS, UNRESTRICTED_ACCESS, CHILD_COMPANY_SUBSCRIPTION_EXPIRING, REVOKED, VOLUME_WARNING, SUBSCRIPTION_TRANSFER` | app:38664 |

**State machine (inferred from the event types):**
- `INITIAL_SUBSCRIPTION → (RENEWAL_REMINDER → RENEWAL_SUCCESSFUL)*` for each period.
- On a failed payment: `FIRST…FOURTH_FAILED_PAYMENT_NOTIFICATION` + `RECURRING_SUBSCRIPTION_PAYMENT_RETRY` → `OVERDUE_SUBSCRIPTION` → `RESTRICTED_ACCESS` (features locked) → `SETTLED_OVERDUE_SUBSCRIPTION` + `UNRESTRICTED_ACCESS`.
- Downgrade and cancel are scheduled for the period end and can be cancelled (`DOWNGRADE_CANCELLED`, `CANCELLATION_WITHDRAWN`).
- Volume add-ons: `VOLUME_WARNING` → `EXCESS_VOLUME_PAYMENT_RETRY` → `SETTLED_EXCESS_VOLUME_SUBSCRIPTION`.
- Company network: `CHILD_COMPANY_SUBSCRIPTION_EXPIRING`, `SUBSCRIPTION_TRANSFER`.

**Endpoints** (`/api/subscriptions/*`, module 39215, app:41282-41990). All are consumed by the settings iframe (`account/general/subscriptions/{my-subscription,subscriptions-overview}` and `add-ons`), `useSettingsIframeApp` (app:3605-3634):

| Op | Path |
|---|---|
| plans | `GET /api/subscriptions/plans/` (also loaded at bootstrap step `fetchSubscriptionPlans` into `state.subscriptionPlans.plans[<planType>][]`, app:26772) |
| current | `GET /api/subscriptions/current-subscription/` |
| price breakdown | `GET /api/subscriptions/price-breakdown/{subscriptionPlanId}/`, `GET /api/subscriptions/number-of-users-breakdown/`, `GET /api/subscriptions/overdue-price-breakdown/` |
| upgrade | `POST /api/subscriptions/create-upgrade-payment-intent/` |
| downgrade | `POST /api/subscriptions/downgrade/`, `POST /api/subscriptions/cancel-downgrade/` |
| overdue | `POST /api/subscriptions/create-settle-payment-intent/`, `POST /api/subscriptions/settle-overdue/` |
| card on file | `POST /api/subscriptions/create-store-card-payment-intent/`, `POST /api/subscriptions/delete-stored-payment-method/` |
| Adyen (drop-in) | `GET /api/subscriptions/adyen-payment-methods/`, `POST /api/subscriptions/create-adyen-session/`, `POST /api/subscriptions/adyen-payment-details/`, `GET /api/subscriptions/adyen-payment-intent/{paymentIntentId}/` |
| child company | `GET /api/company-network/company/{childCompanyId}/subscription` |
| admin | see §6 |

**Company-side data shape (inferred from usage):**
- `company.subscription = { subscriptions: { CORE: {activeSubscriptionPlan:{name,label,entitlements:{KEY:…}, maxUsers}, activePeriod:{endsAt, numberOfSubscribedUsers, preferredNextPaymentMethod, pricing:{volume}, usedVolume}, billing:{outstandingPayments}}, MPCI_PREPAID_FILINGS:{…} }, trialEntitlements:{KEY:…} }`.
- Plan objects in `subscriptionPlans.plans[CORE][]` have `name, label, entitlements, isPublic`.
- Evidence: app:5456-5486 (`hasAccessTo`, `getActiveSubscription`, `hasOverdueSubscription`, `isSubscriptionOverdue`); app:64444-64450, 68293; chunk 7758:2533-2545; chunk 8853:1088; chunk 6191:21860-21880.

**Entitlements.** The client list is `SUBSCRIPTION_ENTITLEMENTS` (26 keys). The server list is `EntitlementType` (35 keys). Keys only on the server are marked ★:
`ACCOUNT_RECOVERY_ASSISTANCE, ACI_FILINGS, ADVANCED_PASSWORD_STRENGTH_POLICY` (client typo `…STRENGHT…`), `APPROVED_DOMAINS, AUTHENTICITY_VERIFICATION, BANK_TRANSFER_UNIT_PURCHASE, CONNECT_3RD_PARTY_APPS, CONTACT_MANAGEMENT, COMPANY_NETWORK_UNLIMITED_CHILD_COMPANIES★, COMPANY_NETWORK_STATISTICS★, COMPANY_NETWORK_USER_MANAGEMENT★, COMPANY_NETWORK_CONTACTS_SHARING★, COMPLETE_AUDIT_LOG, COMPLIANCE_REPORT, CREDIT_CARD_UNIT_PURCHASE, DEACTIVATE_USERS, DELEGATIONS_DELEGATE_TO_OTHER_COMPANY, DELEGATIONS_REPRESENT_COMPANY, DOCUMENT_TAGGING, DOCUMENT_CLASSIFICATION, ENVELOPE_TAGGING, FORCE_LOGOUT★, GENERATE_PDF_AUDIT_LOG, GRANULAR_PERMISSIONS, IDLE_SESSION_TIMEOUT★, IP_WHITELIST, NAIC_MPCI_FILING★, NAIC_MPCI_ATTACHMENT★, NAIC_MPCI_PREPAID_FILINGS★, PEN_TEST_REPORT, PRIVATE_KEY_SECURED_TRANSFER, SECURE_NON_DLT_DOCUMENT_TRANSFER, THIRD_PARTY_LOGIN, TRANSFER_TITLE, USERS_AUDIT_LOG` (const; app:36527).

**Feature gates found in this app:**

| Entitlement | Where | Effect |
|---|---|---|
| `GRANULAR_PERMISSIONS` | chunk 7758:2746 | If missing, the permission matrix is greyed out and **every new user is saved with all 13 roles** (incl. admin). Text: "Your current subscription plan does not support editing user permissions…" + "Get full access". |
| `DEACTIVATE_USERS` | chunk 7758:4487 | Activate/Deactivate button. It also requires: admin, not self, the user has logged in at least once, not the first company user, own company. |
| `USERS_AUDIT_LOG` | chunk 9205:2811 | Otherwise a CTA "Full audit log visibility is only available in paid plans…" (help: without it only the last 14 days). |
| `GENERATE_PDF_AUDIT_LOG` | app:68276-68297 | Per-document audit-log PDF. Otherwise a popup "This feature is available under %{subscriptionPlanName} subscription plan" (the name is taken from the first public plan that has the key). |
| `DELEGATIONS_REPRESENT_COMPANY` | app:3798 (route guard), chunk 6191:12520,12991,23257 | Delegations page and delegated ACI flows. |
| `DOCUMENT_CLASSIFICATION` | chunk 6191:19348 | Banner "Upgrade your subscription to automatically classify documents…" (trial: "New! Automatic document classification free for 45 days", chunk 6191:20995-21091). |

**User-license rules in "Add user"** (chunk 7758:552-568, 2530-2548):
- `maxUsers` limit → popup `LimitReachedPrompt` ("Users limit reached/exceeded", "You have reached the number of available %{entitlementText} allowed on your %{subscriptionPlanLabel} subscription plan", "Upgrade subscription" or "Contact your administrator…"). Evidence: chunk 1000:137-166 / chunk 624; chunk 8853:1088-1100.
- CORE subscription overdue → form disabled: "Your company still has some overdue subscription payments. Please settle them before adding a new user."
- Adding beyond `numberOfSubscribedUsers` (and not on the period's last day) → "Adding a new user will result in additional charges as a new license will have to be purchased."
- If `preferredNextPaymentMethod = PROFORMA` → blocked: "Your company has no available licenses and pays via proforma invoice. Please contact support to purchase additional licenses."

**Marketing and announcements:**
- Popup "Subscriptions are now available … With the Standard plan, you get: Easier team and user management / Advanced user protection features / Priority access to our support team / Streamlined ACI filings / And more features coming soon", with CTA "Upgrade to Standard".
- It is queued once per user through `not_seen_popup_notifications` key `SUBSCRIPTION_BASIC_PLAN` when the active plan is `BASIC` (chunk 6191:20985-21091, 25127).

**Help-centre facts (help `398308`, `398309`, `398310`, `520646`):**
- Basic (free, ≤10 users) vs Standard (unlimited users, per-user licence). Help says "Subscriptions are billed per user".
- 10 % yearly discount; renewal reminders 7 days (monthly) / 30 days (yearly) before renewal.
- Auto-renew charges the last used card, for the number of current users.
- Downgrade takes effect at period end, with no refunds.
- The launch was announced for 1 Oct 2025.

### 2.6 Add-ons (MPCI prepaid filings)

- Route `account/general/add-ons/:path*`: settings iframe, guarded by admin AND flag `dali2757_addons` (app:3630, 3822). The side-nav shows "Add-ons" and "Price list" under General when the flag is on (chunk 6191:24114-24120).
- Balance tab (user menu): for every subscription whose `activePeriod.pricing.volume` is set, it shows "MPCI Filings" with remaining `volume − usedVolume`. Tooltips: "Available number of filings in the current billing period" / "Exceeded number of filings in the current billing period" (chunk 6191:21855-21900).
- Entitlements `NAIC_MPCI_FILING`, `NAIC_MPCI_ATTACHMENT`, `NAIC_MPCI_PREPAID_FILINGS` (NAIC = UAE National Advance Information Center, "You can obtain your UAE MPCI system identification number from the UAE National Advance Information Center", chunk 4053:2219).

### 2.7 Postpay (server-side feature, admin-configured)

- Client ops: `GET /api/billing/active-postpay/` (`getCompanyActivePostpayBilling`), `POST /api/billing/create-postpay-payment-intent/` (app:30825-30905).
- Enums:
  - `ServiceTypes = adc_import, adc_export, mpci`; `ServiceType = MPCI`;
  - `BillingStatus = ACTIVE, SUSPENDED, DISABLED`;
  - `BillingAuditLogType = ACTIVATED, DEACTIVATED, SUSPENDED, RESTORED`;
  - invoice type `postpay`.
- Admin ops `postpay/add`, `…/{postpayConfigId}/update/`, `…/{serviceType}/qa/suspend|aggregate/`, `invoices/{id}/wait-for-payment|carry-forward` (§6).
- **(inferred)** Enterprise and filing-heavy customers can be switched from prepaid units to monthly post-paid billing per service (filings). Usage is aggregated into a `postpay` invoice; an unpaid invoice can be carried forward to the next period or the service suspended.

### 2.8 Affiliate programme and referrals

- **Capture:** on `/login`, `/create-an-account` or `/`, query parameters `affiliateid=` or `r=` are stored as `auth.affiliateId`, and `invitation=` as `invitationCode` (app:3700-3710). At registration they are posted as `referral_code` and `invitation_code` (app:19911).
- **Partner area:** available only if `company.is_affiliate_partner` (route guard `AFFILIATE_URLS`, app:3776).
  - Routes: `account/affiliate` ("Affiliate Summary Report", chunk 2952) and `account/affiliate/report` ("Summary report / All companies", chunk 4299).
  - Side-nav block `SidePanelAffiliate` (chunk 6191:23448-23470).
  - Data: `GET /api/v3/companies/self/referrals/summary/?start&end` → `referral_summary[]{referral(company), start_date, end_date, number_of_logins, regular_credits, spent_regular_credits, promotional_credits, spent_promotional_credits}` (app:11790-11804, 22739).
  - Columns: Company, Number of logins, Regular units / Promotional units (bought/spent), with a total row. "Export report to Excel" uses `…&format=xlsx&temporaryLoginToken=`.
- **Contact referral promotion** (for everyone): "Invite new contacts and get FREE UNITS (𝕌)! … Receive %{referrer_amount} 𝕌 for each invited partner that signs up … we will also add %{referral_amount} 𝕌 to the partner account" (chunk 6936:878-925). The amounts come from `referral_promotion`.

### 2.9 Other billing-related items

- **Billing details** (route `billing/details`, chunk 598 + 9988): company name, Attn to, VAT, address, address 2, ZIP, city, location. Saved via `auth/patchCompany` (`PATCH /api/v3/companies/self/`). Billing email is read-only here ("You will receive all billing related emails to this address, including pro-forma and invoice in PDF format…").
- **Tax settings**: see §3.4.
- **Legacy credits page** (`account/credits`, chunk 8435) and `billing/units-history` → redirect to route name `billing-credits-history`, which is not defined in this router (**inferred**: served by the settings app).

Chunks read for §2: 1208, 6662, 4240, 598, 9988, 1398, 6750, 4366, 3421, 9628, 7145, 9254, 4786, 8435, 8933, 2952, 4299, 6936, 9324, 1000/624 (limit prompt).

---

## 3. Company and user administration

### 3.1 Account area map (who sees what)

The account side panel (`SidePanelAccount`, chunk 6191:24040-24125) groups items as follows:

| Group | Items |
|---|---|
| Personal | Personal details, Blockchain keys, Privacy and security, Preferences, Notifications |
| Company | Company details, Company security, Company verification, Platform users, Contacts, Delegations, Rules and Filters, Company network, Company merge |
| Billing | Buy units, Tax settings, Invoices, Statistics |
| General | Subscriptions, Add-ons, Price list, Terms and conditions |
| — | Sign out |
| Affiliate block | Shown for affiliate partners only |

Visibility rules:

| Item | Condition | Evidence |
|---|---|---|
| Company details, Contacts, Invoices | hidden if `is_authority` (customs-authority account) | chunk 6191:23175, 23240, 23333 |
| Company security | `isCompanyAdministrator()` (+ route guard) | chunk 6191:24068; app:3814 |
| Company network | flag `kbs_1201_enabled` | chunk 6191:24072 |
| Company merge | `duplicateGroupStatus === "sealed"` AND admin | chunk 6191:24075 |
| Delegations | admin (+ route guard: entitlement `DELEGATIONS_REPRESENT_COMPANY` AND admin) | chunk 6191:24079; app:3798 |
| Billing items (Buy units, Invoices, Statistics, Tax) | `isAccountingManager()` | chunk 6191:24064 |
| Tax settings | `company.is_eu_vat_company` OR `is_non_eu_multiple_vat` (+ route guard) | chunk 6191:24083; app:3806 |
| Subscriptions | admin (route meta `requiresCompanyAdmin`) | chunk 6191:24114; app:3609, 3785 |
| Add-ons | admin AND flag `dali2757_addons` | chunk 6191:24117; app:3822 |
| Terms and conditions (`general/tac`) | role `administrator_access` | app:3590 |
| Verification icon | green if verified; warning if inside the re-verification window; red "get-verified" otherwise; or verified by carrier | chunk 6191:24090-24097 |

`RESTRICTED_URLS = [tax-settings, statistics, delegations, preferences, contacts-list, rules-and-filters, users-list, add-ons, company-security]` get the extra checks in `beforeEach` (app:3796-3828). Routes with `meta.requiredRole` redirect to `inbox` if the role is missing (app:3680-3698).

### 3.2 Company model (ORM `companies`, app:5390-5568)

Fields:
- Identity and address: `id, short_id, name, branch, address, address2, postal_code, city`, the Latin variants `name_latin, address_latin, postal_code_latin, city_latin`, `country, country_name, telephone, website, email`.
- Billing: `billing_attn_to, billing_emails[]`.
- Blockchain: `ethereum_address` (company "main account", no private key).
- Identifiers: `registration_number, duns_number, eori_number, lei_number, vat_number`.
- Tax: `vat_rate, country_vat_rate, is_sepa_company, is_eu_vat_company, is_non_eu_multiple_vat`.
- Branding: `logo, logo_name, logo_thumbnail`.
- Relations and flags: `default_inbox_id, latest_terms_accepted, is_affiliate_partner, affiliate_id, number_of_non_blockchain_transactions_last_month, pending_company_details_change_request`.
- Verification: `verified_dnb, verified_vies, verified_bank, is_consignor_verified_by_any_carrier, bank_verification_expires_at, verification_dnb{status,processed,reason…}, verification_vies, verification_bank`.
- Duplicates: `duplicate_entry_status, is_duplicate_group_sealed`.
- Other state: `dnb_verification_paid, last_approved_details_change_request_date, wants_invoices_instead_of_proforma, is_disabled, disabled_reason, created`, `inboxes[]`, `additional_vats[]`, `is_dnb_verification_disabled` (set after 2 failed D&B attempts), `fiata_freight_forwarder_id, is_third_party_verified, is_dcsa_issue_surr, subscription`.
- Country connectors: `adc_crn` (Abu Dhabi Customs CRN), `filings_mpci_identifier` (UAE MPCI ID), `has_morocco_customs_tag, morocco_customs_verification_valid_until`.

Methods:
- `isVerified() = verified_dnb && hasBankVerification()`.
- `hasBankVerification()`: when flag `enax663_bank_reverification` is on and the company is not 3rd-party-verified, the bank verification must still be before `bank_verification_expires_at`.
- `isInsideReverificationPeriod()` uses `PRE_DEADLINE_DURATION`.
- `hasAccessTo(entitlement)`, `getActiveSubscription()`, `hasOverdueSubscription()`, `hasUnpaidInvoices()`, `isMPCIConnected()`.

### 3.3 Company details and change-request review (`account/company/details`, chunks 4053 + 4109)

**Read view:**
- Name (+ Latin), branch, verified/unverified badge ("Reverify company", "Get verified").
- Address (+ Latin), postal/city (+ Latin), "CargoX ID" = company UUID with copy button.
- "National company registration number", "Company VAT Number".
- "Company Ethereum (ETH) address": masked; "Reveal ETH address" popup: "This address has no associated private blockchain key! Never use this address for crypto-currency transfers!"
- Website, phone, logo.
- "Copy company details" copies name, Latin name, address, reg. no. and VAT.
- Country connector boxes (§3.4.3).

**Edit form:**
- Fields: name, name (English characters), branch office, address (+ Latin), address 2, ZIP (+ Latin), city (+ Latin), location (ISO 3166 country), registration number, VAT (with link "You can add additional VAT numbers under TAX settings tab"), billing emails (multi-tag, **max 10**), phone, website, DUNS, EORI, LEI, logo.
- Only admins can edit, and only when:
  - there is no pending change request;
  - the company is not disabled;
  - the duplicate group is not sealed ("Cannot edit company details until your duplicate company record is resolved");
  - no D&B verification is `queued` or `pending_review` ("…until your pending verification is resolved").

  Evidence: chunk 4053:1060-1090, 3978-3985.

**Validation** (chunk 4053:4216-4235; chunk 4109):
- Required: name, country, address, postal code, city, registration number.
- **Automatic transliteration:** on input, `checkIfTransliterationNeeded` runs a `transliterate()` helper over the name, address, postal code and city. If the result differs (non-Latin script, e.g. Arabic or Chinese), the "(English characters)" field is shown, pre-filled with the transliteration, and becomes required. Users missing Latin fields are prompted via `GET/PATCH …/users/self/check-missing-latin-fields/` / `update-missing-latin-fields/` (chunk 4053:4274-4284; app:12808-12820; bootstrap `available_latin_fields`).
- Registration number: at least **2 digits**, at most **50 characters** (`MIN_COMPANY_REGISTRATION_NUMBER_DIGITS=2`, `MAX_…_LENGTH=50`) → "Invalid registration number format. Please enter the official company registration number exactly as issued…".
- DUNS: exactly 9 digits.
- VAT:
  - mandatory only for `SI` (`COUNTRIES_WHERE_VAT_IS_MANDATORY=["SI"]`);
  - formatted and checked with the **jsvat** `checkVAT` library;
  - prefix auto-added for SI; `EU_COUNTRIES_NOT_IN_VIES = GB, CH, NO, IS`;
  - validation for other countries only when flag `ts2380_is_vat_required_for_all_countries` (off);
  - error text `VAT_NUMBER_FORMAT_ERROR_MESSAGE`.
- Country must differ from any additional-VAT country.
- Phone numbers are validated via `POST /api/phone-numbers/validate/` (libphonenumber in chunk 4589).
- Country-specific registration-number hints (registration wizard, flag `dali_2809_improved_verifications`, chunk 6408:2453-2470):
  - **CN** "valid 18-character USCC";
  - **TR** "MERSIS, Ticaret Sicil, or Oda Sicil number. Do not enter the VKN number";
  - **AE** "Trade Licence, Chamber of Commerce, or Free Zone number";
  - **IT** "Numero REA (e.g. MI-1234567)".

**Change-request workflow:**
- Submit → `POST /api/v3/companies/self/details-change/` (201). The request is held in `pending_company_details_change_request{…fields, created, created_by}`. Nothing takes effect until CargoX approves: "All company details changes need to be reviewed by %{platformName}. This is a security measure to prevent fraudulent company details." (chunk 4053:1573).
- Status enum `COMPANY_DETAILS_CHANGE_REQUEST_STATUSES` / `Status5b5Enum`: `new → pending_review → approved | rejected` (const; app:61434).
- The banner shows the requester and date. If CargoX asks for more information by e-mail: "Please respond … before %{deadline}. If no response is received by that time, the company change request will be automatically rejected." (chunk 4053:1151).
- Audit types: `COMPANY_CHANGE_DETAILS`, `…_PUT_IN_REVIEW`, `…_REVIEW_PERIOD_EXTENDED`, `…_ACCEPTED`, `…_REJECTED`. There is also a history endpoint `GET /api/v3/companies/{c}/company-details-field-history/`.
- **Verification-voiding rules** (chunk 4053:4035-4050, 4177):

  | Changed field | Effect |
  |---|---|
  | `vat_number`, `name`, `name_latin`, `country` | voids VIES |
  | `vat_number`, `name`, `country`, `address` | voids D&B |
  | `postal_code`, `city`, `registration_number` | "may invalidate" |
  | VAT change with ADC connected | disconnects ADC |

  Warning text: "…you will loose your VERIFIED badge and will need to re-run the verification."

### 3.4 Verification (KYB) — `account/company/get-verified` (chunk 633)

"The company verification process … consists of two external checks, one by a bank, and the other by a 3rd party verification service… Some services on the %{platformName} Platform are only available to verified companies" (chunk 633:41). A progress percentage is computed over 3 steps (account, bank, D&B).

#### 3.4.1 Bank verification
- Done by **buying units by bank wire from the company's own account**: "…as we use the payee information to validate your company details." SEPA takes up to 3 business days, SWIFT 5–7 (chunk 633:370-376).
- **Re-verification every 12 months** (flag `enax663_bank_reverification`, currently off live):
  - `POST /api/v3/companies/self/bank-reverification/` charges `REVERIFICATION_FEE` from regular units.
  - It requires a paid invoice in the last 30 days: `GET …/has-paid-invoice-in-re-verification-time-window/` → `{has_paid_invoice_in_re_verification_time_window}`.
  - Popup states: "Successful reverification", "Reverify company", "Error – not enough balance", "Error – New transaction required" ("Your last invoice is more than 30 days old… payment must be made using bank transfer (not credit card)").

  Evidence: chunk 633:2380-2470, 2853-2916; app:20740-20768.
- Settings come from bootstrap `verification_settings{DNB_VERIFICATION_PRICE, DNB_VERIFICATION_PRICE_USD, REVERIFICATION_FEE, PRE_DEADLINE_DURATION}` (app:20494-20506).

#### 3.4.2 Third-party (Dun & Bradstreet) verification
- Enabled only after bank verification.
- Charge: "You will be charged %{amount} 𝕌 for this verification. Only regular units can be used", unless `dnb_verification_paid` is already set. On insufficient units it shows `PopupInsufficientCredits`, "Not Enough Units (𝕌) … Top up units" (chunk 633:5270-5300, 5330-5377).
- The popup lists the empty optional identifiers ("We strongly recommend that you enter all other identifiers such as … numbers": registration, VAT, DUNS, LEI, EORI, telephone, website).
- Start: `POST /api/v3/companies/self/verify/` `{type}`. Types (`CompanyVerificationTypeEnum`): `dnb, vies, bank, carrier_hmm, CARRIER_YM`.
- Statuses: `queued, verified, re_verified, not_verified, pending_review` (`CompanyVerificationStatusEnum`, app:59134-59150; const `VERIFICATION_STATUSES`).
- `pending_review` = manual review, which includes checking **possible duplicate companies**: "…usually finalised within one working day".
- Failure:
  - First failure: "Your previous verification failed", with a retry after editing details.
  - Second failure (`is_dnb_verification_disabled`): the user must e-mail an official registry document (PDF, English or sworn translation) to support@cargox.io with subject "Company verification for {name}" (chunk 633:139-178).
  - "Reason for verification failure:" shows `verification_dnb[…]`.
- Notifications: types `COMPANY_VERIFICATION` (10) and `COMPANY_VAT_NUMBER_VERIFICATION` (11). Rule event `company_verification_changed`.
- Server flags: `dali_2809_improved_verifications`; `dali_2822_llm_assisted_scoring_entity_resolution` (**LLM-assisted entity resolution**, inferred to score D&B matches/duplicates); `kbs1422_verification_removal_enabled` (off); `kbs1422_inactive_companies_enabled`.

#### 3.4.3 Carrier and country-specific verifications / connectors (company-details page)

| Connector | Condition | Flow / fields | API | Evidence |
|---|---|---|---|---|
| **Carrier verification** (HMM, YM) | server list `verified_by_carriers`; `company.is_consignor_verified_by_any_carrier` | The carrier vouches for its consignor. Counts as "verified" icon and unlocks card payments | `GET …/payment-intents/carrier-verification/` | chunk 6191:24093; chunk 4240:372 |
| **Abu Dhabi Customs (ADC) CRN** | `company.country === "AE"` | "available only for companies incorporated and registered in United Arab Emirates with a valid VAT number". Enter CRN → lookup shows the matching company (name, Emirate) → "Confirm connection". Errors: "The provided CRN does not exist… Abu Dhabi TAMM service"; "VAT numbers do not match…". Admin only | `GET /api/companies/adc-crn/{adcCrn}/`, `POST /api/companies/adc-crn/confirm/` | chunk 4053:1640-1807, 2132-2155 |
| **UAE MPCI** | always (not in edit mode) | "UAE MPCI ID" (from UAE NAIC) + "UAE MPCI Operator type" ∈ `FREIGHT_FORWARDER, FREIGHT_FORWARDER_AGENT, SHIPPING_LINE, SHIPPING_AGENT, NVOCC`; edit/remove. Admin only | `GET/POST/DELETE /api/filings/ae/mpci/connect/` | chunk 4053:2197-2296, 310-331, 2628; const `MPCI_OPERATOR_TYPES` |
| **TradeGo** (DCSA platform) | flag `automatic_transfer_of_trgo` (off) | "Enter the TradeGo identifier for the account you want to automatically receive your eBL"; checkbox "I want to automatically send all issued eBLs to this external contact"; field `partyCode`. Admin only | `GET/POST/DELETE /api/v3/integrations/dcsa/v3/platform-connection/` | chunk 4053:2713-2804, 651-699 |
| **Morocco Customs Verification** | `company.has_morocco_customs_tag` AND flag `chic_2096_customs_verification` (off) | Shows the "CargoX short ID" (`GET /api/v3/companies/short-id/`) to give to Moroccan customs, "Verified until …" / "Verification has expired and needs to be renewed". Notification 41 `MOROCCO_CUSTOMS_VERIFICATION_EXPIRING` | `GET /api/v3/companies/short-id/` | chunk 4053:3236-3290 |
| **Egypt (NAFEZA / EST)** | whitelabel `est` or NAFEZA SSO | Login via NAFEZA; ACI validation; `acid_disabled_countries` + env `IP_ACID_BLOCK_ENABLED` block ACI by IP country or company country (demo whitelabel exempt) | `/api/v3/sso/nafeza/*` | app:27490-27494; note 08 |

### 3.5 Tax settings / VAT (`account/company/tax-settings`, chunk 2968)

- Explanation: "%{platformName} is a provider of electronic services, and as such required to charge VAT to all EU customers at the rate of their originating country…". Verifying the VAT gives reverse charge (Art. 44 Directive 2006/112/EC). **Slovenian companies always pay VAT** (CargoX d.o.o. is in Ljubljana).
- Primary VAT box: shows `vat_number`; "TAX location" (`country_name` + `country_vat_rate`); "Verify now" → `company/startVerification("vies")`. States: in progress, pending review, failed ("…kindly visit the VAT Information Exchange System (VIES)…"), success ("…exempt from paying VAT … on all future invoices").
- **Additional VAT numbers** (for companies registered for VAT in several countries). They can be added only after the primary VAT is verified.
  - Model `additional_vat{id, company_id, vat_number, country, country_name, vies_verification, verified_vies, created}`.
  - `POST /api/v3/companies/self/additional-vat/` ("Add and verify now"), `POST …/{id}/verify/`, `DELETE …/additional-vat/by-id/{id}/`.
  - The country must differ from the primary one.
  - Audit `COMPANY_ADD_ADDITIONAL_VAT` / `COMPANY_DELETE_ADDITIONAL_VAT`.
- Pro-formas become `INVALID` if the VAT verification changes while they are open (§2.4).

### 3.6 Users, roles and permissions

#### 3.6.1 User model (ORM `users`, app:9785-9843)

- Identity: `id, roles[], company_id, is_active, first_name, last_name, name, email, company_department_id, notes, locale, role_at_company` (Position/Title), `telephone, latest_login, password_set`, `show_welcome_screen`, `logo*`, `blockchain_keys[]`, `insecure_login_method_reminder`, `notifications[]`.
- System user: `is_cargox_system_user`.
- UI preferences: `compact_layout, dark_mode, envelope_layout, envelope_layout_width/height_percent, envelope_details_view, left_navigation_opened, mobile_left_navigation_opened`.
- Consents and notices: `created, subscribe_to_platform_news, latest_terms_accepted, latest_dpa_accepted, not_seen_popup_notifications, notified_changelog_version, ip_country, sso_crosslink_from_nafeza, allows_being_contacted_by_cargox`.
- Security and signing: `allows_signature_delegations, is_disabled_on_company, quick_sign_and_transfer, security_settings{idle_session_timeout, advanced_password_policy_at}, password_reset_needed`.

#### 3.6.2 Role (permission) keys — complete list

`USER_ROLES` (const ≈app:2210-2235), shown in `PopupAddEditUser` (chunk 7758:2460-2530) and read-only in `app-permissions` (chunk 5838:1258-1610):

| Group (UI heading) | Key | UI label | Tooltip | Notes |
|---|---|---|---|---|
| Company permissions | `administrator_access` | Administrator access | "This role allows modifying permissions for other users and change company details." | **Blockchain-recorded** (disabled while a key transaction is pending). Selecting it force-enables and locks all other roles. `isCompanyAdministrator()` |
| Company permissions | `blockchain_key_management` | Blockchain key management | "…activation and deactivation of blockchain keys for users." | approve/disable other users' keys |
| Company permissions | `accounting_manager` | Manage company finance | "…buy units and view company balance." | Billing, buy units, statistics, tax, price list |
| Company permissions | `company_network_manager` | Manage company network | "…invite companies and change settings inside company network." | only if flag `kbs_1201_enabled` |
| Standard envelope permissions | `document_creator_standard_envelope` | Create standard envelopes and upload documents | "…prepare standard envelopes for transfer." | |
| Standard envelope permissions | `document_manager_standard_envelope` | Transfer standard envelopes | "…execute transfers." | **Blockchain-recorded** |
| ACI envelope permissions | `document_creator_aci_envelope` | Create ACI envelopes and upload documents | | |
| ACI envelope permissions | `document_manager_aci_envelope` | Transfer ACI envelopes | | |
| Contacts permissions | `contacts_manager` | Connect with other companies | "…accept and send out invitations to connect…" | contacts routes guard |
| Rules permissions | `rules_manager` | Manage workflow rules | "…rules which are triggered by events on the platform (e.g. envelope received)." | rules route guard |
| Delegation permissions | `delegated_document_creator` | Create delegated ACI envelopes and upload documents | | |
| Delegation permissions | `delegated_document_manager` | Transfer delegated ACI envelopes | "…execute delegated transfers." | |
| Documents permissions | `documents_app_document_manager` | Manage documents | "…create, edit, archive, restore, and duplicate the documents." | Document Creator app; only if flag `enax689_envelopes_app_switcher` |

Unreferenced role: `USER_ROLE_FILINGS_AE_MPCI_DELEGATES` appears in `disabled_delegation_keys` but is **not defined** in `USER_ROLES` (chunk 7758:2444). **(inferred)** A planned "UAE MPCI delegates" role.

**Granting rules** (chunk 7758:2410-2450):
- A user can only grant roles they hold themselves.
- While any of the target user's keys has `transaction_pending`, the two blockchain-recorded roles (`administrator_access`, `document_manager_standard_envelope`) and `contacts_manager` / `rules_manager` are locked ("Some options are disabled because a blockchain transaction is in progress"). The component marks the first two as `blockchain_recorded_permissions` with a pending indicator. **(inferred)** Admin and transfer rights are written to the chain together with the user's key approval, so they cannot change mid-transaction (chunk 7758:2372-2440).
- `hasAllPermissions()` shows "Administrator (all)" vs "Limited" in lists. It excludes feature-flagged roles when the flag is off (app:9665-9676).
- Saving requires ticking the **"Declaration of Authorisation. We hereby authorise %{first} %{last} to act on our behalf on %{company} platform."** Without it: "You need to agree with the Declaration of Authorisation to add a new user!"
- Re-authentication: `auth/confirmAuthentication` → `POST /api/v3/jwt-token/confirm/` is used by the "Session expired" re-login popup (chunk 5159) and by blockchain-key unlock (chunk 3284:638). The add/edit-user popup resets a `changes_confirmed_with_authentication` flag when it closes (chunk 7758:2777; app:19493, 20086). **(inferred)** Permission changes require a fresh confirmation.

**3rd-party permissions** (per external system / OAuth app) are in §7.1.

#### 3.6.3 Users UI (`account/company/users`, chunks 4150 / 8853 / 7758 / 5838 / 2419 / 4219 / 3103 / 9205)

- **Tabs:** Users, System users, Connected applications, Audit log.
- **Users list** columns: user (avatar, name, e-mail with a warning "This email domain is not in the approved domains list"), phone, last login, permissions ("Administrator (all)" / "Limited"), status (`deactivated`, `invited` = pending activation). Search.
  - The approved-domain warning comes from `GET /api/company-security/` → `approvedDomains.nonMatchingUsers` (chunk 8853:300-320).
  - Add user is admin-only and not for disabled companies.
  - With the company network: an HQ admin who is a `company_network_manager` gets a **company dropdown** to manage child-company users. `canEditCompanyNetworkUsers = isHQ || settings.manageUsers`; otherwise "You don't have permission to add or edit users due to a company network setting enforced by headquarters." (chunk 8853:344-411, 1160-1200).
- **Add/Edit user** (2 steps: Personal details → App permissions):
  - Fields: photo, first/last name, e-mail, Department/Branch (select, create or delete departments: `POST /api/v3/companies/self/add-department/`, `DELETE …/delete-department/`, list `GET …/user-departments/`), Position/Title.
  - Create `POST /api/v3/companies/self/users/` (multipart incl. `accept_declaration_of_authorisation`, `roles`); edit `PATCH /api/v3/companies/self/users/by-id/{id}/`. The public `UserRequest` schema adds `email_override, reset_password, verification_code`.
  - The invited user gets an activation e-mail → `/activate-account/:user_id/:email_signature/` (note 08).
- **User side-bar:**
  - personal details;
  - "Reset password" (active users only; `PATCH` with `reset_password`, "…The user will get an email with a link…");
  - blockchain keys list with approve/disable (hash-sign flow, note 08; "Disable all user blockchain keys" bulk popup);
  - **Sign-in history** (`GET …/users/{id}/login-attempt/list?…`): columns Date, Method (Blockchain key / Private key / Password / Other…), IP Address, Device, Status (Successful/Failed); filters by status and date, search by device/IP (chunk 5838:509-730, 1071-1162);
  - App permissions;
  - Edit user; Activate/Deactivate (`PATCH /api/v3/companies/self/user-status/ {enabled, user_id_list[]}`, app:64261-64268);
  - Delete user (blocked while the user has active blockchain keys: "This user still has active blockchain keys. Please remove them first.").
  - Deactivate text: "Their account and subscription will remain active, but they will not be able to access the platform…" A user disabled on the company is signed out via WS `user`.
- **System users** (chunk 4219): table with Blockchain ID (key type + address, "Recommended" badge) and Permissions. Explanation (chunk 7758:2837-2877):
  - "%{platformName} System User is a part of %{platformName} Concierge Service … allows us to help you in case you lose your blockchain key or forget its password.";
  - "free of charge … for up to one (1) incident yearly. Further interventions are charged per our price list" (50 𝕌);
  - opting out is done by e-mail. **This is a CargoX staff principal inside every customer company (inferred).**
- **Signature delegation:** users can opt in to "Allow other users to sign electronic bill of ladings in my name" (`allows_signature_delegations`, chunk 7312:26-39). The list is `GET /api/v3/companies/{c}/users/signature-delegations/`. Audit `USER_CHANGE_SIGNATURE_DELEGATION`.
- **Welcome / missing key:** the first login shows "Before you continue… a digital signature using your blockchain key is required" → "Create blockchain key" (chunk 7758:14-56, 412-430).

### 3.7 Delegations (power of representation for ACI filing) — `account/company/delegations` (chunk 1409)

- **Purpose:** a *principal* company authorises a *representative* (e.g. a freight forwarder) to file ACI envelopes on its behalf. A *payee* company pays the fees.
  - Sections: "Representatives – Companies filing documents on our behalf" and "Principals – Companies on whose account we are filing documents".
  - Columns: Company, Active from, Payee, Status, Actions.
- **Model** `delegation{id, status, principal_id, representative_id, payee_id, delegation_change_request, updated}` (app:6010-6052).
- **Statuses:**
  - `DELEGATION_STATUSES` / `DelegationLookupStatusEnum`: `pending, active, rejected, revoked, terminated, pending_change` (UI "PENDING PAYEE CHANGE").
  - Change-payee request: `pending, accepted, rejected, canceled`.
- **History actions** (`DELEGATION_AUDIT_LOG_ACTIONS`): `CREATE, ACCEPT_DELEGATION_INVITATION, REJECT_DELEGATION_INVITATION, CHANGE_PAYEE_REQUEST, CHANGE_PAYEE_ACCEPT, CHANGE_PAYEE_REJECT, CHANGE_PAYEE_CANCEL, REVOKE, TERMINATE, RESEND`.
- **Transitions / API** (app:23905-24270):

  | Action | Actor | API |
  |---|---|---|
  | Invite representative | principal | `POST /api/v3/companies/self/delegations/ {representative, payee}` |
  | Accept / Reject | representative | `PUT …/delegations/by-id/{id}/` with `status` |
  | Resend | principal | `GET …/{id}/resend/` |
  | Revoke | principal | `PUT …/{id}/revoke/` |
  | Terminate | representative | `PUT …/{id}/terminate/` |
  | Change payee | principal | `PUT …/{id}/change-payee/ {payee}` |
  | Respond to change | representative | `PUT …/{id}/respond/ {respond_status}` |
  | Cancel change request | principal | `DELETE …/{id}/cancel-change-request/` |
  | History | both | `GET …/{id}/history/` |
  | Find by ACID | both | `GET …/delegations/by-acid-number/{acid}/` |

- **Legal texts:** "Power of representation – By accepting the power to represent, you will be able to transfer ACI electronic documents on %{company_name} platform on behalf of %{principalName} with %{payeeName} as payee. Acceptance will come into force with immediate effect." There are matching texts for terminate, reject and revoke (chunk 1409:1348-1516).
- **Related:** notification 13 `DELEGATION_REPRESENTATIVE_INVITATION`; the side-nav badge counts pending delegations + change requests (`getPendingDelegationCount`, app:20799); WS `delegation`, `envelope_delegation_completed`; roles `delegated_document_creator/manager`; entitlements `DELEGATIONS_REPRESENT_COMPANY`, `DELEGATIONS_DELEGATE_TO_OTHER_COMPANY`; statistics show "Delegated units spent" and "Sent on behalf of"; lookup `GET /api/v3/lookup/delegations/list/`; MPCI `connected-delegations`.

### 3.8 Contacts, invitations and external contacts

- **Why contacts matter:** "Only connected companies can exchange documents." (chunk 6936:65).
- **Contact model** `contacts{id, company_id, my_inbox_id, their_inbox_id, email, invited_user, message, invitation_code, note, status, created, created_by_id, resolved, resolved_by_id, resolved_by_company_id, contact_person_id, contact_type, contact_of[]}` (app:5850-5889).
- **Types** (`ContactTypeEnum`):
  - `direct_contact` ("My contact – contacts that I've added as a company directly");
  - `network_contact` ("Network – contacts of other child companies in the network, and HQ");
  - `shared_contact` ("Shared – contacts shared by other companies in the network").

  The "Contact of" column lists the owners (chunk 6936:707-733).
- **Status** (`CONTACT_STATUSES`): `pending, accepted, accepted-via-another-user, rejected`.
- **Tabs** (route guard `contacts_manager`):
  - Contacts list: Company, Contact type, Contact of, Country, City, Branch office, Note/Reference. Side-bar shows ETH address, phone, address, VAT, contact person, e-mail and a **company-private note** ("A custom note about this company for your coworkers to see").
  - External contacts.
  - Sent invitations: Invited email, Invited by, Invitation sent on; statuses; "Cancel Invitation".
  - Received invitations: accept/reject.
- **APIs:**
  - `GET/POST /api/v3/contacts/`, `PATCH/DELETE /api/v3/contacts/{id}/` (note);
  - `POST /api/v3/contacts/{id}/grant/` (accept/reject, `ContactGrantDtoStatusEnum = accepted|rejected`);
  - `POST /api/v3/contacts/reestablish/`;
  - invitation landing `GET /api/v3/registrations/invitations/by-invitation-code/{code}/`.
- Deleting a contact also deletes any delegation with it (chunk 6936:763-768). `CONTACT_MAX_NUMBER_OF_EMAILS_ALLOWED = 10`. Notification types 1 `CONTACT`, 4 `INVITATION`, 5 `INVITATION_REJECTED`. Rule event `contact_invitation_accepted`.
- **External contacts** (chunk 8957):
  - "companies to whom you can transfer the electronic Bill of Lading (eBL), even if these companies are not part of the CargoX platform."
  - Fields: `company_name, address, location{name}, email`, provider logo.
  - CRUD at `/api/v3/external-contacts/` (+ `/{id}/`). Read-only sources: `GET /api/v3/external-contacts/egypt/` (always fetched) and `/bdt/` (fetched when flag `enax1462_external_contacts`).
  - Providers (`EXTERNAL_CONTACT_PROVIDERS`): `TRADE_TRUST` (TradeTrust), `EST`, `FINASTRA`, `TRGO` (TradeGo), `CARY`. The server `ProviderEnum` adds `CARGOX, DCSA_EXTERNAL_PLATFORM`.
  - **(inferred)** `bdt` = CargoX's legacy "Blockchain Document Transfer" network (flags `kbs_1614_bdt_external_contacts`, `dali_3214_bdt_legacy_send_sweep`).

### 3.9 Company network (parent/child companies)

Flag `kbs_1201_enabled` (on). UI: the settings iframe at `account/company/network/:path*/` and `/company-network-landing/:invite_id/`. The client-side logic and APIs visible here:

| Capability | API (module 15087, app:31274-32740, + hand-written app:63700-63960) |
|---|---|
| My position | `GET /api/company-network/me/` → `{parent, children[]}` (HQ = has children and no parent) |
| Network overview / parent | `GET /api/company-network/`, `GET /api/company-network/parent/` |
| All companies | `GET /api/company-network/companies-list/` → `{items:[{id,name,…}]}` |
| Connections | `GET /api/company-network/connections/` |
| Settings | `GET/PUT /api/company-network/settings/` → e.g. `manageUsers` (HQ lets children manage their own users); `ContactSharingSettings = share_all \| no_sharing` |
| Invites (outgoing) | `GET /api/company-network/invites/`, `POST …/invites/company/` (invite an existing CargoX company), `POST …/invites/email/` (invite by e-mail → registration with redirect `/account/company/network/join/…`, chunk 6408:2443) |
| Invites (incoming) | `GET …/invites/incoming/`, `GET …/invites/incoming/{inviteId}/`, `POST …/invites/{inviteId}/accept/`, `POST …/invites/{inviteId}/decline/`; `InviteStatus = pending, joined, declined` |
| Cost preview | `GET …/invites/costs/{childCompanyId}/` |
| Child company admin (HQ) | `GET …/company/{child}/` (users), `POST …/company/{child}/create-user`, `POST …/company/{child}/user/{u}/update-user/`, `DELETE …/company/{child}/user/{u}/delete/`, `GET …/user/{u}/login-activity?page=`, `GET …/user/{u}/blockchainkey-list`, `POST …/blockchainkey/{k}/approval-hash/ \| approve/ \| disable-hash/ \| disable/`, `GET …/company/{child}/user-departments/`, `POST …/create-department/`, `GET …/company/{child}/subscription` |

- Entitlements: `COMPANY_NETWORK_UNLIMITED_CHILD_COMPANIES`, `…_STATISTICS`, `…_USER_MANAGEMENT`, `…_CONTACTS_SHARING`.
- Statistics pages have a **company filter** (multi-select of network companies, `company_ids[]`); "Department filter can only be used when working with your own company" (chunk 7058:214-612; chunk 8315:476).
- Notification 30 `COMPANY_NETWORK_INVITATION` → routes to `company-network/landing/{reference_id}`. Subscription event `CHILD_COMPANY_SUBSCRIPTION_EXPIRING`.
- Help: HQ pays the child users' subscriptions. If the HQ is on Free and a child on Standard, the child loses Standard at period end.

### 3.10 Company merge (duplicate accounts)

- **Detection:**
  - At registration `POST /api/v3/company/validate/` → `{similarCompanyExist, isCargoXVatUsed}`. Popup "Notice: Possible duplicate account … Only one CargoX account per company is allowed… Check with coworkers first… Duplicate accounts can cause issues and may lead to shipment delays." Using CargoX's own VAT number → "Please provide your own company's TAX number!" (chunk 6408:2505-2545).
  - Also during D&B manual review (§3.4.2).
- **Entry status per company** (`COMPANY_DUPLICATE_ENTRY_STATUS` / `DuplicateCompanyEntryStatus`): `new, duplicate, not_a_duplicate, main`.
- **Group status** (`CompanyDuplicateGroupStatus`): `open → sealed → merge_in_progress → merged`. WS `duplicate_group` updates it. "Company merge" appears in the menu for admins when `sealed`.
- **APIs:** `GET /api/company-merge/`, `PATCH /api/company-merge/accept/`, `PATCH /api/company-merge/reject/ {reason…}`. `AdminMergeRejectReason = wrong_main_account, not_duplicate, need_more_info, inactive_email_duplicate, other`. `CompanyMergeDuplicateStatus = accepted|rejected`.
- Notifications 31 `COMPANY_DUPLICATE_MERGE`, 32 `…_STOPPED`, 33 `…_MERGED`. Audit `COMPANY_MERGE_CREATED, …_SEALED, …_UNSEALED, …_ACCEPTED, …_REJECTED, …_MERGED`.
- **(inferred) Flow:** CargoX staff group the duplicates and pick the "main" account → seal the group → each duplicate's admin accepts or rejects in the settings UI → staff merge users and data into the main account.

### 3.11 Company audit log (`account/company/users/audit-log`, chunk 9205)

- **Entry model** `audit_log_entries{id, company_id, user_id, affected_user_id, logged_in_via, data, comment, created, category, category_display, type, type_display}` (app:11900-11948).
- **List:** `GET /api/v3/companies/self/audit-log/list/?offset&limit&created__gte&created__lte&search&category=` (repeatable) (app:19000-19012).
- **Category filter** chips (`CategoryEnum`): `ENVELOPES, DOCUMENTS, RULES, CONTACTS, COMPANY, COMPANY_SECURITY, COMPANY_MERGE, USERS, BILLINGS, PROFILE`. The UI groups them as Envelopes, Contacts, Security, Billings, Documents, etc.
- **Types** (59, `AuditLogEntryTypeEnum`, Appendix B). Each type has a rendering component and a label. Examples:

  | Type | Rendering |
  |---|---|
  | `ENVELOPE_SEND` | "Sent to {company} with ACID number {n} with documents: …" |
  | `BILLING_PURCHASE_CREDITS` | "Purchased: N credits (Credit card \| Bank transfer)" |
  | `COMPANY_SECURITY_SET_IDLE_SESSION_TIMEOUT` | "Set to N minutes" |
  | `COMPANY_SECURITY_ADD_IP_WHITELIST` | "Added approved IP address: from – to" |
  | `COMPANY_CHANGE_DETAILS*` | "Requested / In review / Accepted / Rejected: field from old to new" |

  Label map (chunk 9205:2880-3150):
  - Send envelope, Reject envelope pay to collect, Archive/Unarchive envelope, Accept pay to collect envelope;
  - Destroy document, Accomplish document, Document viewed;
  - Add/Edit/Disable/Activate/Delete rule;
  - Send/Reject/Accept contact invitation, Delete contact;
  - Change company details (4 variants), Company initiate verification, Company verified, Add/Delete additional VAT;
  - Add/Delete/Edit user, Reset user password, Change signature delegation, Activate/Deactivate user;
  - Create proforma invoice, Purchase credits, Units removed;
  - Edit my profile, Activate/Deactivate blockchain key;
  - Delete/Add approved IP address, Add/Delete approved domain, Connect/Disconnect external workspace, Enable/Disable strong password policy, Set/Disable idle session timeout, Log out all users;
  - Company department change.
- **Export:** "Export CSV" / "Export PDF" → `POST /api/v3/companies/self/audit-log-generate-report/ {fileName:"audit_log_report_<start>_<end>.<csv|pdf>", type, start_date, end_date}` returning an arraybuffer (app:20671-20695).
- **Gating:** `USERS_AUDIT_LOG` entitlement; a CTA otherwise (help: 14 days only).
- **Per-document audit** (separate): `…/document-tokens/{id}/audit-log/` and PDF `…/attachments/{id}/view-audit-log/` (entitlement `GENERATE_PDF_AUDIT_LOG`). Document action types (`AUDIT_LOG_ACTION_TYPES`): `upload, create_on_blockchain, transfer, accomplish, destroy, reject`.

### 3.12 Registration and onboarding facts relevant to admin

The wizard (`/create-an-account/`, chunk 6408) has three steps: company → user → e-mail code (6 digits, up to 3 retries, "Contact your IT department!", "Ask your email administrator to add domains @cargox.io and @cargox.digital…").
- Company fields and helper texts are listed in §3.3. ZIP may be "0000".
- Consents:
  - general T&C checkbox;
  - "I allow CargoX to contact me regarding other services" (`allows_being_contacted_by_cargox`, stored with `contact_consent_location ∈ USER_CONSENT_EVENT_LOCATION = login|registration|settings|envelope|activate_account`; checked at login via `GET /api/v3/users/contact-consent/`);
  - GDPR notice naming "CARGOX d.o.o., Ameriška ulica 2, 1000 Ljubljana" (chunk 6408:1004-1053; chunk 5772:960-990).
- Third-party onboarding: a partner registration token (`/api/v3/registrations/companies/tokens/{rt}/`) can pre-fill and **lock** fields (`third_party_system.enable_registration_form_field_locking`) and show the partner logo ("To connect your %{thirdPartySystemName} account, please register a new company on CargoX platform.").
- **DPA** (Data Processing Addendum, flag `enax1690_data_processing_addendum`, chunk 7312):
  - Popup fields Controller (company name), address, Data protection officer. Full EU SCC text; signed by CargoX CEO; sub-processor list at `https://cargox.io/list-of-subprocessors`.
  - `GET /get-dpa-acceptance/`, `POST /accept-dpa/`, `GET /download-dpa-acceptance/?temporaryLoginToken=`.
  - Server flag `ts474_save_dpa_to_jira` → **DPA acceptances are filed into Jira** (inferred back-office workflow).

Chunks read for §3: 6191 (side panel), 4578, 4053, 4109, 633, 2968, 4150, 8853, 7758, 5838, 2419, 4219, 1409, 2578, 6936, 9324, 8595, 8957, 9205, 6408, 7312, 5891, 9629.

---

## 4. Security features

### 4.1 Company security (`account/company/security`, settings iframe; admin-only route guard)

The page itself is rendered by settings.cargox.digital. The documents-app contributes the API client, the enforcement hooks and the audit rendering.

| Feature | API (module 38237) | Values / behaviour | Entitlement | Audit type |
|---|---|---|---|---|
| Read all settings | `GET /api/company-security/` | Response contains at least `approvedDomains.nonMatchingUsers[]` (used for the Users-list warning, chunk 8853:300-320) | – | – |
| Approved IP addresses | `POST /api/company-security/ip-addresses/`, `DELETE …/ip-addresses/{ipWhitelistId}/` | Single IPv4/IPv6 or a **range** (from–to). Audit renders "Added approved IP address: %{fromIp} – %{toIp}". Regular users outside the list cannot log in or activate ("Activation blocked", note 08). Help: admins are protected from lock-out | `IP_WHITELIST` | `COMPANY_SECURITY_ADD/DELETE_IP_WHITELIST` |
| Additional login security | `PATCH /api/company-security/additional-login-security/` | `AdditionalLoginSecurity = NONE \| APPROVED_DOMAINS \| THIRD_PARTY_LOGIN` | `APPROVED_DOMAINS`, `THIRD_PARTY_LOGIN` | – |
| Approved domains | `POST /api/company-security/approved-domains/`, `DELETE …/{approvedDomainId}/` | Domains or sub-domains. Invites to non-approved domains are blocked; existing users get a warning icon. Live flag `kbs_1244_approved_domains` | `APPROVED_DOMAINS` | `…_ADD/DELETE_APPROVED_DOMAIN` |
| Third-party (workspace) login | `GET /api/external-auth/connect-workspace-url/?provider=`, `POST /api/external-auth/disconnect-workspace/`, `GET /api/external-auth/workspace-exists/` | `ExternalLoginProvider = google \| microsoft` (one at a time). OAuth returns to `/external-login/?code&state&provider&authorization_type=connect_workspace` (chunk 3578) → "Successfully connected external workspace." | `THIRD_PARTY_LOGIN` | `…_CONNECT/DISCONNECT_WORKSPACE` |
| Advanced (strong) password policy | `PATCH /api/company-security/advanced-password-strength/` | Stored per user as `security_settings.advanced_password_policy_at`. The criteria UI (chunk 9165:68-84) requires: **at least 12 characters, a lowercase letter, an uppercase letter, a number and a special character**. Base policy for everyone: `MIN_PASSWORD_LENGTH=8`, `USER_MAX_PASSWORD_LENGTH=200`, zxcvbn score ≥ `ZXCVBN_PASSWORD_REQUIRED_SCORE=2`, an e-mail similarity check: the password is rejected if it contains any 5-character substring of the normalised e-mail (`MIN_MAIL_PASSWORD_COMPARATOR=5`), or if the edit distance between the e-mail local part and the password, divided by the longer length, is below `MAX_SIMILARITY_THRESHOLD=0.4` (chunk 4589:28-55), plus a bundled common-password list. Optional "force all users to change password at next login" sets `password_reset_needed` → route `/set-password/` ("Your administrator has enabled strong password policy…") | `ADVANCED_PASSWORD_STRENGTH_POLICY` | `…_ENABLE/DISABLE_ADVANCED_PASSWORD_STRENGTH_POLICY`; "Forced password reset" |
| Idle session timeout | `PATCH /api/company-security/idle-session-timeout/` | Help: 5–120 minutes or Disabled. Value delivered as `user.security_settings.idle_session_timeout` (seconds). **Client enforcement** (app:26657, 26705-26760): after login it throttles (500 ms) `mousemove/keydown/visibilitychange` listeners, which write the cookie `lastActivity` (domain `.cargox.digital`, SameSite=Lax, shared by all sibling apps and tabs) and reset a timer. On expiry, if `now − lastActivity > timeout`, it calls `auth/signOut({blacklistToken:true, isIdleSessionSignout:true})` → `POST /api/v3/jwt-token/blacklist/ {is_idle_session_logout:true}` | `IDLE_SESSION_TIMEOUT` | `…_SET/DISABLE_IDLE_SESSION_TIMEOUT` ("Set to %{timeout_in_minutes} minutes") |
| Force logout all users | `POST /api/company-security/force-logout/` | The server pushes WS `single_logout {is_idle_session_logout, is_all_users_logout}` to every session → `auth/signOut({blacklistToken, isAllUsersLogout})`. The login page shows the "logged out by admin" message (note 08) | `FORCE_LOGOUT` | `COMPANY_SECURITY_FORCE_LOGOUT_ALL_USERS` |

### 4.2 Authentication and session mechanics relevant to administration

(Details of the login flows are in note 08. Admin-relevant points:)

- **Tokens:** JWT pair from `/api/v3/jwt-token/create/` (Basic auth: email:password or address:signature). Refreshed by `/refresh/` every `TOKEN_REFRESH_INTERVAL = 295` s, revoked by `/blacklist/`. `/confirm/` re-checks the credentials with the same method (**inferred**: without creating a new session); it is used for session-expired re-login and key unlock (app:425-445, 702-705; chunk 5159).
- **Second factor:** e-mail code `/api/v3/tfa/request/email/{loginType}/`, SMS fallback `/api/v3/tfa/request/sms/{loginType}/`, registration e-mail `/api/v3/tfa/request/email/registration/`. The DPA text states "The use of two-factor authentication is mandatory for all users." (chunk 7312:676). The settings-app ops `/api/users/send-2fa-current-email/`, `…/send-2fa-current-phone/`, `…/verify-2fa-current-email/`, `…/resend-2fa-new-email/`, `…/validate-email/` are used to change e-mail or phone with a 2FA check.
- **Login error codes** (`ERROR_CODES`): `ERR_LOGIN_NOT_REGISTERED, ERR_LOGIN_BC_KEY_PENDING_APPROVAL, ERR_LOGIN_USER_DEACTIVATED, ERR_LOGIN_CANNOT_USE_COMPANY_KEY` (const).
- **Home-realm discovery:** on the e-mail step the login page calls `GET /api/external-auth/login-url/?email=`. If a `loginUrl` is returned (the company enforces `THIRD_PARTY_LOGIN`), the browser is redirected to Google/Microsoft instead of asking for a password (chunk 9499:1555-1610). Activation of invited users behaves the same: "After activation, you will be redirected to your company's authentication method." (chunk 8994:308, 941).
- **Cookies:**
  - `logged_in_at` (1 h, Secure, SameSite=Strict, domain `.cargox.digital`, app:19131);
  - `cargox_interface` (dark mode / compact / language shared with sibling apps, SameSite=None, app:26805);
  - `lastActivity` (idle timeout);
  - `registration_token` (partner onboarding);
  - `user_2fa_verification_<id>` (2FA state, `COOKIE_NAME_2FA`).
- **Temporary login token:** `GET …/users/self/get-temporary-login-token/` → short-lived `?temporaryLoginToken=` for opening PDFs/ZIPs in new tabs (invoices, audit logs, DPA, affiliate XLSX, OCR results). There is also `GET …/users/{u}/login-token/` (generated, unused here).
- **Session history:** `login_attempt` records (method, IP, device, status) per user (§3.6.3). The HQ sees child-company users' `login-activity` (§3.9).
- **User disablement:** WS `user` with `is_disabled_on_company` → immediate sign-out. Company `is_disabled` + `disabled_reason` (reactivation fee 500 𝕌, "due to late payment").

### 4.3 Personal "Privacy and security" (`account/personal/privacy-and-security`, chunk 7312 + 7910 + 5838)

Sections on this page:
1. "Allow other users to sign EBLs in your name" (signature delegation toggle).
2. "Change password" (`POST /api/v3/companies/self/users/self/password/`, current password required unless `password_reset_needed`; advanced criteria when the policy is on).
3. "Sign in history" (own login attempts).
4. "App permissions" (own roles, read-only).
5. "DPA – Data Processing Addendum" (sign, download PDF, edit).

Personal details and Preferences (language, layout, e-mail notification preferences) are settings-iframe routes (`account/personal/details`, `account/personal/preferences`) backed by `/api/users/get-details/`, `update-details/`, `update-logo/`, `get-preferences/`, `update-preferences/`, `update-notifications/` (module 18139).

Chunks read for §4: 8853, 9165, 7910, 5431, 7312, 5838, 9499, 8994, 3578, 9205; app:26640-26760, 19120-19140, 425-600.

---

## 5. Notifications and automation

### 5.1 Notification centre

- **Model** `notifications{id, title, content, url, clicked, notification_type:int, reference_id, created, data{}}`. `titleLocalized()` translates `title` and substitutes `{placeholder}` tokens from `data` (app:8660-8700).
- **APIs (v3, used here):**
  - `GET /api/v3/companies/self/users/self/notifications/list/?page_size=10&page=` (response includes `unread_count`);
  - `GET …/notifications/unread-count/`;
  - `POST …/notifications/by-id/{id}/seen/`;
  - `POST …/notifications/clear-all/`.
  
  Evidence: app:30-41, 21224-21320.
- **New service (generated, for sibling apps):** `GET /api/notifications/`, `GET /api/notifications/unread-count/`, `POST /api/notifications/{id}/seen/`, `POST /api/notifications/seen-all/`.
- **Live push:** WS `notification` upserts a notification (note 08).
- **UI:**
  - a bell dropdown with the last 10 notifications;
  - the full page `account/notifications` (chunk 8893): search, paging, "Clear all notifications";
  - an item shows a company logo (`data.related_company_logo_name`) for contact/envelope types and a country flag (AE, EG, Abu Dhabi) for filings.

**Type codes and click behaviour.** `NOTIFICATION_TYPES` is defined in const. Routing is in chunk 8893:984-1062. The server enum `NotificationType` covers 0–41; codes 0, 27–29, 34 and 35 exist only server-side.

| Code | Key | Group / icon | Click → |
|---|---|---|---|
| 1 | CONTACT | contact / company logo | contacts-list |
| 2 | CREDITS | credits / `icon-add-credits` | balance popup |
| 3 | ENVELOPE_RECEIVED | envelope | inbox |
| 4 | INVITATION | contact | contacts-received-invitations |
| 5 | INVITATION_REJECTED | contact | contacts-sent-invitations |
| 6 | BLOCKCHAIN_KEY | blockchain_key / `icon-key` | blockchain-keys |
| 7 | ENVELOPE_SENT | envelope | sent |
| 8 | ENVELOPE_DELIVERY_FAILED | envelope | inbox |
| 9 | USER_ADDED_BLOCKCHAIN_KEY | blockchain_key | users-list-id-tab (privacy-security) — admin must approve |
| 10 | COMPANY_VERIFICATION | company_verification (green if success) | get-verified |
| 11 | COMPANY_VAT_NUMBER_VERIFICATION | company_verification | tax-settings |
| 12 | DOCUMENT_DESTROYED | – | – |
| 13 | DELEGATION_REPRESENTATIVE_INVITATION | – | delegations |
| 14 | PAY_TO_COLLECT_ENVELOPE_CREATED | – | incoming |
| 15 / 16 | DOCUMENT_ISSUE_AND_TRANSFER_SUCCESS / FAILED | send / warning | Document Creator `/documents/{structured_document_id}/preview` |
| 17 / 18 | DOCUMENT_ISSUE_ON_PAPER_SUCCESS / FAILURE | – | – |
| 19 / 20 | DOCUMENT_AMEND_AND_TRANSFER_SUCCESS / FAILURE | success/failed group | – |
| 21 / 22 | DOCUMENT_ISSUE_SUCCESS / FAILURE | success/failed group | – |
| 23 / 24 / 25 | ADC_FILING_APPROVED / REJECTED / COMPLETED | adc_filings / `icon-document-paper` | `data.filing_url` (filings app) |
| 26 | SUBSCRIPTIONS | subscriptions / `icon-calendar` | my-subscription |
| 30 | COMPANY_NETWORK_INVITATION | `icon-company-network` | `company-network/landing/{reference_id}` |
| 31 / 32 | COMPANY_DUPLICATE_MERGE / _STOPPED | `icon-full-screen-exit` | company-merge |
| 33 | COMPANY_DUPLICATE_MERGE_MERGED | same | users-list-id-tab |
| 36 / 37 / 38 / 39 | ADC_FOREIGN_EXPORTER_ASSIGNED / _SUBMITTED_DOCUMENTS / ADC_REQUEST_FOR_ADDITIONAL_INFORMATION_RECEIVED / ADC_PENDING_MANUAL_PAYMENT_FOR_FILING | adc_filings | `filing_url` |
| 40 | OCR_REVIEW_READY | document_precheck | opens OCR results popup |
| 41 | MOROCCO_CUSTOMS_VERIFICATION_EXPIRING | warning | company-details |

### 5.2 Other in-app messaging

- **Top-bar notifications** (banners):
  - Source: bootstrap `top_bar_notifications` and `GET /api/v3/top-bar-notification/list/` (live: `[]`).
  - Types `info | danger | warning` (`TopBarNotificationTypeEnum`).
  - Dismiss: `POST …/users/self/close-top-bar-notification/`.
  - WS `top_bar_notification` create/delete (app:26525-26528, 27290-27320).
  - **(inferred)** Staff-authored.
- **Popup notifications:**
  - The bootstrap `popup_notifications[{key}]` becomes the map `KEY:key`. Per user `not_seen_popup_notifications[]`. Close: `POST …/close-popup-notification/`.
  - Example key `SUBSCRIPTION_BASIC_PLAN` (§2.5).
- **Changelog / "What's new":**
  - `GET /api/v3/changelog/list/`; bootstrap `latest_changelog_version`.
  - **(inferred)** The popup shows when `user.notified_changelog_version` is older than the latest version; closing it PATCHes the user record (chunk 6356:737-841). Also in Help → "Release notes".
- **App-version check:** on WS reconnect / chunk-load error the app re-reads `/api/env-vars/`. If `GIT_TAG` changed: "%{platform} platform has been updated … Reload" (app:3890-3905).
- **Intercom:**
  - live chat, user JWT from `GET …/users/self/user-intercom-jwt/`, EU region (`INTERCOM_REGION_EU = "eu"`), OCR "intercom-question";
  - server flag `dali_2925_intercom_company_and_user_sync` syncs companies and users to Intercom;
  - Help page "Contact support / Live chat" (chunk 6356:866-904).

### 5.3 Rules and Filters (workflow automation) — `account/company/rules-and-filters` (chunk 1000, role `rules_manager`)

- **Description:** "Create custom scenarios to control platform behavior for different events. Define which envelopes trigger notifications for specific users or send HTTP POST requests to a webhook."
- **Models:**
  - `rules{id, name, event, event_name, event_data{}, actions_description, actions[]}`;
  - `rule_actions{id, rule_id, type, type_name, data, headers[]}` (app:9350-9523);
  - enabled flag `enabled` (PATCH `{enabled}` to activate/disable).
- **Events** (`RULE_EVENTS`, const):

  | id | Name |
  |---|---|
  | `envelope_received` | Envelope received |
  | `envelope_delivered` | Envelope delivered |
  | `aci_filing_notification_received` | ACI filing notification received |
  | `contact_invitation_accepted` | Contact invitation accepted |
  | `document_destroyed` | Document destroyed |
  | `dcsa_issu_received` | DCSA Issuance request received |
  | `dcsa_surr_received` | DCSA Surrender request received |
  | `company_verification_changed` | Company verification changed |
  | `balance_falls_below` | Balance falls below; `event_data.balance_below_amount` must be ≥ 1 ("Set amount") |
  | `ebl_update` | EBL update |

- **Conditions:** a tree `RULE_TREE_CONDITION_TYPES = LEAF | SPLIT`. The UI builds "AND condition" and "OR condition" blocks (`RuleTree`, `RuleTreeLeaf`, chunk 1000:1891-2075).
- **Actions** (`RULE_ACTION_TYPES`):

  | Type | Label | Data | Limit |
  |---|---|---|---|
  | `send_email_to` | Send email to | list of e-mails | 10 (`ACTION_MAX_NUMBER_OF_EMAILS_ALLOWED`) — "Maximum number of mails allowed is 10!" |
  | `send_email_to_everyone` | Send email to all users in my company | – | – |
  | `post_webhook` | Send an HTTP POST request to a webhook | URL ("We advise that you use HTTPS protocol") + headers `[{name, value, isSecret}]` ("Treat as a secret") | 1 webhook per rule (`ACTION_MAX_WEBHOOKS_ALLOWED=1`) |

  The "Add new action" button disappears once the number of actions equals the number of action types (3). **(inferred)** Each type can be used at most once per rule (chunk 1000:1565-1580).
- **API:**
  - Save: `POST /api/v3/companies/self/rules/ {name, event, actions[], event_data}`, `PATCH …/rules/by-id/{id}/`, `DELETE …/rules/by-id/{id}/`, `GET …/rules/list/` (app:18330-18490).
  - Public parity: `/api/v3/integrations/rules/*` (`CreateRuleDtoRequest{name,event,for_company_id,create_actions,enabled}`, `RuleActionChild{name,value,isSecret}`).
  - Audit: `RULE_ADD/EDIT/DISABLE/ACTIVATE/DELETE`.
- **Validation:** "Add at least one action!", "Please add the URL.", "Fill the empty values in webhook header.", "At least one valid email address is required!", "Value is too low!"

### 5.4 E-mail preferences

These are rendered by the settings iframe (`account/personal/preferences`) through `POST /api/users/update-notifications/` and `get/update-preferences`. The keys are not visible in this bundle (see the settings-app note). Consent flags on the user: `subscribe_to_platform_news`, `allows_being_contacted_by_cargox`.

### 5.5 Statistics and reports — `account/company/statistics/*` (role `accounting_manager`)

| Page | Route / chunk | Content | API |
|---|---|---|---|
| Landing | `statistics` (2803) | three boxes: Overall ("Summary for units top ups and document transfers"), Envelopes ("…ACI filings, Standard envelopes…"), Documents | – |
| Overall summary | `statistics/overall` (5457) | per month (`MMMM YYYY`): Units top ups, Units spent, Envelope transfers, Document transfers; "Units available"; export CSV/PDF | `GET /api/v3/companies/self/aggregate-statistics/?start_date&end_date&company_ids[]&type` (`type` ∈ `MONTHLY_SUMMARY_AGGREGATION_TYPES = Unit, Envelope, Document`) |
| Overall details | `statistics/overall/:date` (8315) | unit ledger: date, user ("CargoX Admin" when no user, "Delegated user from company …"), department, unit type (Regular/Promotional, "expired"), transaction type label, note, change; filters Unit type (Regular=pooled, Promotional), Transaction type (Top up, Spent), Department; totals "Topped up" / spent | `GET …/company-statistics-units/?start_date&end_date&company_ids[]&page&page_size&include_spends&include_topup&include_promo_units&include_pooled_units&department_id&file_type`; totals `GET …/company-units-spent/` |
| Envelopes summary | `statistics/envelopes` (9717) | per month: Number of ACI filings, Number of Standard envelopes, Number of documents, Units spent; "Total units spent", "Delegated units spent" | aggregate-statistics |
| Envelopes details | `statistics/envelopes/:date` (3839) | Envelope/Document type, Sent on behalf of, ACI number, Document file name, Delegated units spent, Your units spent, user; filters Show envelope type (Standard / ACI), Department; "Delegated total / Your total" | `GET …/company-statistics-envelopes/?…&specialization_types[]&department_id&file_type`; `GET …/transfers-units-spent/` |
| Documents summary / details | `statistics/documents(/:date)` (901, 978) | Number of documents, Units spent | `GET …/company-statistics-documents/` |

- Common filters: date range (default the last 6 months) and company multi-select for company networks (`statistics_filters.companies`). Arrays are serialised with `qs arrayFormat=repeat, skipNulls` (app:14620-14780).
- Exports reuse the list endpoints with `file_type ∈ EXPORT_STATISTIC_FILE_TYPES = csv | pdf`.
- **Filing statistics** (authority/operator reporting, new service): `GET /api/filings/statistics/?service=` and `GET /api/filings/statistics/export/?service&interval`, with `service ∈ adc_import, adc_export, mpci` and `interval ∈ previous_day, previous_week, previous_month` (app:33887-33960; enums app:37087-37119). **(inferred)** Used by the filings app / customs dashboards.
- Side-nav counters: `GET /api/v3/companies/self/counts/` → `{envelopes{…}, pending_contact_invitation_count}` (app:20715-20735).

Chunks read for §5: 8893, 6356, 1000, 2803, 5457, 8315, 9717, 3839, 901, 978, 7058; app:18330-18500, 21141-21335, 26340-26545.

---

## 6. Back-office ("adminx") and staff capabilities visible in the client

### 6.1 adminx API (module 92095, `app:29952-30760`)

Nothing in this app calls these operations. There are no admin routes and no UI strings. They exist only because the shared generated client is bundled whole. The staff UI is a separate, non-public app **(inferred)**.

| operationId | Method + path | Inferred staff capability |
|---|---|---|
| `getSubscriptionPlanNames` | GET `/api/adminx/subscription-plans/{planType}/` | list plan names per plan type (`CORE`, `MPCI_PREPAID_FILINGS`) for admin pickers |
| `getCompanySubscription` | GET `/api/adminx/company/{companyId}/subscription/` | view any company's subscription |
| `getCompanySubscriptionEvents` | GET `/api/adminx/company/{companyId}/subscription/events/` | subscription timeline (`SubscriptionEventType`, 29 events) |
| `chargeCreditsUpgrade` | POST `/api/adminx/company/{companyId}/subscription/credits-upgrade/` | upgrade a company's plan and **charge the fee from its unit balance** (payment method `CREDITS`) |
| `chargeCreditsLicenses` | POST `/api/adminx/company/{companyId}/subscription/credits-licenses/` | sell additional user licenses against units |
| `updateCompanySubscriptionLicenses` | PATCH `/api/adminx/company/{companyId}/subscription/licenses/` | set the license count manually (event `USER_LICENSES_UPDATED_BY_ADMIN`) — e.g. for PROFORMA payers ("contact support to purchase additional licenses") |
| `setCompanySubscription` | PATCH `/api/adminx/company/{companyId}/subscription/qa/` | QA/test: force a plan/state |
| `renewCompanySubscription` | POST `…/subscription/qa/renew/` | QA: trigger renewal |
| `sendCompanySubscriptionRenewalReminder` | POST `…/subscription/qa/send-renewal-reminder/` | QA: send reminder e-mail |
| `retryCompanySubscriptionRenewal` | POST `…/subscription/qa/retry-renewal/` | QA: retry a failed renewal payment |
| `getCompanyPostpayData` | GET `/api/adminx/company/{companyId}/postpay/` | view the company's postpay configs |
| `addCompanyPostpayConfig` | POST `/api/adminx/company/{companyId}/postpay/add/` | enable post-paid billing for a service (`ServiceTypes = adc_import, adc_export, mpci`) |
| `updateCompanyPostpayConfig` | POST `/api/adminx/company/{companyId}/postpay/{postpayConfigId}/update/` | change it (status `BillingStatus = ACTIVE/SUSPENDED/DISABLED`) |
| `qaSuspendCompanyPostpay` | POST `…/postpay/{serviceType}/qa/suspend/` | QA: suspend postpay for a service |
| `qaAggregateCompanyPostpay` | POST `…/postpay/{serviceType}/qa/aggregate/` | QA: run the usage aggregation that produces a `postpay` invoice |
| `waitForPostpayInvoicePayment` | POST `/api/adminx/invoices/{invoiceId}/wait-for-payment/` | mark a postpay invoice as awaiting payment (grace) |
| `carryForwardPostpayInvoicePayment` | POST `/api/adminx/invoices/{invoiceId}/carry-forward/` | carry the unpaid amount into the next period |
| `setOcrReviewStatus` | POST `/api/adminx/precheck/set-ocr-review-status/` | override a TradeSun OCR pre-check review status (`PENDING, REVIEW_READY, COMPLETED, REJECTED, FAILED, EXPIRED`) |
| `checkOcrReviewTransactionStatus` | POST `/api/adminx/precheck/check-transaction-status/{transactionId}/` | re-poll the TradeSun transaction (`TradeSunTransactionStatus = Processing, New, Ready for Checker, Warning, Rejected, Complete`) |

The `qa/*` endpoints suggest the backend exposes test hooks that are presumably disabled in production **(inferred)**.

### 6.2 Other staff-side capabilities implied by client behaviour

| Capability | Evidence in client |
|---|---|
| **Review of company-detail change requests** (approve/reject, ask for more info with a deadline, extend the review period) | §3.3; audit types `COMPANY_CHANGE_DETAILS_PUT_IN_REVIEW`, `…_REVIEW_PERIOD_EXTENDED`, `…_ACCEPTED/REJECTED` |
| **Manual KYB review** (`pending_review`), duplicate checks, failure reasons, accepting e-mailed registry documents | chunk 633:86, 259; `verification_dnb.reason` |
| **VIES manual review** | chunk 2968:439-441 |
| **Duplicate/merge management** (group duplicates, choose main, seal/unseal, merge; reject reasons) | §3.10; audit `COMPANY_MERGE_*`; `AdminMergeRejectReason` |
| **Manual unit transactions** (top-ups / charges without a user → shown as "CargoX Admin") | chunk 8315:498-505 |
| **Professional-services charges** (spend reasons `professional_services_*`), account reactivation, blockchain key activation | const `SPEND_REASONS`; price list |
| **Company disablement** (`is_disabled`, `disabled_reason`, e.g. late payment) and reactivation (500 𝕌) | company model; price list |
| **Concierge system user** inside each company (account recovery, key help; 1 free incident/year) | chunk 7758:2837-2877; chunk 4219 |
| **Invoices instead of pro-formas** (`wants_invoices_instead_of_proforma`), handling of `manual_intervention` payments, bank-transfer matching to pro-forma numbers | company model; `PAYMENT_TYPES` |
| **Content management**: top-bar banners, popup notifications, changelog entries, promotional periods (free eBL, free pre-check), referral promotion amounts, credit packages, payment types (bank accounts, fees, "new bank account" transition), T&C versions (live `/api/v3/terms-and-conditions/list/` returns the current "…special terms and conditions 2.0", created 2025-07-30), verification prices | bootstrap collections (app:26902-26935); live |
| **Feature-flag management** with `is_enabled`, `rollout_percent`, `enabled_user_ids`, `enabled_company_ids` | live `/api/v3/feature-flags/` (§7.6) |
| **Support tooling integrations**: Intercom company/user sync (`dali_2925_…`), "customer support tool webhook" (`enax1398_enable_customer_support_tool_webhook`), DPA → Jira (`ts474_save_dpa_to_jira`) | live flags |
| **Customs-authority accounts** (`is_authority`) that receive ACI envelopes; ADC foreign-exporter workflows; manual ADC payments (`ADC_PENDING_MANUAL_PAYMENT_FOR_FILING`) | bootstrap `is_authority`; notification codes |
| **Internal service API**: `GET /api/internal-api/exporter-lookup`, `GET /api/internal-api/user-profile/{userId}` | module 49221 — **(inferred)** used by partner systems (EST/NAFEZA) or the filings service |

---

## 7. Apps and integrations, help, finance and insurance, whitelabel, i18n, flags

### 7.1 Third-party apps and access

There are three distinct mechanisms.

**1. "Connected applications" — per-company grants to an external system (ERP / carrier / partner)**
- Onboarding:
  1. The partner creates a registration token (public `POST /api/v3/integrations/registrations/app-tokens/`: `RegistrationTokenDto{country,name,address,…,redirect_url,registration_allowed_for ∈ default|new|existing, meta_data, third_party_customer_id, third_party_system_name}`).
  2. The user opens `/grant-access/?…` (chunk 1516): "%{company_name} wishes to access your %{platformName} account. Grant the following permissions:"
  3. Six checkboxes, all pre-checked: **`can_view_company_details, can_edit_company_details, can_list_users, can_add_users, can_edit_users, can_authenticate_as_users`**.
  4. `PUT /api/v3/registrations/companies/tokens/{id}/` → redirect to `redirect_url` with company, token and user ids appended (chunk 1516:630-700). If the company doesn't exist yet, the registration wizard runs with partner branding and locked fields.
- Management: Users → "Connected applications" tab (chunk 3103) lists `PerCompanyPermissions{id, name, third_party_system_id, created}` from `GET /api/v3/connected-applications/`. The details popup shows the six grants. "Revoke access" → `DELETE /api/v3/connected-applications/{id}/` ("External system %{system} will no longer be allowed to access your company's account."). The public API reads the same grants at `/integrations/companies/{id}/third_party_permissions/`. Entitlement `CONNECT_3RD_PARTY_APPS`.

**2. "Login with CargoX" — per-user OAuth2 authorisation-code consent**
- Flow:
  1. A client app redirects to `/login?client_id=&redirect_uri=&scope=&state=`.
  2. The app resolves the name via `GET /api/v3/login-with-cargox/by-client-id/{id}/` (app:4725-4750).
  3. After login, `/authorize-application/` (chunks 8860 + 6136) shows "%{app} wishes to access your … account". Checkboxes: `can_view_personal_details` ("viewing personal details"), `can_view_company_details` ("viewing company details"), plus `openid` if requested.
  4. `POST /api/v3/login-with-cargox/authorize/ {client_id, redirect_uri, scope, state}` → `{redirect_uri}` (with code). "At least one permission must be granted."
  5. Already-granted scopes are skipped using `PerUserPermissions{id, name, client_id, created}` from `GET /api/v3/companies/self/authorization-code-apps/list/`.
- Server side: django-oauth-toolkit `/oauth/token|introspect|revoke_token` with `AuthorizationGrantTypeEnum = authorization-code, device_code, implicit, password, client-credentials, openid-hybrid` and `ClientTypeEnum = confidential | public` (app:58819, 58918).
- The SPA itself uses the OAuth "password" grant client from `/api/env-vars/` (note 08).
- UiPath / "bizdocconvert" client id: `env_vars.uipath_client_id` → Base layout checks `login-with-cargox/by-client-id/{uipath_client_id}` (chunk 6191:12818). **(inferred)** RPA partner integration.
- Live flag `ts2761_oauth_enabled`.

**3. `/api/v3/apps/` (POST create, GET `{appId}`)** — generated only, no UI. **(inferred)** Self-service OAuth app registration for developers (developer.cargox.digital).

### 7.2 Help area (`/help`, chunk 6356)

- Links: "Help Center" (`https://cargox.help/`), "Contact support" (`https://cargox.help/hc/en-us/requests/new`), "Live chat" (Intercom), "Release notes" (changelog).
- Featured articles: eBL, Shipper onboarding, eBL actions, Get to know the eBL interface, Quick start guide for exporters, delegations, adding users, connecting with companies, finding your blockchain key.
- Filing sections: Abu Dhabi Customs and UAE MPCI.
- "Restricted articles" are shown for HMM (carrier) customers.
- A help-video floater exists (YouTube API).
- `support@cargox.io` is the support e-mail constant; FIATA support is `digital@fiata.org`.

### 7.3 Finance and insurance (`account/general/finance-and-insurance`, chunk 68)

A marketplace of fintech partners by category:
- `fintech_categories{id, name, description, app_visibility ∈ VISIBLE|HIDDEN|COMING_SOON}` from `GET /api/v3/finance/categories/list/`, shown as tabs ("Coming soon" badge);
- `fintech_institutions{id, category_id, name, description, features, logo, website_url, email}` from `GET /api/v3/finance/institutions/list/`.

Each card has "Visit website" and "Get in touch" (mailto) buttons. Empty state: "There are currently no institutions to display." The side-nav entry starts hidden (`showFinanceTab: false`) and is shown only if at least one fintech category record is loaded in the ORM store (`showFinanceTab = !!<model>.query().first()`, chunk 6191:24052, 24158). **(inferred)** Trade-finance / cargo-insurance lead-generation directory, currently dormant.

### 7.4 Whitelabel / tenant strategy

- **Build-time selection:** `window.env.VUE_APP_WHITELABEL_STRATEGY` (empty in production) → `WHITELABEL_STRATEGY`. `getWhitelabelInfo()` maps (app:66285-66322):
  - `cargox` (default): `{companyName:"CargoX", logoFilename:"CargoX-logo.svg", darkLogoFilename:"CargoX-logo-dark-backgrounds.svg"}`
  - `est`: Egypt Smart Trade, `{companyName:"EST", logo "EST-logo.svg", "EST-logo-dark-mode.svg"}`
  - `demo`: `{companyName:"Demo", CargoX logos}`
- **Runtime effects:**
  - request header `Cargox-Whitelabel-Strategy: CARGOX|EST|DEMO` (app:1523);
  - `getWhitelabelCompanyName()` is interpolated as `%{platformName}` into hundreds of strings (price list, DPA, verification, etc.);
  - `GET /api/v3/whitelabel-config/` → `{"whitelabel":"CARGOX","config":{}}` (live), i.e. an optional server-side tenant config blob.
- **EST specifics:** "eBL" instead of "Standard" envelope naming; NAFEZA login button (`EST_PARTNER_LOGIN_ENABLED`); NAFEZA logo on login (chunk 9499:1439-1468; chunk 6191:6936-6964).
- **Demo specifics** (a "customs authority" demo tenant):
  - ACI is allowed from any country (`is_acid_enabled_for_country` returns true);
  - the ACI envelope is titled "New ACI envelope for CUSTOMS AUTHORITY";
  - "…/Nafeza" suffixes are dropped;
  - envelopes cannot be sent without all required documents;
  - the "record on blockchain" override is hidden;
  - T&C are accepted without a popup;
  - ADC-style required documents apply;
  - 18 hard-coded user UUIDs (`HARDCODED_DEMO_SOMALIA_USER_ACCOUNT_IDS`) swap the Importer/Exporter labels, i.e. a **Somalia customs pilot** was run on the demo tenant.

  Evidence: const; chunk 6191:3845-4101, 6850, 10272-10303, 11653, 12150-12185, 17598; app:27491.
- **Per-account tenancy:** bootstrap `is_authority` (the company is a customs authority), `acid_disabled_countries`, `verified_by_carriers`, `SpecialThirdPartySystems = hmm, test_hmm, YM` (`SpecialThirdPartySystemNameEnum` adds `EVERGREEN`), `CARRIER = HMM, TEST_HMM, YM, EVERGREEN` (carrier-specific eBL flows, e.g. `HMM_AMEND_URL`).
- **Environments** (`DEPLOY_ENVIRONMENTS`): `local, staging, review, staging-testnet, staging-pint, sandbox, production`.

### 7.5 Internationalisation

- **Library:** vue-gettext with a JSON catalogue at app:80146. `$gettext`, `$pgettext` (contexts such as "Account Sidebar", "Table header", "Audit log action name", "Action | …"), `$gettextInterpolate` with `%{var}`, and plural forms.
- **Selectable languages** (`availableLanguages`, app:65918-65930): `en_GB` English (default), `ar_EG` العربية, `zh_Hans` 中文, `es_ES` Español, `pt_PT` ("Portugais"), `fr_FR` Français, `sl_SI` Slovenščina, `nl_NL` Nederlands, `ko_KR` 한국어.
- **Catalogue-only locales:** `hr_HR`, `hu_HU`, `sr_RS` are present in the catalogue and in `LANGUAGE_CODES` / `LocaleEnum`, but are not selectable.
- **Coverage** (entries per locale out of 2,422 msgids): ar_EG 2,421 · zh_Hans 2,421 · es/fr/ko/nl/pt 2,271 · en_GB 1,901 · sl_SI 1,871 · hu_HU 876 · hr_HR 844 · sr_RS 330.
- **RTL:** `ar_EG` switches the root to `rtl-layout` (app:67475-67479).
- **Language propagation:** `user.locale` → `Accept-Language` header (`en-gb`, `ar-eg`, …, app:1523). The server localises e-mails and notification titles (`titleLocalized`). Interface settings are shared with sibling apps through the `cargox_interface` cookie.

### 7.6 Feature flags

- **Two layers.**
  - **(a) Client flags** `env_vars.FLAGS` from `/api/env-vars/`. 17 are referenced in this bundle:

    | Flag (live value) | Uses |
    |---|---|
    | `kbs_1201_enabled` (on) | company network, `company_network_manager` role, network user dropdown |
    | `dali2757_addons` (off) | add-ons, settings-iframe billing, price-list link |
    | `enax689_envelopes_app_switcher` (on) | app switcher, `documents_app_document_manager` role |
    | `enax1466_enable_documents_list` (off) | documents list |
    | `dali_2809_improved_verifications` (on) | country-specific registration-number hints |
    | `chic_1726_ebl_aci_envelope_pair` (off) | eBL + ACI pairing |
    | `external_api_nafeza_acid_validation_enabled`, `aci_envelope_transfers_enabled` (on) | ACI |
    | `ts2380_is_vat_required_for_all_countries` (off) | VAT validation for all countries |
    | `dali_2946_aci_refile` (on) | ACI refile |
    | `enax1462_external_contacts` (off) | external contacts |
    | `enax663_bank_reverification` (off) | yearly bank re-verification |
    | `enax1690_data_processing_addendum` (on) | DPA |
    | `dali2371_tradesun_precheck_documents` (on) | OCR pre-check |
    | `chic_2096_customs_verification` (off) | Morocco customs verification |
    | `chic_2060_sid` (off) | – |
    | `automatic_transfer_of_trgo` (off) | TradeGo auto transfer |

    Per-flag line references were collected by grep; see the flag list in chunk 4053:3949-4334, 6191, 7758 and app:9674, 13321, 20797, 3331-3822.
  - **(b) Server flag registry** `GET /api/v3/feature-flags/` (live, unauthenticated; 58 flags). Each flag has `{name, is_enabled, rollout_percent, enabled_user_ids[], enabled_company_ids[]}`, i.e. percentage rollout plus per-user and per-company allow-lists.
- **Business-relevant server flags** (value / allow-list sizes; ids not recorded):
  - `enax689_envelopes_app_switcher` (on, 100 %, 20 companies);
  - `chic1446_mpci_ai_bl_parsing` (on, 27 companies: AI bill-of-lading parsing for MPCI);
  - `dali_2822_llm_assisted_scoring_entity_resolution` (on);
  - `kbs_1244_approved_domains` (on);
  - `ts2761_oauth_enabled` (on);
  - `kbs1422_inactive_companies_enabled` (on) / `kbs1422_verification_removal_enabled` (off);
  - `dali_2925_intercom_company_and_user_sync` (on);
  - `enax1398_enable_customer_support_tool_webhook` (on);
  - `ts474_save_dpa_to_jira` (on);
  - `dali2757_addons` (off);
  - `enax663_bank_reverification` (off);
  - `show_ebl_price_with_discounts_table` (on);
  - `enable_dcsa` (on, 1 company);
  - `enable_ctr` (on);
  - `ctr_rejection_testing` (off);
  - `av_scanning`, `av_scanning_block_encrypted_zips` (on);
  - `chic1564_show_test_submission_toggle` (2 companies).
- **Naming prefixes** suggest Jira project keys / teams: `dali`, `enax`, `kbs`, `chic`, `ts`, `fido` **(inferred)**.

### 7.7 Settings-iframe integration protocol (how the Vue app embeds the Next.js settings app)

- Routes with `meta.useSettingsIframeApp` render `#settings-app-iframe` pointing at `SETTINGS_APP_URL + route.path` (chunk 9629:63-90).
- The iframe routes are: company security, network, merge, personal details, preferences, subscriptions, add-ons, company-network landing, and billing (when `dali2757_addons` is on).
- Messages from the host (`postMessage`, target `*`):
  - `{source:"cxo-envelopes-app", action:"iframe-visibility-toggled", data:{visible}}`;
  - `{source:"envelopes-app", action:"route-change", payload:{path}}`. The host waits up to 10 s for the iframe to confirm.
- Messages from the iframe (`source:"cxo-settings-app"`):
  - `route-change {path, isExternalTrigger, forceIframeReload}`;
  - `reload-to-home-page`;
  - `personal-details-saved` (→ re-fetch the user, honour `?returnUrl=`);
  - `blur-host {isBlurred}`;
  - `open-toast {…}`;
  - `reload-window`;
  - `click` (closes host dropdowns).

  Evidence: chunk 9629:92-134.

---

## 8. Rebuild notes for a Kuwait platform (inferred recommendations)

1. **Keep the dual-ledger model.**
   - Pay-per-use units in integer millicents, with regular / promotional / reserved buckets, an append-only ledger (`credits_history` with balance-before/after and department) and reservations tied to pending on-chain transactions.
   - Add a subscription layer keyed by entitlements, not by plan names. The client should only ever ask `hasAccessTo(KEY)`.
   - Prices must be server-driven (document types, envelopes, volume tiers, promotions); CargoX still hard-codes some of them in the SPA (`PRICING`).
2. **Payments:**
   - bank transfer against a pro-forma with a payment reference; the payer's bank details double as KYB;
   - card through a hosted-checkout redirect (Adyen sessions) with server-side result polling;
   - a freight-payment aggregator;
   - VAT logic parameterised by seller country; for Kuwait, VAT is not yet in force, so keep the tax engine configurable **(inferred)**.
3. **KYB:** reproduce the two-signal model (bank-payer match + registry/credit-bureau lookup, e.g. Kuwait MOCI commercial registration) with a manual review queue, duplicate detection at signup and a merge workflow. Put all company-detail changes behind a staff review.
4. **Admin console:**
   - change-request review, KYB queue, duplicate merge, manual unit adjustments (with "performed by staff" attribution), subscription and license overrides, postpay configs per service, OCR/AI job overrides;
   - banner, popup and changelog CMS; feature flags with percentage and company allow-lists.
5. **Tenancy:** the `cargox | est | demo` whitelabel strategy + `is_authority` accounts + a `Cargox-Whitelabel-Strategy` header is the pattern for a national single window (e.g. a "KW" tenant with Arabic RTL as default and the customs authority as an `is_authority` company).
6. **Security baseline to match:** 2FA for all, per-company IP ranges, approved domains, Google/Microsoft workspace SSO with home-realm discovery, strong-password policy with forced reset, idle timeout shared across sub-apps via a parent-domain cookie, and force-logout via WebSocket. Every change should be written to a categorised company audit log with CSV/PDF export.

---

## Appendix A — selected constants (`const` = module 91060, app:1571-2714)

| Constant | Value |
|---|---|
| `UNITS_DENOMINATOR` | 100000 |
| `MIN_UNITS_BANK_TRANSFER` / `MIN_UNITS_CREDIT_CARD` / `MAX_UNITS` / `MIN_PROFORMA_INVOICE_UNITS` | 15 / 25 / 150000 / 15 |
| `VERIFICATION_PRICE_UNITS` / `BANK_PAYMENT_FEE_BUFFER` | 15 / 60 |
| `PUT_DOCUMENT_ON_BLOCKCHAIN_PRICE` | 300000 (3 𝕌) |
| `CURRENCY`, `DEFAULT_CURRENCY`, `CURRENCY_SYMBOL` | EUR, USD; USD; € / $ |
| `DEFAULT_PRICING_STRATEGY` | `default_cargox` |
| `PromotionalProducts` | `EBL_TRANSFER_PRICE`, `TRADESUN_FREE_PRECHECK` |
| `BILLING_EMAIL_MAX_NUMBER_OF_EMAILS_ALLOWED`, `CONTACT_MAX_…`, `ACTION_MAX_NUMBER_OF_EMAILS_ALLOWED`, `ACTION_MAX_WEBHOOKS_ALLOWED` | 10, 10, 10, 1 |
| `MIN_PASSWORD_LENGTH`, `USER_MAX_PASSWORD_LENGTH`, `ZXCVBN_PASSWORD_REQUIRED_SCORE`, `MIN_MAIL_PASSWORD_COMPARATOR`, `MAX_SIMILARITY_THRESHOLD` | 8, 200, 2, 5, 0.4 |
| `MIN_COMPANY_REGISTRATION_NUMBER_DIGITS`, `MAX_COMPANY_REGISTRATION_NUMBER_LENGTH` | 2, 50 |
| `ACID_NUMBER_VALID_LENGTH` | 19 |
| `MAX_FILE_SIZE` | 5242880 (5 MiB) |
| `TOKEN_REFRESH_INTERVAL` | 295 (s) |
| Cookies | `user_2fa_verification_`, `cargox_interface`, `registration_token`, `logged_in_at`, `lastActivity` |
| `PUBLIC_URLS` | login, external-login, loginWithNafeza, forgotten-password, create-an-account, activate-account, set-password, terms-and-conditions, company-network-landing |
| `AFFILIATE_URLS` | affiliate-dashboard, affiliate-summary-report, affiliate-all-companies-report, affiliate-company-report |
| `RESTRICTED_URLS` | tax-settings, statistics, delegations, preferences, contacts-list, rules-and-filters, users-list, add-ons, company-security |
| `BANK_VERIFICATION_LEVELS` / `BANK_VERIFICATION_ACTIONS` | verified, warning, error / buy, reverify |
| `FINTECH_APP_VISIBILITY` | VISIBLE, HIDDEN, COMING_SOON |
| `THIRD_PARTY_REGISTRATION_TYPES` | default, new, existing |
| `LIMIT_PROMPT_TYPES` | USERS |
| `CLASSIFICATION_STATUS` | IN_PROGRESS, COMPLETED, OVERRIDDEN, FAILED (AI document classification) |
| `ESCROW_STATUS` / `ACTIVE_ESCROW_STATUSES` | PENDING, IN_ESCROW, RESOLVED, CANCELLED / PENDING, IN_ESCROW |
| `OCR_REVIEW_STATUS`, `TRADESUN_STEPS`, `TRADESUN_FEEDBACK_SENTIMENT` | PENDING…EXPIRED; REVIEW, OCR, OCR_CONFIRMATION, RESULTS; positive, neutral, negative |
| `INVALID_DOCUMENT_CATEGORIES` | size, type, virus, encrypted, extension |
| `COMPANY_DETAILS_MESSAGE` | "You have requested changes to key fields … may result in the removal of your company's verified badge…" |
| Support URLs | `support@cargox.io`, `https://cargox.help/hc/en-us/requests/new`, privacy `https://cargox.io/privacy-policy/`, T&C `https://cargox.io/terms-and-conditions/` |

## Appendix B — generated TypeScript enums (135, `gen_09_enums.py`)

Line numbers are `app:` lines. The first block (34815-39480) belongs to the new services and the second block (57092-61864) to DRF v3.

| app line | Enum | # | Values |
|---|---|---|---|
| 34815 | `ADCActorType` | 3 | IMPORTER, EXPORTER, FOREIGN_EXPORTER |
| 34825 | `ADCDeclarationType` | 7 | IMPORT, TEMPORARY_IMPORT, TRANSIT_IN, TRANSIT_OUT, EXPORT, RE_EXPORT, RE_EXPORT_MAQASA |
| 34857 | `ADCDocumentType` | 6 | INVOICE, BILL_OF_LADING_COPY, PACKING_LIST, CERTIFICATE_OF_ORIGIN, CUSTOMS_DECLARATION_DETAILS, OTHER |
| 34870 | `ADCEventCategory` | 6 | REQUEST_FILING, ASSIGN_ACTORS, UPLOAD_ACI_DOCUMENTS, UPLOAD_DOCUMENTS_AND_SUBMIT, PAYMENT, DOCUMENTS_RECEIVED |
| 34913 | `ADCEventType` | 12 | ISSUE_FILING_NUMBER, ASSIGN_FOREIGN_EXPORTER, SUBMIT_ACI, SUBMIT, SUBMISSION_SUCCESS, REJECT, FAIL, APPROVE, START_PAYMENT, FAIL_PAYMENT, PAY, COMPLETE |
| 35010 | `ADCFilingGeneralCategory` | 2 | IMPORT, EXPORT |
| 35085 | `ADCFilingState` | 14 | DRAFT, FILING_NUMBER_ISSUED, PENDING_FOREIGN_EXPORTER_SLCT, WAITING_FOR_FOREIGN_EXPORTER, WAITING_FOR_IMPORTER_ACTION, PENDING_SUBMISSION_RESPONSE, FAILED, REJECTED, SUBMISSION_ACCEPTED, PENDING_APPROVALS, PAYMENT_PENDING, PAYMENT_STARTED, PAYMENT_FAILED, COMPLETED |
| 35112 | `ADCFilingsQueryParametersDeclarationTypesItem` | 7 | IMPORT, TEMPORARY_IMPORT, TRANSIT_IN, TRANSIT_OUT, EXPORT, RE_EXPORT, RE_EXPORT_MAQASA |
| 35126 | `ADCFilingsQueryParametersExcludeStatesItem` | 14 | DRAFT, FILING_NUMBER_ISSUED, PENDING_FOREIGN_EXPORTER_SLCT, WAITING_FOR_FOREIGN_EXPORTER, WAITING_FOR_IMPORTER_ACTION, PENDING_SUBMISSION_RESPONSE, FAILED, REJECTED, SUBMISSION_ACCEPTED, PENDING_APPROVALS, PAYMENT_PENDING, PAYMENT_STARTED, PAYMENT_FAILED, COMPLETED |
| 35147 | `ADCFilingsQueryParametersInStatesItem` | 14 | DRAFT, FILING_NUMBER_ISSUED, PENDING_FOREIGN_EXPORTER_SLCT, WAITING_FOR_FOREIGN_EXPORTER, WAITING_FOR_IMPORTER_ACTION, PENDING_SUBMISSION_RESPONSE, FAILED, REJECTED, SUBMISSION_ACCEPTED, PENDING_APPROVALS, PAYMENT_PENDING, PAYMENT_STARTED, PAYMENT_FAILED, COMPLETED |
| 35180 | `AbstractInvoiceTypes` | 11 | credits, upgrade_subscription, recurring_subscription, overdue_subscription, overdue_user_licenses, store_card_on_file, subscription_user_licenses, integration_billing, settle_overdue_subscription, settle_excess_volume_subscription, postpay |
| 35234 | `Action` | 25 | CREATE_FILING, EDIT, DELETE_FILING, SEND_SUB, SEND_RIR, SEND_RIJ, SEND_CHG, SEND_CXL, SEND_SPL, SEND_SWB, REJECT_SUB, REJECT_UPDATE, ACKNOWLEDGE_SUB, ACKNOWLEDGE_RIR, ACKNOWLEDGE_RIJ, ACKNOWLEDGE_SPL, ACKNOWLEDGE_SWB, ACKNOWLEDGE_CXL, ACKNOWLEDGE_CHG, ASSESS_ACT, ASSESS_ACW, ASSESS_RFI, ASSESS_DNL, ASSESS_PSF, ASSESS_EXP |
| 35278 | `AdditionalLoginSecurity` | 3 | NONE, APPROVED_DOMAINS, THIRD_PARTY_LOGIN |
| 35294 | `AdminMergeRejectReason` | 5 | wrong_main_account, not_duplicate, need_more_info, inactive_email_duplicate, other |
| 35378 | `AttachmentStatus` | 4 | CREATED, PENDING_SUBMISSION, SUBMITTED, FAILED |
| 35395 | `AvailableFilingAuthorityCodeDto` | 2 | MPCI, ADC |
| 35428 | `AvailableFilingCountryCodeDto` | 2 | AE, EG |
| 35437 | `AvailableFilingCountryDto` | 1 | United_Arab_Emirates=United Arab Emirates |
| 35463 | `BasePaymentIntentDataType` | 1 | base_payment_intent |
| 35471 | `BillingAuditLogType` | 4 | ACTIVATED, DEACTIVATED, SUSPENDED, RESTORED |
| 35482 | `BillingStatus` | 3 | ACTIVE, SUSPENDED, DISABLED |
| 35504 | `BlockchainKeySchemaType` | 14 | unknown, oauth, password, external, trezor, ledger, bcvault, metamask, keystore, keystore_code, mnemonic, privatekey, verification_code, cargox |
| 35603 | `CompanyDuplicateGroupStatus` | 4 | open, sealed, merge_in_progress, merged |
| 35782 | `CompanyMergeDuplicateStatus` | 2 | accepted, rejected |
| 36187 | `ContactSharingSettings` | 2 | share_all, no_sharing |
| 36316 | `Currency` | 32 | EUR, USD, JPY, BGN, CZK, DKK, GBP, HUF, PLN, RON, SEK, CHF, ISK, NOK, TRY, AUD, BRL, CAD, CNY, HKD, IDR, ILS, INR, KRW, MXN, MYR, NZD, PHP, SGD, THB, ZAR, AED |
| 36355 | `CusresFunction` | 3 | NUMBER_11=11, NUMBER_15=15, NUMBER_55=55 |
| 36395 | `DebtPaymentIntentDataType` | 1 | debt |
| 36403 | `DeclarationType` | 4 | IMPORT, TRANSIT, TRANS_SHIPMENT, FREIGHT_REMAINING_ON_BOARD |
| 36438 | `DocumentTokenTransactionType` | 35 | ISSUE, TRANSFER, ACCOMPLISH, RESCIND, ISSUE_EBL, ISSUE_AND_TRANSFER_EBL, ISSUE_EXTERNAL_PLATFORM, REQUEST_SURRENDER_FOR_DELIVERY, ACCEPT_SURRENDER_FOR_DELIVERY, REJECT_SURRENDER_FOR_DELIVERY, SURRENDER_EXTERNAL_PLATFORM, REQUEST_SURRENDER_FOR_TELEX, ACCEPT_SURRENDER_FOR_TELEX, REJECT_SURRENDER_FOR_TELEX, REQUEST_AMENDMENT, ACCEPT_AMENDMENT, REJECT_AMENDMENT, REQUEST_SURRENDER_FOR_AMENDMENT, ACCEPT_SURRENDER_FOR_AMENDMENT, REJECT_SURRENDER_FOR_AMENDMENT, AMEND_AND_TRANSFER, ENDORSE, SIGN_ENDORSEMENT, REQUEST_SWITCH_TO_PAPER, SWITCH_TO_PAPER, REJECT_SWITCH_TO_PAPER, ESCROW_INITIATED, ESCROW_RESOLVED, ESCROW_CANCELLED, TRANSFER_POSSESSION, TRANSFER_TITLE, TRANSFER_POSSESSION_AND_TITLE, TRANSFER_EXTERNAL_PLATFORM, ISSUE_ON_PAPER, SIGN |
| 36504 | `DuplicateCompanyEntryStatus` | 4 | new, duplicate, not_a_duplicate, main |
| 36527 | `EntitlementType` | 35 | ACCOUNT_RECOVERY_ASSISTANCE, ACI_FILINGS, ADVANCED_PASSWORD_STRENGTH_POLICY, APPROVED_DOMAINS, AUTHENTICITY_VERIFICATION, BANK_TRANSFER_UNIT_PURCHASE, CONNECT_3RD_PARTY_APPS, CONTACT_MANAGEMENT, COMPANY_NETWORK_UNLIMITED_CHILD_COMPANIES, COMPANY_NETWORK_STATISTICS, COMPANY_NETWORK_USER_MANAGEMENT, COMPANY_NETWORK_CONTACTS_SHARING, COMPLETE_AUDIT_LOG, COMPLIANCE_REPORT, CREDIT_CARD_UNIT_PURCHASE, DEACTIVATE_USERS, DELEGATIONS_DELEGATE_TO_OTHER_COMPANY, DELEGATIONS_REPRESENT_COMPANY, DOCUMENT_TAGGING, DOCUMENT_CLASSIFICATION, ENVELOPE_TAGGING, FORCE_LOGOUT, GENERATE_PDF_AUDIT_LOG, GRANULAR_PERMISSIONS, IDLE_SESSION_TIMEOUT, IP_WHITELIST, NAIC_MPCI_FILING, NAIC_MPCI_ATTACHMENT, PEN_TEST_REPORT, PRIVATE_KEY_SECURED_TRANSFER, SECURE_NON_DLT_DOCUMENT_TRANSFER, THIRD_PARTY_LOGIN, TRANSFER_TITLE, USERS_AUDIT_LOG, NAIC_MPCI_PREPAID_FILINGS |
| 36707 | `ExternalAuthViewsExternalLoginCallbackAuthorizationType` | 2 | login, connect_workspace |
| 36734 | `ExternalAuthViewsGetConnectWorkspaceUrlProvider` | 2 | google, microsoft |
| 36749 | `ExternalLoginAuthorizationType` | 2 | login, connect_workspace |
| 36764 | `ExternalLoginProvider` | 2 | google, microsoft |
| 36833 | `FilingsAdcViewsGetAdcFilingsDeclarationTypesItem` | 7 | IMPORT, TEMPORARY_IMPORT, TRANSIT_IN, TRANSIT_OUT, EXPORT, RE_EXPORT, RE_EXPORT_MAQASA |
| 36847 | `FilingsAdcViewsGetAdcFilingsExcludeStatesItem` | 14 | DRAFT, FILING_NUMBER_ISSUED, PENDING_FOREIGN_EXPORTER_SLCT, WAITING_FOR_FOREIGN_EXPORTER, WAITING_FOR_IMPORTER_ACTION, PENDING_SUBMISSION_RESPONSE, FAILED, REJECTED, SUBMISSION_ACCEPTED, PENDING_APPROVALS, PAYMENT_PENDING, PAYMENT_STARTED, PAYMENT_FAILED, COMPLETED |
| 36868 | `FilingsAdcViewsGetAdcFilingsInStatesItem` | 14 | DRAFT, FILING_NUMBER_ISSUED, PENDING_FOREIGN_EXPORTER_SLCT, WAITING_FOR_FOREIGN_EXPORTER, WAITING_FOR_IMPORTER_ACTION, PENDING_SUBMISSION_RESPONSE, FAILED, REJECTED, SUBMISSION_ACCEPTED, PENDING_APPROVALS, PAYMENT_PENDING, PAYMENT_STARTED, PAYMENT_FAILED, COMPLETED |
| 37003 | `FilingsAeMpciViewsGetMpciFilingsExcludeStatesItem` | 11 | DRAFTED, SUBMITTED, SUBMISSION_SUCCESSFUL, SUBMISSION_REJECTED, ADDITIONAL_INFO_NEEDED, PENDING_SUB_FILING, LOAD, LOAD_WITH_WARNING, DO_NOT_LOAD, CANCELED, EXPIRED |
| 37021 | `FilingsAeMpciViewsGetMpciFilingsInStatesItem` | 11 | DRAFTED, SUBMITTED, SUBMISSION_SUCCESSFUL, SUBMISSION_REJECTED, ADDITIONAL_INFO_NEEDED, PENDING_SUB_FILING, LOAD, LOAD_WITH_WARNING, DO_NOT_LOAD, CANCELED, EXPIRED |
| 37087 | `FilingsStatisticsApiExportStatisticsInterval` | 3 | previous_day, previous_week, previous_month |
| 37103 | `FilingsStatisticsApiExportStatisticsService` | 3 | adc_import, adc_export, mpci |
| 37119 | `FilingsStatisticsApiGetFilingsStatisticsViewService` | 3 | adc_import, adc_export, mpci |
| 37129 | `FilterState` | 11 | DRAFTED, SUBMITTED, SUBMISSION_SUCCESSFUL, SUBMISSION_REJECTED, ADDITIONAL_INFO_NEEDED, PENDING_SUB_FILING, LOAD, LOAD_WITH_WARNING, DO_NOT_LOAD, CANCELED, EXPIRED |
| 37359 | `InviteStatus` | 3 | pending, joined, declined |
| 37387 | `InvoiceStatus` | 5 | PAID, UNPAID, OVERDUE, CANCELLED, INVALID |
| 37555 | `MPCIDelegationErrorCode` | 2 | INVALID_MPCI_DELEGATION, MPCI_VALIDATION_UNAVAILABLE |
| 37702 | `MPCIFilingsQueryParametersExcludeStatesItem` | 11 | DRAFTED, SUBMITTED, SUBMISSION_SUCCESSFUL, SUBMISSION_REJECTED, ADDITIONAL_INFO_NEEDED, PENDING_SUB_FILING, LOAD, LOAD_WITH_WARNING, DO_NOT_LOAD, CANCELED, EXPIRED |
| 37720 | `MPCIFilingsQueryParametersInStatesItem` | 11 | DRAFTED, SUBMITTED, SUBMISSION_SUCCESSFUL, SUBMISSION_REJECTED, ADDITIONAL_INFO_NEEDED, PENDING_SUB_FILING, LOAD, LOAD_WITH_WARNING, DO_NOT_LOAD, CANCELED, EXPIRED |
| 38014 | `NotificationType` | 42 | 0, 1, 2, 3, 4, 5, 6, 9, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41 |
| 38135 | `OperatorType` | 5 | FREIGHT_FORWARDER_AGENT, FREIGHT_FORWARDER, SHIPPING_LINE, SHIPPING_AGENT, NVOCC |
| 38255 | `PaymentTypeKind` | 5 | bank_transfer, credit_card, paypal, manual_intervention, freight_pay |
| 38291 | `Provider` | 1 | TRADESUN |
| 38347 | `RenewalPaymentIntentDataType` | 1 | renewal |
| 38379 | `ReviewSentiment` | 3 | positive, neutral, negative |
| 38395 | `ServiceType` | 1 | MPCI |
| 38403 | `ServiceTypes` | 3 | adc_import, adc_export, mpci |
| 38473 | `SettleOverdueDataType` | 1 | settle_overdue |
| 38511 | `State` | 23 | FILING_CREATED, FILING_DELETED, SUB_SENT, RIR_SENT, RIJ_SENT, CHG_SENT, CXL_SENT, SPL_SENT, SWB_SENT, SUB_REJECTED, SUB_ACKNOWLEDGED, RIR_ACKNOWLEDGED, RIJ_ACKNOWLEDGED, SPL_ACKNOWLEDGED, SWB_ACKNOWLEDGED, CXL_ACKNOWLEDGED, CHG_ACKNOWLEDGED, ASSESSED_ACT, ASSESSED_ACW, ASSESSED_RFI, ASSESSED_DNL, ASSESSED_PSF, ASSESSED_EXP |
| 38547 | `StatisticsInterval` | 3 | previous_day, previous_week, previous_month |
| 38563 | `Status` | 6 | PENDING, REVIEW_READY, COMPLETED, REJECTED, FAILED, EXPIRED |
| 38588 | `SubmissionApprovalStatus` | 3 | PENDING, REJECTED, APPROVED |
| 38664 | `SubscriptionEventType` | 29 | FIRST_FAILED_PAYMENT_NOTIFICATION, SECOND_FAILED_PAYMENT_NOTIFICATION, THIRD_FAILED_PAYMENT_NOTIFICATION, FOURTH_FAILED_PAYMENT_NOTIFICATION, RECURRING_SUBSCRIPTION_PAYMENT_RETRY, EXCESS_VOLUME_PAYMENT_RETRY, DOWNGRADE_EFFECTIVE, CANCELLATION_EFFECTIVE, DOWNGRADE_SCHEDULED, CANCELLATION_SCHEDULED, DOWNGRADE_CANCELLED, CANCELLATION_WITHDRAWN, INITIAL_SUBSCRIPTION, OVERDUE_SUBSCRIPTION, SETTLED_OVERDUE_SUBSCRIPTION, SETTLED_EXCESS_VOLUME_SUBSCRIPTION, RENEWAL_REMINDER, RENEWAL_SUCCESSFUL, UPGRADED, USER_LICENSES_PURCHASED, USER_LICENSES_PAYMENT_FAILED, USER_LICENSES_CC_NOTIFIED, USER_LICENSES_UPDATED_BY_ADMIN, RESTRICTED_ACCESS, UNRESTRICTED_ACCESS, CHILD_COMPANY_SUBSCRIPTION_EXPIRING, REVOKED, VOLUME_WARNING, SUBSCRIPTION_TRANSFER |
| 38700 | `SubscriptionPaymentMethod` | 3 | CARD, CREDITS, PROFORMA |
| 38710 | `SubscriptionPeriodInterval` | 2 | YEARLY, MONTHLY |
| 38737 | `SubscriptionPeriodStatus` | 5 | UPCOMING, ACTIVE, COMPLETED, COMPLETED_WITH_PENDING_PAYMENT, UPGRADED |
| 38749 | `SubscriptionPlanName` | 7 | FREE, FREE_LEGACY, FREE_VIP, BASIC, STANDARD, PROFESSIONAL, PREMIUM |
| 38799 | `SubscriptionPlanPricingChargeType` | 2 | FLAT, PER_USER |
| 38832 | `SubscriptionPlanType` | 2 | CORE, MPCI_PREPAID_FILINGS |
| 38889 | `SubscriptionsCurrency` | 33 | EUR, USD, JPY, BGN, CZK, DKK, GBP, HUF, PLN, RON, SEK, CHF, ISK, NOK, TRY, AUD, BRL, CAD, CNY, HKD, IDR, ILS, INR, KRW, MXN, MYR, NZD, PHP, SGD, THB, ZAR, AED, CREDITS |
| 38971 | `TradeSunTransactionStatus` | 6 | Processing, New, Ready_for_Checker=Ready for Checker, Warning, Rejected, Complete |
| 39128 | `UpgradePaymentIntentDataType` | 1 | upgrade_payment_intent |
| 39298 | `UserLicensesPaymentIntentDataType` | 1 | user_licenses |
| 39480 | `ValidationStatus` | 3 | NOT_VALIDATED, SUCCESS, INCOMPLETE |
| 57092 | `ActionEnum` | 36 | ISSUE_EBL, ISSUE_AND_TRANSFER_EBL, ISSUE_EXTERNAL_PLATFORM, REQUEST_SURRENDER_FOR_DELIVERY, ACCEPT_SURRENDER_FOR_DELIVERY, REJECT_SURRENDER_FOR_DELIVERY, SURRENDER_EXTERNAL_PLATFORM, REQUEST_SURRENDER_FOR_TELEX, ACCEPT_SURRENDER_FOR_TELEX, REJECT_SURRENDER_FOR_TELEX, REQUEST_AMENDMENT, ACCEPT_AMENDMENT, REJECT_AMENDMENT, REQUEST_SURRENDER_FOR_AMENDMENT, ACCEPT_SURRENDER_FOR_AMENDMENT, REJECT_SURRENDER_FOR_AMENDMENT, AMEND_AND_TRANSFER, ENDORSE, SIGN_ENDORSEMENT, REQUEST_SWITCH_TO_PAPER, SWITCH_TO_PAPER, REJECT_SWITCH_TO_PAPER, ESCROW_INITIATED, ESCROW_RESOLVED, ESCROW_CANCELLED, TRANSFER_POSSESSION, TRANSFER_TITLE, TRANSFER_POSSESSION_AND_TITLE, ISSUE_ON_PAPER, SIGN, VOID, DRAFT, SEND_AS_A_COPY, HMM_REQUEST_FOR_AMENDMENT_PENDING_SHIPPER_NOTIFICATION, HMM_REQUEST_FOR_SWITCH_TO_PAPER_PENDING_SHIPPER_NOTIFICATION, SWITCHED_TO_PAPER_SHIPPER_NOTIFICATION |
| 57741 | `ApiV3CompaniesInboxesEnvelopesListListOrderingItem` | 2 | -owner, owner |
| 58602 | `AppVisibilityEnum` | 3 | VISIBLE, HIDDEN, COMING_SOON |
| 58666 | `AttachmentThirdPartyValidationStatusEnum` | 8 | 1, 2, 3, 4, 5, 6, 7, 8 |
| 58699 | `AuditLogEntryTypeEnum` | 59 | BILLING_CREATE_PROFORMA_INVOICE, BILLING_PURCHASE_CREDITS, BILLING_CANCELLED_INVOICE, BILLING_CANCELLED_PAYMENT_INTENT, BILLING_EXPIRED_UNITS, COMPANY_ADD_ADDITIONAL_VAT, COMPANY_INITIATE_VERIFICATION, COMPANY_VERIFIED, COMPANY_CHANGE_DETAILS, COMPANY_CHANGE_DETAILS_ACCEPTED, COMPANY_CHANGE_DETAILS_REJECTED, COMPANY_CHANGE_DETAILS_PUT_IN_REVIEW, COMPANY_CHANGE_DETAILS_REVIEW_PERIOD_EXTENDED, COMPANY_DELETE_ADDITIONAL_VAT, COMPANY_SECURITY_ADD_IP_WHITELIST, COMPANY_SECURITY_DELETE_IP_WHITELIST, COMPANY_SECURITY_ADD_APPROVED_DOMAIN, COMPANY_SECURITY_DELETE_APPROVED_DOMAIN, COMPANY_SECURITY_CONNECT_WORKSPACE, COMPANY_SECURITY_DISCONNECT_WORKSPACE, COMPANY_SECURITY_ENABLE_ADVANCED_PASSWORD_STRENGTH_POLICY, COMPANY_SECURITY_DISABLE_ADVANCED_PASSWORD_STRENGTH_POLICY, COMPANY_SECURITY_SET_IDLE_SESSION_TIMEOUT, COMPANY_SECURITY_DISABLE_IDLE_SESSION_TIMEOUT, COMPANY_SECURITY_FORCE_LOGOUT_ALL_USER … |
| 58819 | `AuthorizationGrantTypeEnum` | 6 | authorization-code, urn:ietf:params:oauth:grant-type:device_code, implicit, password, client-credentials, openid-hybrid |
| 58880 | `CategoryEnum` | 10 | ENVELOPES, DOCUMENTS, RULES, CONTACTS, COMPANY, COMPANY_SECURITY, COMPANY_MERGE, USERS, BILLINGS, PROFILE |
| 58909 | `ChargeTypeEnum` | 2 | FLAT, PER_USER |
| 58918 | `ClientTypeEnum` | 2 | confidential, public |
| 59005 | `CompanyPromotionalProductTypeEnum` | 2 | EBL_TRANSFER_PRICE, TRADESUN_FREE_PRECHECK |
| 59134 | `CompanyVerificationStatusEnum` | 5 | queued, verified, re_verified, not_verified, pending_review |
| 59146 | `CompanyVerificationTypeEnum` | 5 | dnb, vies, bank, carrier_hmm, CARRIER_YM |
| 59182 | `ContactGrantDtoStatusEnum` | 2 | accepted, rejected |
| 59191 | `ContactStatusEnum` | 4 | pending, accepted, accepted-via-another-user, rejected |
| 59202 | `ContactTypeEnum` | 3 | direct_contact, network_contact, shared_contact |
| 59224 | `CountryEnum` | 250 | AF, AX, AL, DZ, AS, AD, AO, AI, AQ, AG, AR, AM, AW, AU, AT, AZ, BS, BH, BD, BB, BY, BE, BZ, BJ, BM, BT, BO, BQ, BA, BW,  … (250 ISO-3166 alpha-2 codes) |
| 59535 | `CurrencyEnum` | 32 | EUR, USD, JPY, BGN, CZK, DKK, GBP, HUF, PLN, RON, SEK, CHF, ISK, NOK, TRY, AUD, BRL, CAD, CNY, HKD, IDR, ILS, INR, KRW, MXN, MYR, NZD, PHP, SGD, THB, ZAR, AED |
| 59592 | `DelegationLookupStatusEnum` | 6 | pending, active, rejected, revoked, terminated, pending_change |
| 59611 | `DelegationPayeeChangeStatusEnum` | 4 | pending, accepted, rejected, canceled |
| 59676 | `DocumentTypeBlockchainSupportEnum` | 3 | full, partial, none |
| 59692 | `DocumentTypeDtoBlockchainSupportEnum` | 3 | full, partial, none |
| 59720 | `EBLDocumentEndorsementTypeEnum` | 3 | TO, TO_BEARER, TO_ORDER |
| 59760 | `EBLRequestTransactionHashOperationEnum` | 4 | AMEND_AND_TRANSFER, ISSUE_EBL, ISSUE_AND_TRANSFER_EBL, ISSUE_ON_PAPER |
| 59813 | `EBLTransferRequestTransactionHashOperationEnum` | 2 | TRANSFER_POSSESSION, TRANSFER_POSSESSION_AND_TITLE |
| 59840 | `EblDocumentDtoEndorsementTypeEnum` | 3 | TO, TO_BEARER, TO_ORDER |
| 59898 | `EblPartyTypeEnum` | 8 | ISSUER, CONSIGNOR, ON_BEHALF_OF_SHIPPER, CONSIGNEE, ON_BEHALF_OF_CONSIGNEE, SURRENDEREE, NOTIFY, SIGNATORY |
| 59955 | `EblStateEnum` | 15 | DRAFT, ISSUED, ISSUED_TO_EXTERNAL_PLATFORM, ISSUED_ON_PAPER, SURRENDER_FOR_DELIVERY_REQUESTED, SURRENDER_FOR_DELIVERY_ACCEPTED, SURRENDER_FOR_TELEX_REQUESTED, SURRENDER_FOR_TELEX_ACCEPTED, SWITCH_TO_PAPER_REQUESTED, SWITCHED_TO_PAPER, AMENDMENT_REQUESTED, AMENDMENT_ACCEPTED, SURRENDER_FOR_AMENDMENT_REQUESTED, SURRENDER_FOR_AMENDMENT_ACCEPTED, VOIDED |
| 60001 | `EntitlementPayloadTypeEnum` | 35 | ACCOUNT_RECOVERY_ASSISTANCE, ACI_FILINGS, ADVANCED_PASSWORD_STRENGTH_POLICY, APPROVED_DOMAINS, AUTHENTICITY_VERIFICATION, BANK_TRANSFER_UNIT_PURCHASE, CONNECT_3RD_PARTY_APPS, CONTACT_MANAGEMENT, COMPANY_NETWORK_UNLIMITED_CHILD_COMPANIES, COMPANY_NETWORK_STATISTICS, COMPANY_NETWORK_USER_MANAGEMENT, COMPANY_NETWORK_CONTACTS_SHARING, COMPLETE_AUDIT_LOG, COMPLIANCE_REPORT, CREDIT_CARD_UNIT_PURCHASE, DEACTIVATE_USERS, DELEGATIONS_DELEGATE_TO_OTHER_COMPANY, DELEGATIONS_REPRESENT_COMPANY, DOCUMENT_TAGGING, DOCUMENT_CLASSIFICATION, ENVELOPE_TAGGING, FORCE_LOGOUT, GENERATE_PDF_AUDIT_LOG, GRANULAR_PERMISSIONS, IDLE_SESSION_TIMEOUT, IP_WHITELIST, NAIC_MPCI_FILING, NAIC_MPCI_ATTACHMENT, PEN_TEST_REPORT, PRIVATE_KEY_SECURED_TRANSFER, SECURE_NON_DLT_DOCUMENT_TRANSFER, THIRD_PARTY_LOGIN, TRANSFER_TITLE, USERS_AUDIT_LOG, NAIC_MPCI_PREPAID_FILINGS |
| 60241 | `FormStrategyIdEnum` | 3 | dcsa-300-general=dcsa-3.0.0-general, bimco-congenbill-2016-010-general=bimco-congenbill-2016-0.1.0-general, pdf-ebl-100-general=pdf-ebl-1.0.0-general |
| 60311 | `GrantTypeEnum` | 2 | password, client_credentials |
| 60368 | `IncomingEnvelopeTypeEnum` | 2 | incoming, outgoing |
| 60385 | `IntervalEnum` | 2 | YEARLY, MONTHLY |
| 60424 | `LastTransactionTypeEnum` | 35 | ISSUE, TRANSFER, ACCOMPLISH, RESCIND, ISSUE_EBL, ISSUE_AND_TRANSFER_EBL, ISSUE_EXTERNAL_PLATFORM, REQUEST_SURRENDER_FOR_DELIVERY, ACCEPT_SURRENDER_FOR_DELIVERY, REJECT_SURRENDER_FOR_DELIVERY, SURRENDER_EXTERNAL_PLATFORM, REQUEST_SURRENDER_FOR_TELEX, ACCEPT_SURRENDER_FOR_TELEX, REJECT_SURRENDER_FOR_TELEX, REQUEST_AMENDMENT, ACCEPT_AMENDMENT, REJECT_AMENDMENT, REQUEST_SURRENDER_FOR_AMENDMENT, ACCEPT_SURRENDER_FOR_AMENDMENT, REJECT_SURRENDER_FOR_AMENDMENT, AMEND_AND_TRANSFER, ENDORSE, SIGN_ENDORSEMENT, REQUEST_SWITCH_TO_PAPER, SWITCH_TO_PAPER, REJECT_SWITCH_TO_PAPER, ESCROW_INITIATED, ESCROW_RESOLVED, ESCROW_CANCELLED, TRANSFER_POSSESSION, TRANSFER_TITLE, TRANSFER_POSSESSION_AND_TITLE, TRANSFER_EXTERNAL_PLATFORM, ISSUE_ON_PAPER, SIGN |
| 60466 | `LocaleEnum` | 12 | ar_EG, en_GB, es_ES, hr_HR, hu_HU, nl_NL, sl_SI, sr_RS, zh_Hans, pt_PT, fr_FR, ko_KR |
| 60539 | `NameEnum` | 7 | FREE, FREE_LEGACY, FREE_VIP, BASIC, STANDARD, PROFESSIONAL, PREMIUM |
| 60577 | `NotificationTypeEnum` | 42 | 0, 1, 2, 3, 4, 5, 6, 9, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41 |
| 60668 | `OCRReviewStatusEnum` | 6 | PENDING, REVIEW_READY, COMPLETED, REJECTED, FAILED, EXPIRED |
| 60969 | `PayToCollectResponseEnum` | 3 | 0, 1, 2 |
| 61015 | `PdfRenderingStrategyEnum` | 4 | dcsa-300-default=dcsa-3.0.0-default, dcsa-300-20241217-default=dcsa-3.0.0-20241217-default, bimco-congenbill-2016-010-default=bimco-congenbill-2016-0.1.0-default, pdf-ebl-100-default=pdf-ebl-1.0.0-default |
| 61044 | `PlanTypeEnum` | 2 | CORE, MPCI_PREPAID_FILINGS |
| 61059 | `PreferredNextPaymentMethodEnum` | 3 | CARD, CREDITS, PROFORMA |
| 61105 | `ProviderEnum` | 5 | CARGOX, TRADE_TRUST, DCSA_EXTERNAL_PLATFORM, EST, FINASTRA |
| 61135 | `RegistrationAllowedForEnum` | 3 | default, new, existing |
| 61223 | `ResultEnum` | 6 | completed, paymentPending, refused, canceled, active, expired |
| 61278 | `RuleActionTypeEnum` | 3 | send_email_to, send_email_to_everyone, post_webhook |
| 61306 | `SchemaTypeEnum` | 6 | dcsa, bimco-congenbill-2016, hmm, ym, pdf-ebl, standage |
| 61373 | `SpecialThirdPartySystemNameEnum` | 4 | hmm, test_hmm, YM, EVERGREEN |
| 61384 | `SpecializationTypeEnum` | 3 | standard, acid, acid_number_request |
| 61412 | `State40cEnum` | 15 | DRAFT, ISSUED, ISSUED_TO_EXTERNAL_PLATFORM, ISSUED_ON_PAPER, SURRENDER_FOR_DELIVERY_REQUESTED, SURRENDER_FOR_DELIVERY_ACCEPTED, SURRENDER_FOR_TELEX_REQUESTED, SURRENDER_FOR_TELEX_ACCEPTED, SWITCH_TO_PAPER_REQUESTED, SWITCHED_TO_PAPER, AMENDMENT_REQUESTED, AMENDMENT_ACCEPTED, SURRENDER_FOR_AMENDMENT_REQUESTED, SURRENDER_FOR_AMENDMENT_ACCEPTED, VOIDED |
| 61434 | `Status5b5Enum` | 4 | new, pending_review, approved, rejected |
| 61445 | `Status916Enum` | 3 | draft, issuing, issued |
| 61455 | `StorageTypeEnum` | 2 | ipfs, disk |
| 61518 | `SubscriptionPeriodPayloadStatusEnum` | 5 | UPCOMING, ACTIVE, COMPLETED, COMPLETED_WITH_PENDING_PAYMENT, UPGRADED |
| 61560 | `ThirdPartyEnum` | 2 | NAFEZA, TRADETRUST |
| 61605 | `TopBarNotificationTypeEnum` | 3 | info, danger, warning |
| 61627 | `TransactionHashOperationEnum` | 43 | ISSUE, TRANSFER, ACCOMPLISH, RESCIND, ISSUE_EBL, ISSUE_AND_TRANSFER_EBL, ISSUE_EXTERNAL_PLATFORM, REQUEST_SURRENDER_FOR_DELIVERY, ACCEPT_SURRENDER_FOR_DELIVERY, REJECT_SURRENDER_FOR_DELIVERY, SURRENDER_EXTERNAL_PLATFORM, REQUEST_SURRENDER_FOR_TELEX, ACCEPT_SURRENDER_FOR_TELEX, REJECT_SURRENDER_FOR_TELEX, REQUEST_AMENDMENT, ACCEPT_AMENDMENT, REJECT_AMENDMENT, REQUEST_SURRENDER_FOR_AMENDMENT, ACCEPT_SURRENDER_FOR_AMENDMENT, REJECT_SURRENDER_FOR_AMENDMENT, AMEND_AND_TRANSFER, ENDORSE, SIGN_ENDORSEMENT, REQUEST_SWITCH_TO_PAPER, SWITCH_TO_PAPER, REJECT_SWITCH_TO_PAPER, ESCROW_INITIATED, ESCROW_RESOLVED, ESCROW_CANCELLED, TRANSFER_POSSESSION, TRANSFER_TITLE, TRANSFER_POSSESSION_AND_TITLE, TRANSFER_EXTERNAL_PLATFORM, ISSUE_ON_PAPER, SIGN, generate_issue_hash, generate_transfer_hash, generate_release_hash, generate_destroy_hash, issue, transfer, release, destroy |
| 61689 | `TransactionStatusEnum` | 3 | 1, 2, 3 |
| 61711 | `TypeB30Enum` | 14 | unknown, oauth, password, external, trezor, ledger, bcvault, metamask, keystore, keystore_code, mnemonic, privatekey, verification_code, cargox |
| 61750 | `UnpaidInvoiceTypeEnum` | 11 | credits, upgrade_subscription, recurring_subscription, overdue_subscription, overdue_user_licenses, store_card_on_file, subscription_user_licenses, integration_billing, settle_overdue_subscription, settle_excess_volume_subscription, postpay |
| 61864 | `WatermarkEnum` | 7 | SURRENDER_FOR_DELIVERY_ACCEPTED, COPY, DRAFT, TELEX, VOIDED, PREVIEW, NO_WATERMARK |

---

## Open questions / gaps

1. **Actual subscription prices and plan contents.** `/api/subscriptions/plans/` requires auth (live 401). The per-user prices of BASIC/STANDARD/PROFESSIONAL/PREMIUM, which entitlements each includes, the FREE_VIP/FREE_LEGACY semantics and the `maxUsers` values are server data. The help centre documents only Basic vs Standard. PROFESSIONAL/PREMIUM may be unreleased or enterprise tiers. The settings-app note may add the upgrade UI text.
2. **eBL volume-tier numbers, document-type price list, ACI envelope PRICE / SUBSEQUENT_FILING_PRICE, credit packages, payment-type bank accounts and fees, D&B price, REVERIFICATION_FEE, promo-bonus cutoff date:** all come from `/api/v3/collections/list/` (live 500 without auth) and related collections (403). Only the client constants are known.
3. **Postpay** is visible only as API and enums. The invoicing cadence, aggregation rules, credit limits and suspension thresholds are unknown. The settings bundle references `/api/billing/active-postpay/` but no UI copy was found.
4. **adminx UI** (the staff back office) is not in the corpus. Its full capability set is inferred from the 19 compiled operations and from client behaviour. There are likely more staff endpoints that are not in the shared client, e.g. change-request approval, KYB review, merge execution and unit adjustments.
5. **Company-network pricing** (`invites/costs/{childCompanyId}`) response shape and rules, and the full `settings` object (only `manageUsers` is used here; contact-sharing is inferred from the enum), belong to the settings app.
6. **E-mail notification preference keys** (`/api/users/update-notifications/`) are not visible in this bundle. Check the settings bundle i18n.
7. **"Pooled" units** meaning: whether units are pooled across a company network (HQ pays for children) or just "regular". Needs confirmation.
8. **`USER_ROLE_FILINGS_AE_MPCI_DELEGATES`** is referenced but undefined, so a role may exist server-side that the client does not list. The server's authoritative role list is not in the generated enums (roles are plain strings).
9. **PayPal and `manual_intervention` payment types** exist in enums, but no client flow was found. Their availability is presumably controlled per currency by the server payment-type list.
10. **`/api/v3/external-contacts/bdt/`** and the "BDT" legacy network: the meaning is inferred (Blockchain Document Transfer legacy send). Unconfirmed.
11. **Finance & insurance** directory contents (categories and institutions lists are 403 without auth) and whether the tab is enabled for any company.
12. **Company verification by country**: only CN/TR/AE/IT registration hints, the UAE (ADC, MPCI), Morocco and Egypt connectors are in the client. Any server-side per-country KYB providers (other than D&B/VIES/bank) are unknown.
13. **The PDF/CSV exports** (statistics, audit log) are rendered server-side; their layouts are unknown.
14. **No enforcement of `has-unpaid` in the client.** Whether the server blocks transfers or filings for companies with unpaid or overdue invoices, and at what threshold, is unknown (only `RESTRICTED_ACCESS` subscription events hint at it).
