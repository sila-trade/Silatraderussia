# 08 — cargox.digital main app: core envelope/document workflow, blockchain and crypto layer

Scope: the main Vue 2 single-page app served at `https://cargox.digital/` (release `v1.288.0`, git commit `cb3751aec772…`, see `bundles/documents-app/version.js`). This covers the routes and screens, how envelopes and documents move, eBL (electronic bill of lading) logic, the blockchain/crypto layer, authentication, DCSA/OCR/ACI helpers, and the third-party SDKs.

**Evidence convention.** Paths are relative to `research/corpus/bundles/documents-app/`. `app:N` means `app.d1a54b45.js.pretty` line N. `vend:N` means `chunk-vendors.35b3b694.js.pretty` line N. `chunk XXXX:N` means `lazy-chunks/XXXX.*.js.pretty` line N. Anything marked **(inferred)** is my reading of the code, not a literal string. **(live)** means I got it from a public, unauthenticated GET to cargox.digital or cargox.io on 2026-09-30. These are the same GETs the SPA itself makes before login. Secrets returned by `/api/env-vars/` (OAuth client secret, Sentry DSN, UiPath client id) were deliberately left out of these notes.

**Method.** I:
- Beautified the bundles and indexed the webpack modules by id with a small script.
- Pulled every `/api/...` URL string: 449 operations in the generated client plus about 190 hand-written axios calls.
- Extracted the Vuex-ORM model field lists, the Vuex store modules, the constants module (`app:1571-2714`) and the generated TypeScript enums.
- Extracted the vue-gettext catalogue at `app:80146`: 2,422 msgids in 12 locales.
- Read the component chunks for each route.

---

## 0. Executive summary (what matters for a rebuild)

1. **Architecture.**
   - The client is Vue 2.7.10 + Vuex 3.6.2 + Vuex-ORM + vue-router 3.6.5 (history mode), with axios 1.6.7 and vue-gettext.
   - A newer layer is an **orval-generated TanStack-Query client** (`@tanstack/vue-query`) covering 449 operations (`app:~28900-62980`), generated from the backend OpenAPI.
   - The backend is Django REST (DRF-style `detail` errors, `__isnull`/`__gte` filters, `/oauth/revoke_token/` from django-oauth-toolkit) **(inferred)**.
   - Live updates arrive over a WebSocket at `wss://<host>/ws/stream/` (`app:26355`).
   - Three sibling Next.js apps are reached by full-page redirect: `create.`, `filings.`, `settings.`. `settings.cargox.digital` is also embedded as an **iframe** on some account routes and talks to the main app via `postMessage`.
2. **Core objects.** Company → Inbox (each has an Ethereum address) → Envelope (container: draft/sealed/sent/delivered/archived) → Attachment → Document Token (the on-chain object) → Document (the file plus metadata) and, optionally, an `ebl_document` (eBL state machine: parties, possession, title, endorsement).
3. **Blockchain model = server-built hashes, browser signs, CargoX relays ("gasless" meta-transactions).**
   - For every on-chain action the browser asks the backend for a hash (`…-hash/`, `generate_issue_hash`, `prepare-ebl-transaction-info-for-signing`).
   - The browser signs it with **EIP-191 `personal_sign`** (`ethers.Wallet/Signer.signMessage(bytes)`).
   - It posts back a "relayed transaction" `{hash, operation, relay_nonce, recipient, relayed_for, transaction_data, signature}`.
   - CargoX's relayer submits it to a **Relay contract on Polygon PoS (chain id 137)**: relay contract `0xe957a692C97566EfC85f995162Fa404091232B2E`, CXO token `0xf2ae0038696774d65E67892c9D301C5f2CbbDa58` (live `/api/v3/relay/constants/`).
   - The browser **never talks to an RPC node** and never sends a transaction. There is no EIP-712, no ABI, and no contract address in the client code.
4. **Keys.**
   - Supported in the UI: MetaMask (any EIP-1193 injected provider), keystore JSON file, "blockchain key text" (the same keystore JSON compressed with LZ-String `compressToBase64`), and raw private key.
   - New keys are **generated in the browser**: `ethers.Wallet.createRandom()` + `wallet.encrypt(password)` gives a V3 scrypt keystore, which the user downloads or copies.
   - Only the address + key type is sent to the server. Private keys never leave the browser.
   - A company admin with the *Blockchain key management* role must **approve** a new key by signing an approval hash, which is recorded on-chain.
   - Trezor, Ledger, BC Vault and mnemonic exist only as legacy enum values.
5. **Login.**
   - Email + password (HTTP Basic to `/api/v3/jwt-token/create/`) followed by a mandatory email code (SMS fallback). Or:
   - Blockchain key: sign `keccak256(utf8(challenge))` from `/api/v3/blockchain/login-challenge/`, then Basic auth `address:signature`.
   - Also: Google/Microsoft workspace SSO (`/api/external-auth/…`), NAFEZA SSO (Egypt), and a "Login with CargoX" OAuth-style consent for third-party apps.
6. **Documents.**
   - Uploaded as multipart files to the backend. There is **no client-side encryption or hashing**.
   - Server-side storage is `ipfs` or `disk` (`DOCUMENT_TOKEN_STORAGE_TYPES`, `app:1894-1897`), plus antivirus and encrypted-file rejection.
   - Blockchain support is per document type: `full` (transfer of ownership tracked on-chain), `partial` (proof of authenticity only), `none` (off-chain).
7. **Money.**
   - Everything is priced in **units (𝕌); 1 𝕌 = 1 USD**. API amounts are in *millicents*: `UNITS_DENOMINATOR = 1e5` (`app:1825`).
   - The transfer price is computed and shown in the transfer popup before signing: "You will pay / Recipient will pay (pay to collect) / Defer payment".

---

## 1. Architecture and runtime

### 1.1 Files and bootstrap

| File | Role | Evidence |
|---|---|---|
| `env.js` | `window.env` build-time config: `VUE_APP_WHITELABEL_STRATEGY` (empty means CargoX), `VUE_APP_ANALYTICS_PROVIDER_HOST=https://matomo-proxy.cargox.digital`, `VUE_APP_ANALYTICS_PROVIDER_SITE_ID=1`, `VUE_APP_CARGOX_INTERFACE_COOKIE_BASE_URL=.cargox.digital`, `VUE_APP_DOCUMENT_CREATOR_APP_URL=https://create.cargox.digital/`, `VUE_APP_FILINGS_APP_URL=https://filings.cargox.digital/`, `VUE_APP_SETTINGS_APP_URL=https://settings.cargox.digital/`, `VUE_APP_DOCUMENTS_APP_URL=/` | `env.js.pretty` |
| `loader.js` | Shows an "app failed to load" div if `#app` has not mounted after 30 s | `loader.js.pretty` |
| `detectBrowser.js` | Redirects IE ≤ 11 to `unsupportedBrowser.html` | `detectBrowser.js.pretty`, inline script in index.html (live) |
| `version.js` | `window.VERSION = {GIT_COMMIT, GIT_TAG:"v1.288.0"}` | `version.js.pretty` |
| `app.d1a54b45.js` | Router, Vuex store, ORM models, constants, generated API client, i18n catalogue, global mixins | — |
| `chunk-vendors…` | Libraries (§8) | — |
| `lazy-chunks/*.js` (113 chunks) | Route and popup components | `lazy-chunks/_list.txt` |

**Startup sequence (inferred from `app:26301-26700`):**
1. `fetchEnvironmentVariables`: GET `/api/env-vars/`. Base64-decodes `OAUTH_CLIENT_SETTINGS.clientId/clientSecret` and `SENTRY_FRONTEND_URL`, then initialises Sentry.
2. Refresh-token sign-in attempt.
3. `fetchInitialData` runs "init steps", each tagged in Sentry: `fetchCollections` (GET `/api/v3/collections/list/`), `fetchSignedInUser` (GET `/api/v3/companies/self/users/self/`), `fetchUserIntercomJwt`, `fetchSelfCompany` (GET `/api/v3/companies/self/`, which returns the company + `inboxes`), `fetchSubscriptionPlans`.
4. `search/search('inbox')`, then `connectWebsocket`.

**Bootstrap `/api/v3/collections/list/` payload keys (`app:26904-26932`):** `countries`, `eu_vat_countries`, `document_types`, `aci_document_types`, `unit_transaction_types`, `promo_units_not_create_date`, `acid_disabled_countries`, `credit_packages`, `is_authority`, `payment_types`, `referral_promotion`, `specialized_envelopes`, `can_use_tradesun`, `inboxes`, `company_tickers`, `top_bar_notifications`, `ebl_pricing_table`, `show_ebl_price_with_discounts_table`, `show_bank_transition`, `popup_notifications`, `transport_type_codes`, `latest_changelog_version`, `available_latin_fields`, `active_promotional_periods`, `verification_settings`, `verified_by_carriers`.
- The document-type catalogue therefore comes from the server, not from the bundle.

**Env-vars returned (live, keys only; secrets redacted):**
- `ETHEREUM_NODE:""`, `DEPLOY_ENVIRONMENT:"production"`, `REPORT_ERRORS`, `SENTRY_FRONTEND_URL`(b64), **`CHAIN_ID:137`**
- `OAUTH_CLIENT_SETTINGS{scopes:[read,write], clientId(b64), clientSecret(b64), accessTokenUri, authorizationUri:"/oauth/authorize", grant_type:"password"}`
- `GIT_COMMIT`, `GIT_TAG`, `RELEASE`, `uipath_client_id`, `uipath_url:"https://portal.bizdocconvert.com"`
- `EAFE:true`, `FIATA_EFBL:true`, `XML_INVOICE_VERSION_VALIDATION:true`, `IP_ACID_BLOCK_ENABLED:true`, `EST_PARTNER_LOGIN_ENABLED:false`, `ENABLE_REDIRECT_ACI_FILING:false`
- `DOCUMENT_CREATOR_APP_URL`, `FILINGS_APP_URL`, `SETTINGS_APP_URL`
- `ENVELOPE_META_DATA_FIELD_NAME_ACID_NUMBER:"acid_number"`, `…_TRANSPORT_TYPE_CODE:"transport_type_code"`, `…_MULTI_SENDER_PAYMENT_MODE:"multi_sender_payment_mode"`
- `DCSA_FEATURE_ENABLED:false`, `DPA_CARGOX_COMPANY_ID`
- `FLAGS{…}`: 16 client flags, for example `enax1690_data_processing_addendum`, `external_api_nafeza_acid_validation_enabled`, `aci_envelope_transfers_enabled`, `enax689_envelopes_app_switcher`, `show_ebl_price_with_discounts_table`, `kbs_1201_enabled`, `dali2757_addons`, `dali2371_tradesun_precheck_documents`, `enax1462_external_contacts`, `ts2380_is_vat_required_for_all_countries`, `dali_2809_improved_verifications`, `chic_1726_ebl_aci_envelope_pair`, `automatic_transfer_of_trgo`, `chic_2060_sid`, `chic_2096_customs_verification`.
- Separately, `/api/v3/feature-flags/` (live, unauthenticated) lists 58 server flags with `{name,is_enabled,rollout_percent,enabled_user_ids,enabled_company_ids}`. Examples: `av_scanning`, `av_scanning_block_encrypted_zips`, `enable_dcsa`, `enable_process_manager_for_dcsa_issue/pint/surr`, `external_api_nafeza_{acid,attachment,ebl}_validation_enabled`, `external_api_nafeza_sso_enabled`, `fido42_enable_structured_documents(_ui)`, `ts2761_oauth_enabled`, `dali_2822_llm_assisted_scoring_entity_resolution`, `chic1446_mpci_ai_bl_parsing`, `kbs_1244_approved_domains`.

**Whitelabel strategies** (`app:66315-66322` and the Whitelabel map just above it):
- `cargox` (company name "CargoX"), `est` (Egypt Smart Trade, "EST", own logos), `demo`.
- Selected by `VUE_APP_WHITELABEL_STRATEGY`. Every request carries the header `Cargox-Whitelabel-Strategy: CARGOX|EST|DEMO` (`app:1523`).
- EST mode renames the default envelope to "eBL envelope" and shows "Sign in with NAFEZA account" (chunk 6191:6943-6964, chunk 9499:1467).
- GET `/api/v3/whitelabel-config/` returns `{"whitelabel":"CARGOX","config":{}}` (live).

### 1.2 HTTP layer

**The axios instance** (module 9579, `app:1516-1569`):
- Timeout 480 s.
- Request interceptor adds `Cargox-Whitelabel-Strategy` and `Accept-Language` (from `language_code`).
- If the user is signed in and the access token has expired, it calls `auth/refreshSignIn` first, then sets `Authorization: Bearer <access JWT>`.
- The generated orval client uses the same `request()` wrapper **(inferred)**.

**Other HTTP conventions:**
- Multipart `FormData` is used for envelope create/patch (files go in field `documents`).
- DRF-style list filters: `archived__isnull`, `delivered__gte`, etc. (`app:21745-21787`).
- Query arrays are serialised with `qs` `arrayFormat:"repeat"` (`app:22023`).
- **Temporary login tokens.** For file downloads opened in a new tab, the app first GETs `/api/v3/companies/self/users/self/get-temporary-login-token/` (`app:19990`), then appends `?temporaryLoginToken=<token>` to URLs such as `…/view-file/`, `…/download-documents/`, `…/view-audit-log/`, invoice attachments and OCR result PDFs (`app:17610,17647,17670,68282`).

### 1.3 State management

**Root store** (`app:27505-27520`):
- Modules: `auth`, `users`, `company`, `myProfile`, `billing`, `search`, `affiliate`, `promotions`, `auditLogEntries`, `help`, `delegations`, `transfers`, `tours`, `aciValidation`.
- Plus a Vuex-ORM database registered at `app:19121`, whose models are exposed as `entities/<entity>` modules.

**ORM entities (`*.entity = "…"`):** `additional_vat` (4925), `attachments` (5130), `blockchain_keys` (5270), `companies` (5568), `company_tickers`, `contacts` (5889), `delegation` (6052), `documents` (6275), `document_tokens` (6426), `document_types` (6582), `ebl_document` (6955), `envelopes` (7685), `fintech_categories`, `fintech_institutions`, `ipfs_document_groups` (8064), `inboxes` (8192), `incoming_attachments`, `incoming_envelopes` (8483), `notifications`, `OCRReviews` (8834), `payment_types`, `PerCompanyPermissions`, `PerUserPermissions`, `rules`, `rule_actions`, `users` (9848), `user_departments`, `user_tickers`, `metadata`, `audit_logs`, `proforma_invoices`, `invoices`, `document_token_transaction` (11543), `credits_history`, `referral_summary`, `audit_log_entries`. Field lists are in §3.

### 1.4 WebSocket push (`app:26345-26549`)

**Connection:**
- `new WebSocket("wss://<host>/ws/stream/", ["access_token", <JWT>])`. The JWT is passed as a subprotocol.
- Auto-reconnects after 2 s. On reconnect it calls `checkIfNewVersionDeployed`.

**Message shape:** `{content_type, event_type, data}`.

**Handled `content_type`s:**

| content_type | What the app does |
|---|---|
| `incoming_envelope` | Upserts the incoming envelope (pay-to-collect waiting) |
| `duplicate_group` | Updates the company duplicate/merge status |
| `aci_validation` | Updates the NAFEZA ACID validation result |
| `envelope` | Upserts the envelope, fires window event `reloadCards`, updates folder counts and re-runs folder searches |
| `per_company_permissions` | Upserts the permission record |
| `blockchain_key` | Upserts the key |
| `notification` | Upserts the notification |
| `user` | If the current user is disabled on the company, signs out |
| `company` | Upserts the company |
| `unpaid_invoices` | Updates the unpaid flag |
| `document` | Upserts the document |
| `invoice`, `proforma_invoice` | Upserts the record |
| `contact` | Update or delete |
| `attachment` | Upserts the attachment |
| `ebl_document` | Upserts the eBL |
| `additional_vat` | Upserts the record |
| `document_thumbnail` | Emits `downloadAttachment` |
| `credits` | Updates the balance; subtracts `reserved_credits` from promotional first |
| `elasticsearch_document_updated` | Refreshes tag suggestions |
| `credits_history` | Upserts the record |
| `fiata_amend`, `fiata_preview` | FIATA eFBL editor sync |
| `delegation` | Upserts or deletes |
| `top_bar_notification` | Updates the banner list |
| `envelope_delegation_completed` | Delegation bookkeeping |
| `promotional_period` | Updates active promotions |
| `single_logout` | Forced or idle logout |
| `ocr_review` | Upserts the OCR review |

---

## 2. Route / screen map

Router: `new VueRouter({mode:"history", base:"/"})`, `app:3020-3650`. Guards are at `app:3651-3860`. The home route is `inbox` (`HOME_URL`, `app:1877`). Chunk ids are the webpack chunks each route lazy-loads.

### 2.1 Top-level (public / auth) routes

| Path | Name | Chunk(s) | Screen / purpose | Evidence |
|---|---|---|---|---|
| `/document-creator-redirect/:path*` | document-creator-redirect | — | Guard sets `window.location = DOCUMENT_CREATOR_APP_URL + "/" + path` (create.cargox.digital) | `app:3024,3727` |
| `/filings-redirect/:path*` | filings-redirect | — | Redirect to `FILINGS_APP_URL` | same |
| `/documents-redirect/:path*` | documents-redirect | — | Redirect to `DOCUMENTS_APP_URL` (self) | same |
| `/settings-redirect/:path*` | settings-redirect | — | Redirect to `SETTINGS_APP_URL` | same |
| `/login/` | login | 2990,512,9499 | Email step, then password step, then 2FA. "Advanced sign in" / "Sign in with blockchain key" (MetaMask, keystore file, key text, private key). "Sign in with NAFEZA account" (EST whitelabel only). Forgot password, "Register a new company", legal disclaimer, language picker, idle-logout / admin-logout messages, "Login with CargoX" client banner | chunk 9499:1400-1800 |
| `/external-login/` | external-login | 3578 | OAuth callback for Google/Microsoft workspace login or connect: reads `code,state,provider,authorization_type`, then `auth/externalSignIn`. Shows "Logging you in …"; after a *connect* it goes to company-security with "Successfully connected external workspace." | chunk 3578:326-366 |
| `/login/sso/nafeza/` | loginWithNafeza | 3738 (EstConnect) | NAFEZA (Egypt) SSO: with no code it calls `prepare-session` and redirects; with `code&state` it calls `connect` and signs in. "Connect NAFEZA with CargoX", "Try again", "Go back to Nafeza" | chunk 3738:320-397 |
| `/grant-access/` | grant-access | 1516 | Third-party registration-token consent: "%{company_name} wishes to access your … account. Grant access / Cancel", "Invalid registration token" | chunk 1516:633-745 |
| `/authorize-application/` | authorize-application | 8860, 6136 | "Login with CargoX" consent: checkbox permissions `can_view_personal_details`, `can_view_company_details`, plus `openid` if requested. POST `/api/v3/login-with-cargox/authorize/`, then redirect to `redirect_uri` | chunk 8860:560-600, 6136:109-114 |
| `/create-an-account/` | create-an-account | 9165,4589,4109,6408 | Company registration wizard: company + user fields, email verification code, T&C, duplicate-company warning, third-party onboarding text (HMM/YM) | chunk 6408 |
| `/forgotten-password/:password_reset_code/` | forgotten-password | 9165,5431 | Set new password from the emailed reset code; zxcvbn strength check | chunk 5431:850 |
| `/activate-account/:user_id/:email_signature/` | activate-account | 9165,4589,8994 | Invited-user activation: set password or use enterprise SSO, accept T&C and data-protection notice. "Activation blocked" (IP not whitelisted), "Activation link invalid" | chunk 8994 |
| `/set-password/` (meta `password_reset_needed`) | set-password | …,5132 | Forced password change when the admin enables the strong password policy: "Your administrator has enabled strong password policy…" | chunk 5132 |
| `/login/verification/` (props) | login-2fa | 5772 (Email2FA) | "Two Factor Authentication / Verify your access": code sent to email; retry 1 and 2 by email, then "Send code to mobile number"; tips about whitelisting @cargox.io / @cargox.digital | chunk 5772 |
| `/terms-and-conditions/` | terms-and-conditions | 9883 | Public special T&C text | chunk 9883 |
| `/upcoming-terms-and-conditions/` | upcoming-terms-and-conditions | 3592 | Upcoming T&C ("will come into effect on July 31st, 2025" appears in the tac chunk 4513) | chunk 3592, 4513 |
| `/account/terms-and-conditions` | account-terms-and-conditions | 4461 | Forced T&C acceptance after login: "User's Assurance of Authorization to Accept Obligations", Accept / Logout / Print | chunk 4461 |
| `/company-network-landing/:invite_id/` (meta `useSettingsIframeApp`) | company-network-landing | 5891 | Company-network invite landing, rendered by the settings iframe | chunk 5891 |
| `*` | not-found | 1270 | "404. Page not found / Return to CargoX platform" | chunk 1270 |

### 2.2 Base layout `path:""` (name `base`, chunk 6191 = `Base`) — envelope folders

The Base layout contains:
- Left nav: "Compose, Incoming, Inbox, Returned, Drafts, Sent, Archive" plus Balance/Units.
- AppSwitcher: "Envelopes – Send and receive documents", "Document Creator – Create and manage different types of documents", "Filings – Create and manage filings".
- `ComposeEnvelope` panel.
- `EnvelopeTransfersDrawer` ("Transferring envelopes").
- Attachment preview and properties panels, notifications, user dropdown, top-bar notifications, Intercom messenger, help-video floater.

| Path | Name | Chunk (component) | What it shows / does |
|---|---|---|---|
| `envelopes/inbox` | inbox | 5807 (Inbox) | Received, delivered, not-archived envelopes. Sort by received date or company A→Z/Z→A; date filter; search by document tags / eBL tags. Simple/Detailed view; No/Vertical/Horizontal split. Envelope thread "cards" (`/api/v3/ebl/{id}/cards/`). Bulk select with "Apply to N envelope: **eBL action** / New draft / Archive". Bulk eBL actions (see §4.8). "Add sender to contacts". Status labels: Received, Archived, Accepted, Accomplished, Sending, Waiting for recipient to accept, Delivered, Undelivered, Rejected, Opened. HMM "continue on carrier website" notices |
| `envelopes/drafts` | drafts | 7859 (Drafts) | Outgoing drafts, sorted by created date. Bulk Transfer / Seal / Unseal / Delete; "Other actions → Set recipient / Set message / Clear message" (PopupBulkUpdateEnvelope, chunk 1067). "Data agreement" popup (Egypt eBL data consent). Errors: "Same eBL selected multiple times…", "Envelopes with the same ACID number selected multiple times…", "All selected envelopes need to be of the same type" |
| `envelopes/returned` | returned | 1285 (Returned) | Incoming-type envelopes with `delivery_status=failed_to_deliver`, i.e. transfers that bounced back to the sender (rejected pay-to-collect, failed on-chain transaction, cancelled escrow). Download all as ZIP/PDF |
| `envelopes/incoming` | incoming | 9567 (Incoming) | Pay-to-collect envelopes waiting for acceptance. "Accept incoming envelope – To accept this incoming envelope your credit amount will be deducted by %{amount} 𝕌". "Reject incoming envelope – … transferred back to the original sender … Add message or reason for rejection". "Not Enough Units (𝕌) … Top up units". Documents can only be viewed after acceptance |
| `envelopes/sent` | sent | 7845 (Sent) | Sent, not-archived outgoing envelopes: Sending / Waiting for recipient to accept. Transaction-progress popup ("Waiting for blockchain confirmation", tx hash, "Check blockchain transaction status" via `etherscan_link`). WaitingToAcceptPopup for pay-to-collect. "Re-send the envelope with the same ACID…" (Refile). Bulk Archive |
| `envelopes/archive` | archive | 2614 (Archive) | Archived envelopes (incoming and outgoing); bulk Unarchive |
| `account` | account | 9629 (Account + settings iframe host) | Container for all account pages; hosts `#settings-app-iframe` |
| `help` | help | 6356 (Help) | Help Center links, Contact support, Live chat (Intercom), Release notes / "What's new" (changelog), eBL help articles, HMM restricted articles |

### 2.3 `account/*` subtree

"Iframe" means `meta.useSettingsIframeApp`: the route renders `settings.cargox.digital` in an iframe instead of a local component. "Role" means `meta.requiredRole`.

| Path | Name | Chunk | Guard / meta | Screen |
|---|---|---|---|---|
| `account/company` | company | 4578 (MyCompany) | — | Tabs: Company Details / Company Security / Company Network |
| `…/company/details` | company-details | 4109, 4053 | — | Company details form: name(+latin), branch, address(+latin), ZIP, city, country, national company registration number (country-specific validation texts), phone, website, VAT, DUNS, LEI, EORI. "Company Ethereum (ETH) address – Reveal ETH address". Changes go through review ("All company details changes need to be reviewed…"). Integrations: Abu Dhabi Customs CRN connect, UAE MPCI connect, **TradeGo (DCSA platform connection)**, Morocco Customs Verification |
| `…/company/security` | company-security | iframe | admin only (guard) | IP whitelist, approved domains, additional login security (NONE / APPROVED_DOMAINS / THIRD_PARTY_LOGIN), advanced password policy, idle session timeout, force logout |
| `…/company/network/:path*/` | company-network | iframe | — | Company network (parent/child companies) |
| `…/company/merge` | company-merge | iframe | — | Duplicate-company merge |
| `…/company/get-verified` (alias `verification`) | get-verified | 633 | — | Company verification: 3rd-party (D&B), VIES VAT, bank verification, carrier (HMM, YM). "You will be charged %{amount} 𝕌… Only regular units" |
| `…/company/rules-and-filters` | rules-and-filters | 1000 | role `rules_manager` | Workflow rules (events → actions: email, email everyone, webhook) |
| `…/company/contacts` → `contacts-list` | contacts | 2578 → 6936 | role `contacts_manager` | Contacts (types: My contact / Network / Shared), notes, delete, "Company Ethereum (ETH) address" |
| `…/contacts/external-contacts` | external-contacts-list | 8957 | `contacts_manager` | External contacts: companies outside CargoX that can receive eBLs via providers (TradeTrust, EST, Finastra, TradeGO, cary) |
| `…/contacts/sent-invitations` | contacts-sent-invitations | 9324 | `contacts_manager` | Invitation list; statuses Accepted / Accepted via another user / Pending / Rejected; referral "FREE UNITS" |
| `…/contacts/received-invitations` | contacts-received-invitations | 8595 | `contacts_manager` | Received invitations: accept/reject |
| `…/company/users` → `users-list` | users | 4150 (tabs: Users, System users, Connected applications, Audit log) | — | — |
| `…/users/system` | system-users-list | …,4219 | — | System users (API/integration users): Blockchain ID, Permissions (Administrator (all) / Limited) |
| `…/users/apps` | connected-apps | 3103 | — | OAuth-connected 3rd-party apps: revoke access; shows grants (can add/authenticate as/edit/list users, view company details) |
| `…/users/audit-log` | audit-log | 9205 | — | Company audit log (categories and types, §4.13); "Full audit log visibility is only available in paid plans" |
| `…/users/:id/:tab_location`, `…/users/:id`, `…/users` | users-list-id-tab, users-list-id, users-list | 8853 + 7758 + 5838 | — | Users table; Add/Edit user (PopupAddEditUser); permissions matrix (§4.11); sign-in history (time, method, IP, device, status); user blockchain keys (approve/disable); department; reset password |
| `…/company/billing` → `billing-invoices` | billing | 9628 (tabs Invoices / Pro-forma invoices / Price list) | — | — |
| `…/billing/proforma-invoices` | billing-proforma-invoices | 7145 | `accounting_manager`; iframe if FLAG `dali2757_addons` | Pro-forma invoices |
| `…/billing/invoices` | billing-invoices | 9254 | same | Invoices (statuses CANCELLED/COMPLETED/OVERDUE…) |
| `…/billing/units-history` | — | redirect → `billing-credits-history` | `accounting_manager` | Legacy redirect (the target route name is not defined in this router; inferred to be handled by the settings app) |
| `…/billing/pricelist` | billing-pricelist | 4786 | `accounting_manager` | Price list (§4.12) |
| `…/billing/details` | billing-details | 598, 9988 | `accounting_manager` | Billing details form |
| `…/billing/:path*` | — | iframe if `dali2757_addons` | `accounting_manager` | Catch-all for the settings app |
| `…/company/buy-units` → `choose-amount` | buy-units | 1208 | — | Buy Units wizard: Choose amount → Payment & Billing → Review → Completed |
| `…/buy-units/choose-amount` | buy-credits-choose-amount | 6662 | `accounting_manager` | Slider: min/max units (`MIN_UNITS_BANK_TRANSFER=15`, `MIN_UNITS_CREDIT_CARD=25`, `MAX_UNITS=150000`); promotional bonus; bank-fee warning |
| `…/buy-units/payment-and-billing` | buy-credits-payment-and-billing | 598, 4240 | `accounting_manager` | Payment method: bank_transfer / credit_card (Adyen) / paypal / freight_pay. "Credit card and Freight Pay payments are only available for companies that have completed verification or have an active MPCI connection"; "Freight Pay … only … USD" |
| `…/buy-units/review` | buy-credits-review | 1398 | `accounting_manager` | Review table (units, promo units, subtotal, service fee, VAT, total). **Amount in words from `/api/number2words/?number=&currency=`**; bank beneficiary details |
| `…/buy-units/completed` | buy-credits-completed | 6750 | — | Bank-transfer instructions (SEPA/SWIFT, SHA option, payment reference) |
| `…/buy-units/cc-completed` | buy-credits