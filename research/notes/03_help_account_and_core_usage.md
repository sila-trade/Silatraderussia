# 03 — CargoX Platform: account, administration, core usage and eBL (functional spec from the help centre)

Research date: 2026-09-30. Scope: I read all 90 help-centre articles in `groups/help_1_start_profile.txt` (45) and `groups/help_2_using_ebl.txt` (45) in full. The assigned articles left gaps on delegations, statistics, key loss, verification failure, unit purchase, DPA and merge rejection. For those I also read 29 help articles from other groups in full; they are tagged `[h+:…]`. The public help centre does not describe how eBLs work in detail (endorsement, switch to paper, telex, DCSA). For that I pulled enums and UI strings from the public client bundle of the main app. Everything taken from the bundle is marked **(bundle-derived)**. Everything I concluded rather than read is marked **(inferred)**.

The goal is a user-level functional specification of the CargoX Platform (https://cargox.digital) complete enough to design a Kuwaiti equivalent from.

---

## 0. Source key

Paths are relative to `/home/user/CargoX/research/corpus/`.

| Tag | Source |
|---|---|
| `[h:NNNNNN]` | Assigned help article `help/cargox.help__en__articles__NNNNNN-*.md` = `https://cargox.help/en/articles/NNNNNN`. Read in full. |
| `[h+:NNNNNN]` | Supplementary help article outside my groups, same path pattern. Read in full: 398320, 398323, 398324, 398327, 398328, 398330, 398406, 398407, 398436, 398446, 398465, 398469, 398476, 398477, 398479, 398481, 398482, 398483, 398484, 398485, 398487, 398488, 398489, 398490, 398491, 398492, 398497, 422531, 517507. |
| `[coll:…]` | Help-centre collection index pages `help/cargox.help__en__collections__*.md`. |
| `[bundle:Lnnnn]` | `bundles/documents-app/app.d1a54b45.js.pretty`, line nnnn. This is the cargox.digital main app, a Vue 2 SPA (v1.288.0 per INDEX.md). |
| `[bundle-str]` | UI string found by grep in `bundles/documents-app/app.d1a54b45.js`. It is a user-facing English i18n string. |
| `[gated]` | Help articles linked from public articles that returned **HTTP 401** live on 2026-09-30. CargoX shows these only to logged-in users of companies with a connected carrier portal: 398363 (transfer possession), 398365 (request surrender for delivery), 398366 (request surrender for amendment), 398367 (switch eBL to paper), 398368 (unknown title), 398369 (eBL bulk actions). 398364, 398370 and 398371 return 404. |

### 0.1 Articles read (assigned groups) with their "last updated" stamps

Stamps as shown on the page at download time. "Updated today/this week" means around 2026-09-30.

| ID | Title | Stamp |
|---|---|---|
| 398263 | What is CargoX? | 2025-09-19 |
| 398265 | How to set up your company profile on CargoX Platform? | "Updated this week" |
| 398266 | Get to know the CargoX Platform | 2025-10-17 |
| 398267 | How to get in contact with CargoX support | 2025-12-22 |
| 398268 | Quick start guide – what you need to do as an exporter? | 2025-09-22 |
| 398269 | How to set up your user account | 2025-09-19 |
| 398271 | Sign in to the CargoX Platform | 2026-02-04 |
| 398272 | Your personal details | 2026-01-16 |
| 398273 | Your personal digital signature (blockchain key) | 2025-09-19 |
| 398274 | Privacy and security | 2025-09-19 |
| 398275 | Notifications | 2026-01-30 |
| 398277 | Preferences | 2025-09-29 |
| 398278 | Reset your password | 2025-09-19 |
| 398279 | Why do you need a blockchain key? | 2025-09-19 |
| 398280 | Blockchain key types | 2025-09-25 |
| 398281 | Add a blockchain key to your account | 2025-11-26 |
| 398283 | Get your blockchain key ready to digitally sign the action | 2026-02-05 |
| 398284 | Approve (or disable) a blockchain key as administrator | 2025-11-26 |
| 398287 | Your company details | 2026-03-16 |
| 398288 | How to change your company details? | 2025-09-19 |
| 398290 | Company verification for Egypt ACI | "Updated today" |
| 398291 | Managing users | 2026-04-02 |
| 398292 | Adding new users | 2026-01-13 |
| 398293 | How to delete a user? | 2025-10-15 |
| 398294 | Platform users audit log | 2025-09-19 |
| 398296 | Custom access control for company users | 2025-11-19 |
| 398297 | VAT verification/Tax settings (only for EU countries) | 2025-09-19 |
| 398298 | Multiple VAT numbers (only for EU countries) | 2025-09-19 |
| 398299 | Company network | 2026-08-10 |
| 398301 | Managing duplicate company merges | 2026-08-10 |
| 398302 | Inactive company accounts – automatic removal of units | 2025-09-19 |
| 398303 | How to connect with other companies – send an invite | 2026-03-06 |
| 398304 | How to manage received invitations | 2026-03-06 |
| 398305 | How to remove a company from your contacts | 2025-09-22 |
| 398306 | Private notes for your contacts | 2025-09-22 |
| 398308 | Overview of subscription plans: Basic vs. Standard | 2025-09-22 |
| 398309 | Upgrading or downgrading your subscription plan | 2025-12-19 |
| 398310 | Adding users during an ongoing billing period | 2025-09-22 |
| 398311 | Subscription pricing | 2025-09-02 |
| 398313 | Managing user access: deactivation and activation | 2025-09-19 |
| 398314 | Approved IP addresses | 2025-09-22 |
| 398315 | Additional login security | 2025-09-19 |
| 398316 | Force strong password | 2025-09-19 |
| 398317 | Idle session timeout | 2025-09-19 |
| 398319 | Log out all users | 2025-09-19 |
| 398321 | CargoX pricing policy | 2026-08-10 |
| 398322 | Price list | 2025-09-19 |
| 398329 | Document types and blockchain support | 2025-09-22 |
| 398331 | Envelope and document details | 2026-07-13 |
| 398332 | Create and seal a new standard envelope | 2026-07-13 |
| 398334 | Envelope transfer process | 2026-07-13 |
| 398335 | How to accept/reject an envelope with pay to collect | 2026-07-13 |
| 398336 | How to forward the envelope | 2026-07-13 |
| 398337 | How to release cargo | 2026-07-13 |
| 398338 | How to return a standard envelope to the sender | 2026-07-13 |
| 398339 | How to amend a document once the envelope is sent | 2026-07-13 |
| 398340 | How to destroy a document | 2026-07-13 |
| 398342 | How to delete a draft envelope | 2025-09-19 |
| 398343 | How to archive an envelope | 2025-10-24 |
| 398344 | Document audit log | 2025-09-19 |
| 398345 | What if an envelope fails to send | 2025-09-19 |
| 398346 | Search | 2026-01-13 |
| 398348 | Tags | 2025-09-22 |
| 398349 | Rules and filters | 2025-09-19 |
| 398350 | API integration | 2025-09-02 |
| 398351 | How to perform bulk actions on envelopes (Standard and Egypt ACI) | 2025-09-22 |
| 398352 | Non-negotiable eBL document workflow | 2026-07-13 |
| 418379 | A step-by-step guide from requesting to surrendering the eBL | 2026-07-13 |
| 821253 / 821252 / 821254 | Evergreen Shipper / Consignee / Freight-forwarder onboarding | "over 2 weeks ago" / "yesterday" |
| 398355 / 398356 / 398357 | HMM Shipper / Consignee / Freight-forwarder onboarding | 2026-07-13 / "over 3 weeks ago" / 2026-07-13 |
| 398359 | Benefits of eBL compared to paper B/L | 2026-07-13 |
| 398360 | Implementation of eBL on the CargoX Platform | 2026-07-13 |
| 398362 | Security and tracking of eBL | 2026-07-13 |
| 398372 | eBL pricing | 2026-07-13 |
| 398373 | Standard-compliant electronic FIATA Bill of Lading | 2026-07-13 |
| 398374 | How to copy/duplicate an existing document (eFBL example) | 2025-09-19 |
| 398376–398387 | eBL FAQ (10 articles: benefits, legal recognition, costs, ERP, interoperability, privacy, tracking, storage, hard copy, banks) | 2025-09-02 … 2026-07-13 |

Many articles carry 2025-09-19 or 2025-09-22, and many internal links still point to old Zendesk URLs (`cargox.help/hc/en-us/articles/…`, `…/sections/…`). **(inferred)** The help centre was bulk-migrated from Zendesk to Intercom around 2025-09-19, so an old stamp does not mean the content was reviewed recently.

---

## 1. Platform map (apps, navigation, screens)

### 1.1 Applications and URLs mentioned in help

| App / page | URL or path | Evidence |
|---|---|---|
| Main platform (the "Envelopes" app) | `https://cargox.digital` | [h:398265], [h:398271] |
| Company registration | `https://cargox.digital/create-an-account` ("I want to register a new company") | [h:398265] |
| Login | `https://cargox.digital/login` | [h:398373] |
| Filings app (ACI, MPCI) | Reached through the App Switcher | [h:398266] |
| Preferences | `/account/personal/preferences` | [h:398334] |
| Company details | `/account/company/details` | [h+:398481] |
| Contacts | `/account/company/contacts/` | [h:398304] |
| Company network settings | `/account/company/network` | [h:398299] |
| Subscriptions | `/account/general/subscriptions`, `/account/general/subscriptions/subscriptions-overview` | [h:398291], [h:398294] |
| In-app price list | `/account/company/billing/pricelist` | [h:398372] |
| Public price list PDF | `https://cargox.io/static/files/CargoX-Price-List.pdf` | [h:398322] |
| Developer docs | `https://developer.cargox.digital` | [h:398350], [h:398379] |

### 1.2 Main screen, the 15 numbered elements [h:398266]

| # | Element | Behaviour |
|---|---|---|
| 1 | **Menu list (folders)** | **Inbox** holds envelopes whose documents you currently own; you can act on all of them. **Drafts** holds envelopes in progress. **Sent** holds envelopes sent to connected companies, and to NAFEZA for Egypt ACI. **Archive** holds finished items. **Incoming** appears only when a pending incoming envelope needs manual acceptance and payment (pay-to-collect). **Returned** holds envelopes and documents that were not delivered. |
| 2 | **Compose** | Starts a new envelope: several documents, a message, and optionally transfer of ownership. |
| 3 | Envelope list | Centre pane for the selected folder, which is highlighted blue. Click an envelope for details. |
| 4 | Envelope | "Similar to an email message": a message field plus documents. |
| 5 | Document | Round icon inside the envelope. Click it for document details. |
| 6 | **Search** | Keyword search plus tag filters (Sender, Document type, ACID number, …). Also searches inside unstructured PDF content. |
| 7 | Shortcuts | Frequently used settings. |
| 8 | **Help** (blue icon) | Help Center, release notes, support email, live chat. |
| 9 | **Account balance** | Units (𝕌) available. Click for a detailed summary and a **Buy units** button [h+:398320]. |
| 10 | **Subscriptions** | Plan, billing information, status, upgrade. |
| 11 | **Notifications** (bell) | A red circle shows the unread count. Notifications are interactive and deep-link to the relevant action. |
| 12 | **Settings** (gear ⚙) | See 1.3. |
| 13 | **App Switcher** | Switches between the Envelopes and Filings apps (ACI, MPCI). |
| 14 | User and company details | Avatar (initials by default, or an uploaded photo). Shortcut to the company profile. |
| 15 | Workspace customization | Envelope and document view, and sort order in the folder view. |

### 1.3 Settings (gear ⚙) menu structure

This is assembled from [h:398266] and the paths named in the individual articles.

| Section | Items |
|---|---|
| **Personal** | Personal details · Blockchain keys · Privacy and security · Notifications · Preferences |
| **Company** | Company details · Company verification · Platform users (tabs: user list, **Audit log**) · Contacts (tabs: **Contacts**, **Sent invitations**, **Received invitations**) · Delegations · Rules and filters · Company network (incl. **Network global settings**) · **Company Merge** (inferred: shown when a merge is in progress) · **Company Security** (sub-items: Approved IP addresses, Additional login security, Force strong password, Idle session timeout, Log out all users) |
| **Billing** | **Buy units** · pro-formas · **Invoices** (tabs: Pro-forma invoices, Invoices, Price list) · **Tax settings** (EU companies only) · **Statistics** |
| **General** | **Subscriptions** (tabs: **Available plans**, **Plan overview**) · Terms and conditions · Finance and insurance · Sign out |

The sources disagree on where Tax settings lives. [h:398266] puts it under Billing. [h:398297] says it is a menu called **Tax settings** that appears after clicking the gear.

---

## 2. Onboarding

### 2.1 Company registration (self-service, free) [h:398265]

Rules:
- Registration is done **once per company** and takes a few minutes. If the company already has an account, coworkers create a user for you; users cannot self-join an existing company [h:398265], [h:398269].
- **Each company may have only one CargoX account.** Branch offices are the only exception, and they must fill the **"Branch office"** field. Duplicates are merged (see 4.8) [h+:398481].
- Free plan: up to 10 users. Standard plan: unlimited users [h:398265].

| Step | Screen / action | Details |
|---|---|---|
| 1 | Visit `cargox.digital` → **I want to register a new company** | |
| 2 | **Create a company** window | Enter company details. CargoX "highly recommends" the optional **DUNS, LEI and "LORI"** numbers to speed up verification. "LORI" is almost certainly a typo for EORI, since [h+:398487] explains DUNS/EORI/LEI. Tick the checkbox confirming you may share company details, then click green **Next**. |
| 3 | **Create user** | Personal details and sign-in credentials. Mandatory checkbox: agree to the **conditions and pricing policy**, then click green **Verify e-mail**. Optional checkboxes: newsletter, and "allow us to contact you regarding other services". The article says "three other checkboxes" but lists only two. |
| 4 | **Enter the verification code** | Code arrives by email. Paste it and click green **Complete registration**. |
| 5 | **Create your blockchain key** | **Optional at registration.** Can be done later, when signing is first needed. |

Carrier-assisted variant: when a shipper or forwarder connects from the **HMM portal**, registration is "simple" and **all company details from the HMM portal are pre-filled** in the CargoX form [h:398355], [h:398357].

Invitation variants: an invitee to a contact connection or a company network who is not yet registered gets an email with a direct registration link. After registering they are auto-joined to the network [h:398299], or they then accept the contact invite [h:398304].

Phone verification is not available during registration. The email must be verified first [h+:398491].

### 2.2 Activating an invited user account [h:398269]

1. An administrator creates the user (see 4.1). The user receives an email with an **Activate account** button.
2. The user sets a sign-in password, ticks agreement to the conditions and pricing policy, and clicks **Activate account**.
3. Creating a blockchain key is optional at this stage.

With third-party login enabled, new users still receive an activation email and must accept CargoX's Terms & Conditions [h:398315].

### 2.3 Sign-in [h:398271], [h:398315], [h+:398491]

| Method | Flow | Plan |
|---|---|---|
| **a) Username and password** | Enter email → green **Next** → password → green **Sign in**. | All |
| **b) Blockchain key** | Click **Sign in with my blockchain key** → **Choose file** (key file) → enter the key's encryption password → **Sign in**. **More options** allows signing in with any other supported key type. Signing in this way also unlocks the key for signing during the session [h:398283]. | All |
| **c) Third-party login (SSO)** | Enter email on the login page. The system detects whether the company uses Microsoft 365 or Google and redirects to that provider, then back to CargoX, logged in. Uses **OAuth 2.0**; enterprise credentials are never stored by CargoX. | Standard only; enabled by an admin (see 4.4) |

**Second factor, an email verification code** [h:398271]:
- After a) or b), a verification code is emailed. Enter it and click **Verify**.
- The code is needed **once per browser session**. It is asked again after sign-out, or on another browser or computer.
- **Re-send verification code**. Clicking it **twice** unlocks **Send code to mobile number**, which works only if a mobile number is in the user profile, in the format country code + number [h+:398491].
- Email subject: `[CargoX] Verification code: xxxxxx`. **(inferred)** The code is 6 characters. Troubleshooting advice is to whitelist `@cargox.io` and `@cargox.digital` [h+:398491].
- Not mentioned anywhere: an authenticator app (TOTP), passkeys or hardware keys. **(inferred)** The second factor is email OTP with SMS fallback only.

Other sign-in conditions:
- A deactivated user is shown their status on login, and is logged out immediately if currently signed in [h:398313].
- Company-level **Approved IP addresses** and **Approved domains** are enforced; admins are exempt (see 4.4).
- The **Idle session timeout** forces re-login (see 4.4).
- Supported browsers: Chrome, Firefox, Microsoft Edge, Safari [h+:398490].

### 2.4 Password reset and change [h:398278], [h:398274], [h:398291]

- **Forgot password?** link on the sign-in page → enter email → green **Reset password** → email with a green **Reset password** button → reset page: enter the new password twice → **Reset password** → sign in.
- **Change password** is under gear → Privacy and security → **Change password**. It requires the current and the new password.
- An admin can trigger a reset for another user: Platform users → user → **Privacy & Security** tab → **Reset**. The user gets an email link to pick a new password.
- Password rules: by default no complexity rule is stated. With **Force strong password** (Standard) the rules are 12+ characters, upper case, lower case, a digit and a special character (see 4.4).

### 2.5 Personal details [h:398272]

- Path: gear → **Personal details**.
- Checkboxes: subscribe to CargoX news; allow CargoX to contact you about other services.
- **Edit your details** covers first name, last name, email address, phone number, department/branch and position/title. You can also change or clear the avatar, which shows top right. Save with green **Save changes**.
- **Email change** (new as of Jan 2026): verification codes go to **both the current and the new address**. The change completes only when both are verified.
- Admins cannot change another user's email address: the field is "currently disabled" in Edit user [h:398291].

### 2.6 Company profile fields [h:398287]

Path: gear → **Company details**. Warning: name, address, ZIP, city, location, VAT number and national registration number must **match the official company registry**, and must be written in **ASCII / English-alphabet** characters.

| # | Field | Notes |
|---|---|---|
| 1 | Company name | Key data. Changing it resets verification. |
| 2 | Branch office | Optional. Needed for branch registrations [h+:398481]. |
| 3 | Status of verification | Read-only. |
| 4 | Address | Key data. |
| 5 | ZIP/Postal code + City | |
| 6 | Location | Country. |
| 7 | **CargoX ID number** | Unique ID assigned by CargoX at registration. Shared with Egyptian importers for ACID [h+:398479]. |
| 8 | **National company registration number** | Legal-entity identifier from the national registry. Key data. Bundle limits: `MIN_COMPANY_REGISTRATION_NUMBER_DIGITS = 2`, `MAX_COMPANY_REGISTRATION_NUMBER_LENGTH = 50` [bundle:L2388-2389] **(bundle-derived)**. |
| 9 | Company VAT number | Key data. |
| 10 | **Company Ethereum (ETH) address** | Click **Reveal ETH address**. Auto-assigned to every company at registration. **It has no associated private key.** Never use it for cryptocurrency; non-CargoX transfers to it are lost. |
| 11 | Website | |
| 12 | Phone number | |
| 13 | Company logo | PNG, JPG or GIF, set via the camera icon. Shown next to sent envelopes [h:398331]. |
| 14 | **Edit company details** button | Admin only. Also edits **DUNS, EORI, LEI**. |
| 15 | **Copy company details** button | Copies the key company information, for example to send to an Egyptian importer. |
| 16 | **Connect to UAE MPCI system** | For companies filing to UAE ports or serving UAE importers, exporters, lines or forwarders. Links the CargoX account to the UAE Maritime and Port Clearance Information (MPCI) system. **UAE companies** can also enter their **CRN** and **Connect to Abu Dhabi Customs** here (ADC filing service). |

The **billing email**, which receives pro-formas and invoices, is also changed under Company details [h+:398323].

DUNS is a 9-digit Dun & Bradstreet identifier. EORI is the EU customs economic-operator ID. LEI is the global Legal Entity Identifier. All three are optional but recommended [h+:398487].

### 2.7 Changing company details [h:398288], [h:398287]

1. gear → Company details → **Edit company details** (admin only).
2. Edit fields → **Submit changes**.
3. **Confirm**.
- Changes are **reviewed by CargoX staff before they apply**, to prevent spoofing and impersonation. The user is notified when review is resolved. The article says "most" changes need confirmation.
- Changing **name, address, national registration number or VAT number** of a verified company **resets its verification**.
- Re-verification after a reset: CargoX **does not charge the 15 𝕌 fee again**, but the company must supply an official government document matching the new details, in English or with a court-appointed translation, by email [h+:398477]. This conflicts with [h:398290] and [h:398287], which say to simply "restart the 3rd party verification step".

### 2.8 Company verification (KYB)

**Why:** "Certain actions are only available to verified companies." Evidence for which actions:
- **Egypt ACI filing.** Egyptian customs require verified exporters. Since **15 Feb 2022** the Egyptian Customs Authority (ECA) stops issuing ACID numbers to companies not verified on CargoX [h:398290], [h+:422531], [h+:398479].
- Acting as **headquarters** of a company network [h:398299].
- Being chosen as a **representative** in delegations [h+:398406].
- Paying by **credit card** or **PayCargo** requires bank verification [h+:398324], [h+:398327].

**Who:** only a user "with proper permission" can start it. The article does not name the permission; **(inferred)** it is Administrator access or Manage company finance.

**Process (two steps)** [h:398290], [h:398321]:

| Step | What happens | What is checked | Cost / timing |
|---|---|---|---|
| **1. Bank verification** | Buy units through gear → **Buy units**, paying by **bank wire** (see 4.11). CargoX matches the payer against the company details. | The payment must come **from the company's own bank account**. Payments from another group company or a trading partner are rejected, and this is the most common failure. All details must match [h+:398323]. | Any unit purchase; minimum 15 𝕌. SEPA takes up to 3 business days, SWIFT 5–7 [h:398268]. |
| **2. 3rd-party verification** | gear → **Company verification** → **Verify now**. | **Dun & Bradstreet** checks **company name, address, registration number, tax/VAT number**, which must "completely match" official records. | **15 𝕌 (= $15)**, taken from the units bought in step 1. Result "within a few seconds". Available only after step 1. |

Completion shows **two green checkmarks** on the Company verification screen.

EU companies are advised to verify their VAT number *before* buying units so that no VAT is charged [h:398290].

**Failure handling** [h+:398476]:
- **First failure:** fix the details through **Edit company details** and, once the change is active, press **Verify now** again.
- **Second failure:** supply an official government document showing company name, address, registration number and tax number (if applicable). Acceptable documents: certificate or official letter of incorporation, certificate of business registration, business licence, or a printout from the official registry. It must be in **English or translated by a court-appointed judicial translator (or notary)**. Send a clear PDF to support with the subject "Company verification for <company name>", or use chat.

**Country-specific rules found:**

| Country / group | Rule | Source |
|---|---|---|
| EU member states | VAT verification against **VIES** (free). Once verified, 0% VAT applies under reverse charge (Art. 44 Directive 2006/112/EC). They may pay in EUR or USD, with **+3% on EUR**. They can add extra VAT numbers from other member states. | [h:398297], [h:398298], [h+:398323] |
| **Slovenia** | "Slovenian companies always pay VAT" on unit purchases. CargoX is Slovenian. | [h+:398323] |
| Non-EU | Payments in **USD only**. | [h+:398323] |
| **Syria, Sudan** (list "not exclusive") | Cannot pass bank verification because they lack international banking. Since **13 Oct 2021**: register → the exporter gives its CargoX ID and documents to its **Egyptian importer**, who presents them to ECA via NAFEZA (contact `ACI.CAMPAIGN@MTS-EGY.COM`) → ECA approves and sends CargoX a list → CargoX grants a **special verified status** → the exporter funds its account from any source (card preferred) → a one-time **15 𝕌 fee** is deducted. | [h+:398436] |
| UAE | Company details can hold the **CRN**, **Connect to Abu Dhabi Customs** and **Connect to UAE MPCI system**. Verification specifics for UAE are not described in these articles. | [h:398287] |

**Paid help:** CargoX's professional services team can handle company verification for a surcharge [h:398321].

### 2.9 EU VAT / Tax settings [h:398297], [h:398298]

- Only a permitted user can start it. gear → **Tax settings** shows the VAT number (from company details), the TAX location (country) and the country's VAT rate.
- Green **Verify now** checks the number against **VIES** free of charge. After a short time the status updates. **Success:** VAT rate shown as **0%**, no VAT on unit purchases. **Failure:** the national VAT rate is charged, and CargoX notes the customer can reclaim it as input VAT. Help article 398475 covers next steps.
- **Multiple VAT numbers.** The primary VAT must be verified first. Then **Add VAT number**, entered as a country code plus digits with no spaces (for example `FR123456789`), pick the location → **Add**. Each number is verified like the primary. Unlimited. These numbers are **referenced to NAFEZA** when the Egyptian importer requests an ACID.
- The VAT rate cannot be changed after a payment has completed [h+:398323].

### 2.10 Exporter quick start for Egypt ACI [h:398268]

This is CargoX's own ordered onboarding checklist and shows the intended funnel:
1. Register the company. The blockchain key is optional at this point.
2. Add coworkers and connect with other companies. Connecting is **not required for ACI filing**, and documents can only be exchanged with connected companies.
3. Buy units: gear → **Buy units** → pro-forma → bank wire (help article 398461 explains how many units to buy).
4. Get 3rd-party verified.
5. Share company information with the Egyptian importer and wait for the ACI (ACID) notification in the Inbox.
6. Compose and send the ACI envelope.

---

## 3. Blockchain keys (personal digital signatures)

### 3.1 Why keys are needed [h:398279], [h:398362]

A blockchain key is the user's **personal digital signature**. You need an **active** key, plus the right permission, to:
- **send documents in envelopes**, meaning transfer, which is the blockchain transaction;
- **finalize documents**: release or accomplish, or destroy;
- **approve or disable blockchain keys** of other users.

The following are also signed, from the individual flows: bulk transfer (**Sign and Transfer**) [h:398351]; eBL surrender, endorsement and switch to paper (bundle strings "Sign and Surrender document for delivery", "Sign endorsement") **(bundle-derived)**.

Custody model: "**CargoX can never obtain access to the users' private keys** … cannot sign, transfer, or authorise a document on a user's behalf" [h:398362], [h:398381]. CargoX **cannot restore** lost keys [h+:398488].

Users may register **several keys** and use them independently [h:398273], [h:398279].

Never share key files or passwords, not even with CargoX. **One account and one key per person** [h+:398483].

### 3.2 Key types [h:398280], [h:398271]

| Type | Form | Notes |
|---|---|---|
| **Blockchain key file** | Encrypted file plus encryption password | Default for new users. Default filename: `CargoX – Blockchain key – <First Last> – 0x<public address>.json` [h+:398488]. |
| **Blockchain key text** | Key text plus encryption password | For users who cannot download files. The text is **521 characters**, with no spaces or line breaks [h+:398488]. |
| **MetaMask** | Browser wallet | "Less used". |
| **Private key** | Raw private key | "Less used". |

Encryption password: **at least 8 characters**. Letters, numbers and special characters are recommended, and it should differ from the sign-in password [h+:398488].

### 3.3 Creating or adding a key [h:398281]

Adding a key is a one-time setup; afterwards the key is only used to confirm transactions.

| Step | Action |
|---|---|
| 1 | Entry points: **(a)** gear → **Blockchain keys** → grey **Add new blockchain key**; **(b)** when an action first needs signing, the prompt offers **Create blockchain key**. |
| 2 | **Create password**: enter it twice → **Next**. To use an existing key type instead, click **I already have a blockchain key**, choose the type and follow the on-screen steps. |
| 3 | **Download** the generated key file and store it safely. Tick the confirmation → **Next**. If downloading is impossible, use **I am unable to download files** → green **Copy to clipboard**, and paste the text into a saved file. |
| 4 | **Prepare**: **Choose file** (or paste the text) and enter the password → green **Prepare and add blockchain key**. This round-trip proves the user can use the backup. |
| 5 | **Add**: after a few seconds a confirmation appears. |

**Approval rule:** only the **first key under a newly created company** is auto-approved, "by CargoX". Every other key, including a second key for the first user, must be **approved** by a user with an **active key and Blockchain key management permission**. All such users get a **platform notification and an email**. The key owner gets an email when the key is activated [h:398281], [h:398284].

### 3.4 Blockchain keys page [h:398273]

gear → **Blockchain keys** lists each key with: (1) public address; (2) key type; (3) date added; (4) status, for example **Pending approval** or green **Active**, which means authorised to sign on the company's behalf. Actions: (5) **Add new blockchain key**; (6) **Approve** your own newly added keys. **(inferred)** Approving your own key still requires the Blockchain key management permission.

### 3.5 Approving or disabling a key as administrator [h:398284]

1. From the email ("New blockchain key needs to be approved"), click **Approve new blockchain key** and sign in. Alternative: gear → **Platform users** → open the user → **Privacy & Security** tab.
2. Click green **Approve** next to the key. **Disable** deactivates a key; the key stays listed and can be approved again later.
3. Review the key details → green **Next**.
4. Sign with your own key (see 3.6).
5. The user gets an automated email on activation or deactivation.

### 3.6 How signing works for users [h:398283]

1. If the user holds several keys, pick the one to sign with.
2. Depending on key type, **Choose file** for a key file, or paste the key text. **USE BLOCKCHAIN KEY TEXT** switches to text input. The platform auto-offers text input if it detects the user never downloaded a file at registration.
3. Enter the encryption password → green **Prepare your blockchain key**. The action is signed and executed.
- **Session caching:** if the key was already used in the active session, or the user signed in with it, this step is skipped. The bundle has the string "Your blockchain key is unlocked and it will be used to surrender the eBL document for delivery" **(bundle-derived)**.

### 3.7 Lost key or forgotten password [h+:398488], [h+:398489]

- Look for the `.json` file (usually in Downloads or Desktop) or the saved 521-character text, and try to remember the password.
- If it is unrecoverable: **add a new key** (3.3), making a backup this time, and ask a coworker with an active key and permission to **approve** it.
- If you were **the only person in the company with an active key**, CargoX support can activate the new key. Email support **from the email registered to your account** (or use chat) with the new key's **public address** (0x…), the **company name** as registered, and the company's **CargoX ID**. CargoX reviews, approves, and the user receives an email.
- **(inferred)** Nothing moves between keys. Documents are held by the company, not the key, so replacing a key causes no loss of documents. The help does not state this explicitly.

### 3.8 Related key controls

- **Delegating eBL signing:** gear → Privacy and security → toggle **"Allow other users to sign Electronic Bills of Lading in my name"**, then select users. It can be revoked at any time [h:398274]. The bundle string is identical, and there is an eBL party type `SIGNATORY` [bundle:L2434] **(bundle-derived)**.
- **Deleting a user** requires disabling all their active keys first, and the admin needs their own active key to do that [h:398293].
- **Company ETH address:** an auto-assigned public address with **no private key** [h:398287]. **(inferred)** It is the company's on-chain identity, which user keys sign for.

---

## 4. Company administration

### 4.1 Platform users [h:398291], [h:398292], [h:398293], [h:398313], [h:398310]

**List view** (gear → **Platform users**) shows username, email, phone number, most recent sign-in, permissions and status. Clicking a user opens **two tabs**:

| Tab | Contents and actions |
|---|---|
| **Personal details** | Grey **Edit user**: profile image (change or clear), first name, last name, email (*disabled*), **Department/Branch** (pick from company list, or **Add new department**), Position/Title → green **Next** → permissions → green **Save changes**. |
| **Privacy & Security** | **Reset** password (sends an email link) · list of the user's key public addresses with **Approve** / **Disable** · user's **Sign-in history** · user's **App permissions** · **Delete user**. |

Also on the user: **Deactivate** / **Activate** (Standard plan).

**Add user flow** (admin only): gear → Platform users → green **Add user** → fill in user info (some fields optional) and tick the checkbox → **Next** → **select permissions** (a **select all** button is offered; choosing **Administrator access** auto-selects everything; Standard plan only) → **Add user**. The user receives an activation email (2.2) and can start at once. After they add a key, an admin must still approve it.

**Departments** make **per-department unit spending reports** possible in Statistics [h:398292], [h+:398328].

**Delete user flow:**
1. Disable all active keys: user → Privacy & Security → **Disable** → review → **Next** → sign.
2. **Delete user** → confirm **Delete**.

The deleted user's **licence stays active until the end of the billing period, with no refund**. A new user can take the seat [h:398308].

**Deactivate / activate** (Standard only):
- Platform users → user → **Deactivate** → confirm **Deactivate**. This suspends access while **preserving data and subscription**. The user is logged out immediately and sees a notice on login. It is recorded in the audit log.
- **You cannot deactivate yourself, and at least one administrator must stay active.**
- Reactivate with **Activate** → confirm. The user is notified.

**User limits and licences:**
- Basic/Free: **max 10 users**. Companies that had more than 10 before subscriptions were introduced keep them, but cannot add more [h:398310].
- Standard: unlimited, **billed per user**. Each new user **auto-creates a licence with a prorated charge** for the rest of the period.
- If the prorated charge fails: on **monthly** plans it is added to the next cycle; on **yearly** plans it must be settled **within 15 days** [h:398310].
- Child company in a network with a Standard HQ: additional users are **billed to HQ** [h:398310].
- Users cannot exceed purchased subscriptions, since one subscription equals one user [h:398308].

Recommended structure: one account per person, for accountability [h:398292], [h+:398483]. **All users see all company documents** [h+:398482].

### 4.2 Roles and permissions (custom access control) [h:398296], [h:398291], [h+:398482]

- Granular permissions require the **Standard plan**. On **Basic**, "all users are set as Administrators by default" [h:398291].
- The **first registering user** gets every permission and is the administrator. Granting **all** permissions to a user also makes them an administrator [h:398296].
- A user **without send permissions** still has **read-only access to all folders and can download any document**, and nothing else [h:398296].

| Group | Permission | What it allows |
|---|---|---|
| 1. Standard envelope | **Create standard envelopes and upload documents** | Create a standard envelope, upload or attach from Inbox, **seal** and choose the recipient. **Cannot transfer.** |
| | **Transfer standard envelopes** | Transfer; plus advanced functions: **accomplish / release cargo, destroy documents, clear history**, etc. |
| 2. ACI envelope | **Create ACI envelopes and upload documents** | Create, upload, attach, seal. Cannot transfer. |
| | **Transfer ACI envelopes** | Transfer ACI envelopes. |
| 3. Company | **Administrator access** | Add and remove users, manage permissions, update company details. Automatically holds all other permissions. |
| | **Blockchain key management** | Activate and deactivate users' keys. |
| | **Legal representative** | Authority to represent the company and accept the CargoX Terms and Conditions, which bind the company. |
| | **Manage company finance** | Buy units, view the company balance. |
| | **Manage company network** | Invite companies to the network and change network settings. |
| 4. Contacts | **Connect with other companies** | Send and accept invitations to connect. |
| 5. Rules | **Manage workflow rules** | Manage event-triggered rules, for example "envelope received". |
| 6. Delegation | **Create delegated ACI envelopes and upload documents** | Create, upload, attach, seal delegated ACI envelopes. Cannot transfer. |
| | **Transfer delegated ACI envelopes** | Transfer delegated ACI envelopes. |
| 7. Document | **Manage documents** | In the documents application: **create, edit, archive, restore, duplicate** documents. **(inferred)** This refers to the separate Document creator / docs apps. |

The bundle also has a label **"Issue eBL"**, but used only as a dropdown action, not as a permission; eBL permissions are not documented [bundle:lazy-chunks/4555 L5597] **(bundle-derived)**. [h+:398482] summarises the possible "Limited access" roles as: view received documents only; prepare and upload without sending; or transfer.

### 4.3 Platform users audit log [h:398294]

- Path: gear → Platform users → **Audit log** tab.
- It records **every action by every company user**.
- Standard plan: full history. Without a subscription: **last 14 days only**. The header nonetheless says the feature is "only available with a Standard plan".
- Columns: **user**, **action**, **detailed description**, **time**.
- Tools: **filters ("Show actions")**, **search bar**, **date range**, **download as CSV or PDF**.
- Logged security events explicitly include user deactivation, approved IP changes, approved-domain changes, third-party login configuration, password-policy changes and timeout-setting changes [h:398313]–[h:398317].

### 4.4 Company security (all Standard-only) [h:398314]–[h:398319]

| Feature | Path | Behaviour and rules |
|---|---|---|
| **Approved IP addresses** | gear → Company Security → Approved IP addresses | Add a single IPv4/IPv6 address, or a range (start IP and end IP fields) → **Add IP address**. After that, regular users can log in only from listed IPs. **Admins can log in from any IP**, to avoid lockout. The list shows date added and who added each entry. Remove with the 🗑 icon → **Confirm**. An empty list means any IP is allowed. Best suited to static IPs. |
| **Additional login security** | gear → Company Security → Additional login security | Three mutually exclusive options. Default: *No additional security required*. |
| ↳ **Approved domains** ("Restrict login to approved domains only") | same | Type a domain (for example `example.com` or `sub.example.com`) and press **Enter**. Remove with ✖. Existing users on other domains get a **warning indicator**. **New user invitations from non-approved domains are blocked**, and the inviter is told why. **Admins can always log in.** No domains listed means all are allowed. |
| ↳ **Third-party login** ("Integrate with third-party workspace for login") | same | Choose **Login with Google** or **Login with Microsoft** → **Enable third-party login** → authenticate. Only **one workspace at a time**. Once enabled it is **mandatory for all company users**. An admin can disable it at any time. OAuth 2.0. |
| **Force strong password** | gear → Company Security → Force strong password | Toggle it on. Optionally tick **Force all users to change their next password on their next login**. Then **Enable**. Rules: ≥ **12 characters**, ≥1 upper case, ≥1 lower case, ≥1 number, ≥1 special character. Untoggle to disable. |
| **Idle session timeout** | gear → Company Security → Idle session timeout | Dropdown from **5 to 120 minutes**, or **Disabled**. Activity counted is mouse movement and clicks inside the CargoX tab; with several tabs open, the session is idle only when all are idle. The user is logged out with an explanation. **Applies to admins too.** |
| **Log out all users** | gear → Company Security → Log out all users | **Log out all users** → **Confirm**. All sessions end except the acting admin's. |

### 4.5 Contacts (company-to-company connections) [h:398303]–[h:398306]

Principle: "**You can only exchange documents with the companies you are connected with.**" There is **no global company directory**, for security and privacy reasons. Each company builds its own "verified chain of trust". Connected companies can exchange documents, **see each other's company details and public blockchain addresses**, but never private keys.

**Send an invite:**
1. **Contacts** → green **Invite new contact**.
2. Enter the email of a person at the other company. Use the email of an **existing CargoX user** of that company to avoid creating duplicate companies. **Send only one invitation per company.**
3. Add an optional message, which is sent with your contact details.
4. Green **Send invitation**.

Sent invites appear in the **Sent invitations** tab. If the invitee is not registered, they get a registration email first. A **Invite them now** shortcut exists inside Compose when the wanted recipient is not a contact [h:398332]. The "Connect with other companies" permission is required.

**Receive an invite:** the recipient gets an email and an in-app notification.
1. **Contacts** → **Received invitations** tab → review → green **Connect**.
2. Tick "I have checked the company details" → green **Connect**. The recipient is **responsible for verifying the sender** (contact name, address, email, phone) and should confirm out of band if in doubt.
3. Or grey **Reject invitation**, for scammers or fake companies.

On acceptance, **both see each other in Contacts**.

- **Remove:** Contacts → **Contacts** tab → company → grey **Delete contact** → red **Delete**.
- **Private notes:** Contacts → company → **Edit your note**. Visible only to your own company's users; used for handling instructions or the contact person.

### 4.6 Company network (headquarters and child companies) [h:398299]

Manages several companies under one parent. Members are a **headquarters** (inviter) and **child companies**.

Rules:
- **Only verified companies** can be headquarters.
- A child can belong to **only one** headquarters. A headquarters cannot be a child of another. The hierarchy is one level deep.
- Only HQ users with **Manage company network** permission can see and manage the network.
- HQ can **view child statistics** but **cannot edit child details or open their folders** (Inbox, Sent, Drafts…).
- HQ **can manage child company users**. Child admins are notified of every change to their users.
- **Subscription inheritance:** children inherit HQ's plan. A **Standard HQ pays for all child users**. If HQ is Free and a child is Standard, the child **loses Standard at the end of its period and cannot renew**.
- **Disconnecting** is not self-service; contact support.

Global settings (gear → Company network → **Network global settings**, adjustable later):
- **User management:** whether children may manage their own users, or only HQ may. CargoX adds a "Danger" note that letting children add users can create unforeseen costs for a subscribed HQ.
- **Contact sharing:** network members share contacts. Standard plan only.

Flow:
1. HQ sets the global settings.
2. HQ opens gear → Company network → **Invite new child company**.
3. HQ chooses a method. For an unregistered company, or a registered one that is not in contacts: **Invite by email** tab. For a registered company already in contacts: **Choose from existing contacts** tab → **Send invite**. The same one-invite-per-company rule applies.
4. The child receives an email → **Join the company network**.
5. The child reviews the network global settings → **Connect to network**. Without an account, the child registers and is auto-joined; with one, it signs in and is auto-joined. **Decline invite** rejects.

### 4.7 Delegations (principal and representative) [h+:398406], [h+:398407]

The **ACI-only** mechanism for one company to file on behalf of another. It is typical for freight forwarders.
- **Principal** = the exporter; the filing is sent **under the principal's name**. **Representative** = the company that prepares and sends the ACI envelope.
- One principal can have many representatives, and one representative many principals. **Two-level representation is not allowed**: no sub-delegation.
- Prerequisites: the companies are **connected contacts**, and the representative is a **verified** company.
- Setup:
  1. Principal: gear → **Delegations** → green **Invite representative** → choose the contact → choose **who pays** for ACI transfers (**Us** or **Representative**) → **Invite representative**.
  2. While pending, the principal can **Change payee** or **Resend request**.
  3. Representative: gear → Delegations → **Accept** or **Reject**. The principal is notified either way.
  4. Later, the representative can **Terminate**, and the principal can **Revoke delegations** or **Change payee**.
- The representative's admin can restrict delegated filing to specific users with the two delegation permissions in 4.2.
- Filing on someone's behalf: **Compose** → **Choose** Egypt ACI → the recipient (NAFEZA) is preset → enter the **ACID number**, which the principal supplies → under **Send envelope on behalf of** pick the principal → **Choose** → continue the normal ACI flow.
- Delegation statuses: `pending, active, rejected, revoked, terminated, pending_change`. Change-payee request statuses: `pending, accepted, rejected, canceled`. Audit actions: `CREATE, ACCEPT_DELEGATION_INVITATION, REJECT_DELEGATION_INVITATION, CHANGE_PAYEE_REQUEST/ACCEPT/REJECT/CANCEL, REVOKE, TERMINATE, RESEND` [bundle:L2350-2377] **(bundle-derived)**.

### 4.8 Duplicate company merges [h:398301], [h+:398484], [h+:398485]

- The platform **automatically detects duplicate company entries**. **A CargoX team member initiates the merge request.** All admins of every company in the duplicate group are notified by email and in-platform.
- **One company is the "main company"** and stays active. By default it is the one with the **highest verification status**. To request a different main company, contact support before confirming.
- **During a pending merge all companies in the group are locked**: no edits to their details.
- Where to act: the email link, or gear → **Company Merge** section.
- Review steps: confirm they really are the same legal entity, and that the main company is correct.
- Per-company statuses: **Waiting for company to respond**, **Accepted the merge**, **Rejected the merge**. Group statuses in the bundle: `open, sealed, merge_in_progress, merged` [bundle:L2427] **(bundle-derived)**.
- **Accept:** **Accept** → confirm **Accept**. The merge finalises once **one admin from each company** has accepted. Other admins' emails are shown obfuscated (`jo***@example.com`).
- **Reject:** **Reject** → a **reason is required and is visible to the other companies** → **Reject**. No merge happens.
- Result: one account remains. The others are removed and their data is **retained and consolidated into the main account**. Their users can sign in under the main company [h+:398485].
- Voluntary merge of your own duplicate: contact support [h+:398485], [h+:398481].

### 4.9 Account lifecycle: inactivity and deletion [h:398302], [h+:398485], [h+:398469]

- A company is **inactive** after **no activity for more than 3 years**, checked daily.
- After that: a **30-day grace period**. Email to all admins on **day 0**; a second email on **day 27** (3 days before the end); **after day 30 all remaining units are deleted**. A login by **any user** during the grace period resets the timer.
- CargoX states it is "**under no obligation to issue notifications**". Contrast: [h+:398485] promises "multiple warnings".
- **There is no need or self-service way to delete a company account**, because signing up and idling cost nothing [h+:398485].
- **Units are non-refundable** [h+:398469].

### 4.10 Subscriptions [h:398308]–[h:398311], [h+:517507]

Plans: **Basic** (also called "**Free**"; no cost) and **Standard** (paid, per user). Only admins can view or manage them.

| Feature | Basic / Free | Standard |
|---|---|---|
| Users | Up to 10 | Unlimited (per-user licence) |
| Support response time | "No guaranteed timeframe" | Priority support queue |
| Custom access control | ❌ | ✅ |
| Automatic document classification | ❌ (45-day free trial for new companies [h+:398330]) | ✅ |
| Managing user access (deactivate/activate) | ❌ | ✅ |
| Approved IP addresses | ❌ | ✅ |
| Additional login security (approved domains / SSO) | ❌ | ✅ |
| Force strong password | ❌ | ✅ |
| Idle session timeout | ❌ | ✅ |
| Log out all users | ❌ | ✅ |
| Platform users audit log | ❌ (14-day history per [h:398294]) | ✅ full |
| Contact sharing via company network | ❌ | ✅ |
| User management via company network | ❌ | ✅ |

Prices are **not in the help**; see the in-app `subscriptions-overview` [h:398311]. The bundle lists plan codes `FREE, FREE_VIP, FREE_LEGACY, BASIC, STANDARD, PROFESSIONAL, PREMIUM` and plan types `CORE, MPCI_PREPAID_FILINGS` [bundle:L2566-2577] **(bundle-derived)**, which suggests more tiers exist than the help shows.

Billing rules:
- Billing is **monthly** (full price) or **yearly** (**10% discount**).
- **Auto-renewal** is charged to the **most recently used credit card**. Renewal reminders go out **7 days** ahead for monthly and **30 days** ahead for yearly. Only licences in use are renewed; for example, 10 users falling to 9 renews 9.
- **Upgrades take effect immediately and start a new billing period.** Path: gear → Subscriptions → **Available plans** → **Choose** → Billed Monthly or Yearly → **Pay now** (this accepts the **CargoX Subscriptions Terms and Conditions**) → **Cards** → card number, expiry, CVV → black **Pay** → confirmation email with invoice.
- **Downgrades take effect at the end of the period, with no refund.** Schedule at least **one day before renewal**: Available plans → **Schedule** → red **Schedule downgrade**. Cancel it under **Plan overview** → **Cancel downgrade**.
- **Monthly → yearly** is immediate: a toggle on Available plans → **Change to yearly payment** → **Pay now**. The charge is prorated yearly minus the current month's payment.
- **Yearly → monthly** happens at the period end, loses the 10% discount, and gives no refund: toggle → **Schedule** → **Schedule downgrade**.
- **Non-card alternatives, yearly only, on request:** (1) deduct units from the balance; (2) bank wire against a manually issued pro-forma. On these, extra users **cannot be added mid-year unless seats were reserved in advance** [h+:517507].
- Admins receive email and platform alerts about subscription changes.

### 4.11 Units, billing and statistics [h:398321], [h:398322], [h+:398320], [h+:398323], [h+:398324], [h+:398327], [h+:398328], [h+:398465], [h+:398469]

- **Unit (𝕌) = US$1.** The platform is **pre-paid**. A 𝕌 sign on screen marks a payable action. The balance shows top right [h+:398320].
- **Pay-per-use:** "no hidden fees, no licences, no obligations". Company and user registration is free [h:398321]. Subscriptions are an add-on.

**Buying units** (gear → **Buy units** → choose amount → **Go to next step**):

| Method | Eligibility | Minimum | Fees | Flow |
|---|---|---|---|---|
| **Bank wire** | Everyone. **Mandatory for the first purchase**, because it is the bank-verification step. | **15 𝕌** | EU: EUR or USD, with **+3% on EUR**. Non-EU: USD only. **+$6 on every SWIFT transfer.** Use **SHA** charges, not OUR. | Choose bank transfer → **billing email** and **Additional information** (PO number) → **Continue to review** → **Complete purchase** → pro-forma auto-emailed and downloadable (Invoices → **Pro-forma invoices** tab) → pay **from the company's own account** quoting the pro-forma number as reference → units auto-credited, final invoice issued (Invoices → **Invoices** tab). SEPA ≤ 3 business days; SWIFT 5–7. Pro-formas and paid invoices cannot be changed. |
| **Credit/debit card** | Bank-verified companies, **and** shippers connected to a carrier portal for eBL | **25 𝕌** [h+:398465] | **4% service fee**. EUR +3% for EU. | … → **Redirect to payment portal** → card details → black **Pay** → units and invoice issued automatically. |
| **Freight-Pay (PayCargo)** | Bank-verified companies | — | **USD only** | … → **Continue** → **View pro-forma invoice** → tick the instructions (select CargoX as vendor, exact amount, payment reference in the description) → **Pay with Freight Pay** → create a PayCargo account and deposit → create and approve the transaction → units and invoice issued. |
| PayPal | **Not supported** | | | [h+:398465] |

- **VAT:** EU companies without a verified VAT number pay VAT. Slovenian companies always pay VAT. The rate cannot be changed after payment [h+:398323].
- Bundle constants: `MIN_UNITS_BANK_TRANSFER = 15`, `MIN_UNITS_CREDIT_CARD = 25`, `MIN_PROFORMA_INVOICE_UNITS = 15`, `MAX_UNITS = 150000` per purchase [bundle:L2381-2384] **(bundle-derived)**.
- **Price list:** Invoices menu → **Price list** tab, or the public PDF. It covers per-document-type prices, envelope prices and professional services on the last page [h:398322].
- **Statistics** (gear → **Statistics**):
  - Reports: **Overall** (top-ups and spending), **Envelopes** (all envelope and document types), **Documents** (all document transfers).
  - Pick a monthly report, then customise with **date range**, **filters** and **department**. **Email the report as CSV or PDF**. View detailed purchase and spending history.
  - **Maximum 6 months per report**; longer periods via support [h+:398328].
  - HQs can view child companies' statistics [h:398299].
- **Professional services** (paid from units after a quote): vendor registration; issuing invoices instead of pro-formas; manual invoice processing; **blue-ink signed and wet-stamped documents**; filling custom Word/Excel forms; company verification; "anything else by phone". Request by email with subject "Professional service" [h:398321].

### 4.12 Notifications, preferences, privacy and security

**Notifications** [h:398275], [h:398266]:
- The bell shows a red count of items not yet acted on. Clicking an entry deep-links to the relevant screen; for example a pending invitation opens Contacts. **View all** lists all past notifications.
- Listed triggers: document received; invitation to connect received; a company reacted to your invitation; units loaded; **ACID notification from NAFEZA**.
- Also mentioned elsewhere: new blockchain key to approve (platform and email); key activated or deactivated (email); child-company user changes; subscription changes and renewals; merge requests; company-details review results; delegation accept or reject.
- An automated email goes out for every received envelope by default. Rules & filters can change this [h:398331].
- **(inferred)** There is no per-user notification-preferences screen beyond Rules & filters; the "Notifications" settings item is the list page.

**Preferences** (gear → **Preferences**) [h:398277]:
1. **Compact layout mode**.
2. **Dark mode**.
3. **Skip transfer review step** — it is still shown when pay-to-collect is selectable [h:398334].
4. **Automatic document classification** (AI) for Egypt ACI and Standard envelopes.
5. **Language**. The bundle has translations including ar_EG, fr, nl, pt, sl, es and ko **(bundle-derived)**; the full list is not in the help.

**Privacy and security** (gear → **Privacy and security**) [h:398274], [h+:398497]:
1. **DPA (Data Processing Addendum)**, which is accepted via the Standard Contractual Clauses (SCC). **Sign DPA Agreement** → enter the **DPO name and surname** → **Save**. A personalised PDF, with company name and address and the **CargoX CEO's signature**, is delivered to the company **Inbox**. Later: **Download PDF**, or **Edit** to change the DPO, which also refreshes the company name and address.
2. **Allow other users to sign EBLs in my name**: toggle plus user selection, revocable.
3. **Change password**.
4. **Sign-in history**: timestamps, IP addresses, success or failure. Unknown IPs should be escalated to `support@cargox.io`.
5. **App permissions**: read-only view of your own permissions.

### 4.13 Support [h:398267], [h+:398490], [h+:398492]

- **English only; no telephone support.** CargoX "guarantees a response within **two business days**".
- Channels:
  - **Max**, an AI agent in the live-chat widget; type "human" for a person.
  - The chat widget (bottom left): submit a ticket, browse articles, live chat.
  - The Help Center, with Getting started and FAQ sections and search.
  - Email `support@cargox.io`.
  - Paid **professional services**.
- Bug reports: supported browser, cleared cookies, and for "Unknown error" an **F12 console screenshot sent as PDF** [h+:398490].
- ACI or NAFEZA process questions go to Egyptian customs / NAFEZA support, not CargoX [h+:398492].

---

## 5. Core usage: documents and envelopes

### 5.1 Concepts

- **Envelope:** like an email message. It has a **message** field, a **recipient** and **one or more documents**. It is the unit of sending and transfer [h:398266]. Envelope types offered by **Compose → Choose**: **Standard envelope**, **Egypt ACI envelope** (preset recipient NAFEZA; not returnable; sender always pays) [h:398321], [h:398338], and **eBL** envelopes (carrier eBLs). Filing envelopes (MPCI, ADC) sit in the Filings app [h:398331].
- **Document:** a file of any format (PDF, JPG, XLSX, …; "over 60 types of document formats" per [h:398263]) plus a **Document type** and metadata. **(inferred)** "60 types" probably means business document types, as in the price list, not file formats.
- **Blockchain support tiers** [h:398329]:

| Tier | What is on-chain | Transfer semantics | Finalisation | Icon |
|---|---|---|---|---|
| **Transfer of ownership** (proof of authenticity **and** proof of transfer). Example: B/L. | Authenticity plus the full transfer history | **Sending transfers ownership**: the sender keeps only a view copy. The document cannot be changed while in transit. | Can be **released/accomplished or destroyed**, after which the workflow stops. | Solid background |
| **Record of authenticity**. Example: a manufacturer's certificate copied to many retailers. | Authenticity only; created on-chain; no ownership record | **Can be sent to multiple parties**. No transfer history on-chain. | All parties see when it is finalised (released/accomplished or destroyed). | Partially solid |
| **No blockchain support** | Nothing on-chain; off-chain digital trail only | Sent securely with proof of sending and receipt, and proof it was not altered in transit ("something email does not provide") | **Cannot be finalised, recanted or destroyed**. It can be upgraded to "record of authenticity" by ticking a checkbox in document properties. | Thin border, no fill |

- The document **type determines the tier**. The full type list is in the price list [h:398329].
- **Storage and integrity** [h:398383]:
  - Documents are **AES-256 encrypted** and stored on **IPFS**, referenced by a content hash.
  - An original is **valid once stored on IPFS and signed by the issuer's key**. It is **registered on the blockchain when its hash and signature are added to the document-transfer smart contract on Ethereum "or subnetworks"**.
  - Storage: "**10 years of digital storage**". There is **no limit** on the number of envelopes and documents [h:398343].
  - Bundle file-size limit: `MAX_FILE_SIZE = 5242880` bytes (**5 MB**) [bundle:L2387] **(bundle-derived)**. It is not stated in the help.

### 5.2 Folder semantics and states

| Folder | Contents / rules |
|---|---|
| **Inbox** | Envelopes whose documents you **currently hold**, plus received envelopes. The default view after login. Envelopes stay here after forwarding, release or destroy, but the document icon is **greyed out** to show title is no longer held [h:398343], [h:398337], [h:398340]. |
| **Drafts** | Unsealed and sealed drafts, and eFBL drafts and templates [h:398373], [h:398374]. |
| **Sent** | Transferred envelopes, including ACI to NAFEZA. Status tags appear here. |
| **Incoming** | Appears only for **pay-to-collect** envelopes awaiting accept or reject. |
| **Returned** | Rejected pay-to-collect envelopes, and **failed transfers**. Shows a count [h:398345]. |
| **Archive** | Archived envelopes. **Unarchive** returns them to the original folder. |

**Envelope and document statuses named in the help:**
- Draft (unsealed) → **Sealed** → transfer. Then, with "I will pay": green **DELIVERED** tag in Sent. With pay-to-collect: **Waiting to be accepted**, becoming **Sent** with the blockchain timestamp if accepted, or moving to the sender's **Returned** if rejected [h:398334].
- Document end states: **accomplished** (after release cargo) and **destroyed** (red trash-can icon) [h:398337], [h:398340].
- ACI-specific: bulk sealing can fail with "**ACID number already exists**" [h:398351].
- Other markers: "**Document has been automatically classified**" [h+:398330]. Bulk-action (!) error "**Document type is missing**" [h:398351].
- Transfer progress: a **white-cubes animation**, then a **green check-mark** [h:398337], or a status toast bottom right [h:398351].

### 5.3 Envelope list and envelope detail UI [h:398331]

Applies to the Standard envelope only.

**List row:**
1. sender name;
2. sender's company logo;
3. attached documents (document type and document ID);
4. message (truncated);
5. **tags** (if the sender set any);
6. received timestamp.

**Envelope pop-up:**
7. document preview;
8. **Uploaded by** (issuer);
9. **Current owner** (not always shown);
10. **Release agent** (not always shown);
11. **document action buttons**, which depend on type and role:
   - **Download**;
   - **Audit log**;
   - **Destroy**, shown to the issuer when the document has been returned to them;
   - **Release cargo**, shown to the designated release agent;
12. **envelope action buttons**, which depend on role and state: **Seal**, **Transfer**, **Delete draft**, **Forward**, **Return to sender**, **Archive**, **Download all**, **Close**. Elsewhere also: **Unseal**, **Unarchive**, **New draft**, **Amend**, **Preview** (eBL).

### 5.4 Compose and seal a Standard envelope [h:398332]

| Step | Action | Rules |
|---|---|---|
| 1 | Green **Compose** | |
| 2 | **Choose** next to **Standard envelope** | |
| 3 | **Recipient** field → dropdown of **Contacts** | Only connected companies are available. **Invite them now** starts a connection. |
| 4 | **Attach documents** | **At least one document** per envelope. **Upload new** (multi-select, or drag-and-drop), or **Choose from inbox** (documents you hold) → select → green **Add to draft**. Grey **Remove** takes a document off the draft without deleting it from the account. |
| 5 | **Properties** on each document | |
| 6 | Fill in the **Document type** (mandatory; dropdown with type-ahead) and any **additional mandatory fields** for the type, such as B/Ls and certificates, flagged in red "This field is required!". Optionally **notify party** by email (for some types; they are notified of every ownership or state change) and add **Tags** (tab). Green **Save**. | With Standard, types are auto-assigned by classification. |
| 7 | **Seal** | Optional **message**. The **price to transfer** shows bottom right. The orange **Seal** button is active **only if every document's mandatory fields are filled and a recipient is chosen**. Sealing keeps the envelope in your possession but unlocks Transfer. Grey **Unseal** reopens it for editing. **Delete draft** discards it. |
| 8 | Green **Transfer** | See 5.5. |

For B/L-type documents, properties include a **Release agent**, which matters for release cargo. The eFBL guide says "edit the document Properties (add a Release agent)" [h:398373].

### 5.5 Transfer process [h:398334], [h:398321]

1. Green **Transfer** on a sealed envelope.
2. **Who pays:**
   - **I will pay**: the transfer starts if the balance suffices. Otherwise the user is offered to buy units or switch to collect.
   - **Recipient will pay (pay to collect)**: the summary shows zero cost to the sender and the cost to the recipient. CargoX advises agreeing this with the recipient first.

   Then **Next**. Warning: a transfer is **irreversible**, because ownership passes via an immutable blockchain transaction. This review step can be skipped via Preferences, except when pay-to-collect is selectable.
3. **Digitally sign** with the blockchain key (3.6).
4. **Status** in **Sent**: I will pay → green **DELIVERED** when ownership has passed. Pay-to-collect → **Waiting to be accepted** → then Sent or Returned as in 5.2.

**Charging rules** [h:398321], [h:398334]:
- The **balance is charged at the moment of transfer**, which is when the blockchain transaction is executed. **Compose, seal, unseal and upload are free.**
- Each document with a blockchain record is charged **once in its life**. The payer is the issuer (uploader) or, under collect, the first recipient. **Everyone after that forwards, returns or finalises free** ("CargoX never double-charges").
- Standard envelope: per-document fee only; **no envelope fee**.
- **ACI envelope:** per-document fee **plus a one-time per-envelope processing fee**. The sender always pays; **there is no collect option** [h:398321].
- Optional **Document pre-check** for Egypt ACI: **15 𝕌 per envelope**, with **one extra re-check free** after edits. It is informational only and does not guarantee clearance [h:398321].

### 5.6 Accept or reject a pay-to-collect envelope [h:398335]

1. The **Incoming** folder appears. Open the envelope, which shows the price for accepting.
2. **Accept** shows a summary of the total cost → green **Yes, accept this envelope** → the blockchain transaction runs → the envelope moves to **Inbox**.
3. **Reject** → red **Yes, reject this envelope** → the envelope goes to the sender's **Returned** folder, and the sender is notified.

The help does not say whether accepting requires the recipient's key signature.

### 5.7 Forward [h:398336]

1. In Inbox, open the envelope → green **Forward**, which forwards all documents. Alternatively, tick individual documents first.
2. A **new draft** is created. Add or remove documents.
3. Seal from step 3 of 5.4. Forwarded documents need no properties.
4. Transfer.

**Free of charge**, because the fee was already paid by the issuer or first recipient.

### 5.8 Return to sender [h:398338]

The **only way to amend a received document** is to send it back through the platform. **ACI envelopes cannot be returned. Finalised documents** (released, accomplished or destroyed) cannot be returned.
1. **Return to sender** creates a new draft immediately. By default the recipient is **the party that sent it to you**, which may differ from the original issuer. You can change the recipient, add or remove documents, and add an explanatory message.
2. Seal, then transfer. Free. Warning: this passes title back.

### 5.9 Amend a document after sending [h:398339]

Before the first transfer away from the issuer, a platform-created document **can still be deleted or changed**. After it has been transferred, **nobody can change it**. The procedure:
1. The holder **returns** it to the issuer, ideally with a note or document requesting the change.
2. The issuer **destroys** it.
3. The issuer **issues a new, corrected document**. Reusing the **same document number** is allowed, but only after the old one is destroyed.

### 5.10 Destroy a document [h:398340]

Allowed when the user has the **Transfer standard envelopes** permission **and** the company is the **issuer**, holding the document back in Inbox.
1. Open the envelope → check the **Audit log** → red **Destroy** next to the document.
2. Review → green **Next**.
3. Sign with the key.

This is **irreversible**. A red trash-can appears on the document tile and the document icon greys out. The envelope stays in Inbox and can be archived. The audit log gives a **downloadable PDF proof of destruction** before a replacement is issued.

### 5.11 Release cargo (accomplish) [h:398337]

Allowed when the user has the **Transfer standard envelopes** permission **and** the company is the **designated release agent** for the document.

Context: at the port of discharge, the consignee must present the original B/L. Because it was issued on CargoX, **the only valid presentation is a transfer to the release agent on CargoX**, and only the title-holder can make that transfer.
1. Open the envelope from Inbox, which you were also told about by email → **inspect the audit log**, the documents and the message → green **Release cargo**.
2. Overview → green **Next**.
3. Sign with the key.

The white-cubes animation is followed by a green check. The document is marked **accomplished**, and **no further state or ownership change is possible**. It stays in Inbox with a grey icon and can be archived. **Irreversible.**

### 5.12 Delete draft; archive [h:398342], [h:398343]

- **Delete draft:** Drafts → open → grey **Delete draft** → red **Delete**. Works for sealed or unsealed drafts. **Irreversible.**
- **Archive:** from Inbox, Sent or Returned → open → **Archive**. **You cannot archive an envelope that contains an active document of title**; it must first be released, destroyed, accomplished or forwarded. **Unarchive** returns it to its original folder.

### 5.13 Document audit log [h:398344], [h:398362]

The **Audit log** button sits under each document, and the log also opens automatically when a document is opened. It holds the complete title-transfer history and authenticity information, and CargoX presents it as "**legally valid proof of title and proof of authenticity**".

Fields:
1. file type;
2. document type (full name);
3. **Actor**, the company that acted;
4. **Target**, the receiving company;
5. **Action**;
6. **Blockchain record**, a link to an **independent third-party block explorer** (for authenticity- and ownership-tracked documents);
7. **Download as PDF**, including **QR codes and verification links**;
8. a **down arrow**, to download the original **with or without watermark**.

For eBLs, **Download** returns the eBL together with the audit log, and the arrow allows downloading only the audit log [h:398362].

The bundle has audit-log filters `All events` and `Endorsement chain` [bundle:L2478-2487] **(bundle-derived)**.

### 5.14 Failed sends [h:398345]

If the blockchain transaction fails, which happens "only when the underlying blockchain network is experiencing abnormal behavior", **ownership stays with the sender and there is no charge**. A **Returned** folder appears with a count. Retry after a few minutes.

Bundle string: "The blockchain transaction has failed. This happens sometimes. Documents were returned to your possession." **(bundle-derived)**.

### 5.15 Search and tags [h:398346], [h:398348], [h:398266]

- **Search** within the selected folder. Keywords match document name, file name, sender, recipient, metadata and, where available, content.
- **Advanced filters:** Document type, Envelope type, Sender, Transport type, Type of goods; **document tags**; **eBL tags**: Consignee, Issued by, Port of discharge, Port of loading, Shipper, Vessel name, Voyage number. [h:398266] also names ACID number.
- The bundle enum for transport type is AIR, SEA, LAND [bundle:L2403-2416] **(bundle-derived)**.
- **Tags:** in document **Properties → Tags** tab. **Tag name** and **Content / Description** fields; **Add another tag**. They can be set automatically via the API. They show on Inbox rows and support filtering, searching and sorting. Clicking the search field lists every tag used in the account.

### 5.16 Rules and filters [h:398349]

Company-level automation. It requires the **Manage workflow rules** permission.
1. **Add rule**.
2. Rule name.
3. **When** (trigger). Examples: **Envelope received**; **Balance falls below**.
4. **Set amount**, only for "Balance falls below".
5. **Select action**. Examples: notify all users or a specific user; **Send email to** (asks for an address); **Send an HTTP POST request to a webhook** (asks for a URL). **Add new action** chains several actions to one event.
6. **Save rule**, which activates it.

Its main purpose is to limit who gets which envelope notifications in high-volume companies. The full list of triggers and actions is not published.

### 5.17 Bulk actions [h:398351]

- Available for all envelope types (Standard, Egypt ACI, eBL); eBL-specific bulk actions are in [gated] 398369.
- From **Drafts**: tick envelopes → **Other actions**:
  - **Set recipient** (preset for ACI and some eBL actions);
  - **Set message** (overwrites);
  - clear message;
  - **Delete**.
- Then **Seal**, available only when all envelopes are complete; (!) icons explain the blockers. After that, **Unseal** or **Transfer**. The overview lists recipient, documents, message and price, and hovering a price shows the per-document breakdown. Then **Next** (skippable via Preferences unless collect is possible) → prepare the key → **Sign and Transfer**. A status toast appears bottom right; check the Sent folder.
- From **Inbox**, with several envelopes selected: **Archive** (if in a final status), and **New draft**, which **merges all documents from the selected envelopes into one draft**.

### 5.18 API integration [h:398350], [h:398379]

"Comprehensive REST API interfaces" for ERP and TMS integration. Documentation is at `developer.cargox.digital`, and each integration is scoped individually. Tags can be set via the API [h:398348]. Covered in other notes (devdocs and OpenAPI).

### 5.19 Automatic document classification [h+:398330], [h:398277]

AI assigns document types in Egypt ACI and Standard envelopes.
- Required ACI types: **BLC** (Bill of Lading Copy), **PL** (Packing List), **INV** (Invoice), **COO** (Certificate of Origin), **AWBC** (Air Waybill Copy).
- Also recognised: **EUR1**, **COA** (Certificate of Analysis), **CINS** (Certificate of Insurance), **MSDS**, **PSC** (Phytosanitary Certificate), **COH** (Health Certificate).
- The label "Document has been automatically classified" appears. Wrong types are fixed through **Properties**.
- **45 days free for all new companies**, then Standard plan only.

---

## 6. Electronic bill of lading (eBL)

### 6.1 Scope and positioning in the help [h:398352], [h:398360], [h:418379]

- CargoX's carrier eBL implementation "supports **eBLs issued by a carrier in the PDF format**". The workflow is driven by an **integration between the carrier portal and the CargoX Platform**.
- **Promotion:** "**FREE issuance and transfer of eBLs until the end of 2026**", repeated on every eBL article. The HMM and Evergreen versions say "customers registering now will enjoy free eBL transfer until the end of 2026".
- Detailed eBL articles are **access-restricted**, visible only to users of companies that connected both a carrier portal and CargoX, and to their designated contacts ([gated] 398363/365/366/367/368/369).
- Named carriers in the help: **HMM** and **Evergreen**. The bundle adds **YM (Yang Ming)** and a `TEST_HMM` sandbox [bundle:L2472-2477] **(bundle-derived)**.
- Help collection structure [coll:927883]: EBL transfer on the CargoX Platform · Stakeholder onboarding for Evergreen · Stakeholder onboarding for HMM · General information · eBL pricing · FIATA eBL · eBL FAQ.

### 6.2 Carrier eBL, end-to-end flow [h:418379]

Prerequisites: shipper onboarding and consignee onboarding (6.4).

| # | Actor | Where | Action | What the counterparty sees |
|---|---|---|---|---|
| 1 | **Shipper** | **Carrier portal** | Log in, open a *settled* B/L, choose to receive it electronically, and **select the CargoX Platform** as preferred option. Skip if already done while connecting the portal. | — |
| 2a | **Carrier** | Carrier system → CargoX | Based on the agreed **shipping instructions**, the carrier **creates the eBL and sends it electronically to CargoX**. **(inferred)** It is signed and issued via the integration, as action `ISSUE_EBL` / `ISSUE_AND_TRANSFER_EBL` in the bundle. | — |
| 2b | Shipper | CargoX Inbox | Receives the issued eBL, with an **email notification**. | Envelope in Inbox |
| 3 | Shipper | CargoX | Open the envelope → **Preview** to see all eBL details → **transfer possession** to the consignee (article 398363 [gated]). **Or** choose **Request surrender for amendment**, which sends it back to the carrier for changes (398366 [gated]). | Consignee: eBL in Inbox plus email |
| 4 | **Consignee** | CargoX | **Preview** → **Request surrender for delivery**, which returns the eBL to the carrier so the goods are released (398365 [gated]). | Carrier receives the surrender request |
| 5 | **Carrier** | CargoX / carrier system | Reviews and **accepts** the surrender. The eBL status becomes "**Surrender for delivery accepted**", the final step, and the goods are released to the consignee. | Status visible to the parties |

The "non-negotiable eBL document workflow" diagram [h:398352] describes this carrier-integrated flow **for eBLs in PDF format**. The title suggests the public flow is **non-negotiable (straight) eBL**. Negotiable features (endorsement) exist in the bundle (6.9).

**Who signs:**
- The help says generically that every transfer, finalisation and key approval requires the actor's blockchain key [h:398279].
- **(bundle-derived)** Surrender and endorsement dialogs call for signing: "Sign and Surrender document for delivery", "Click the **Sign endorsement** to finish".
- **(inferred)** The carrier's issuing and acceptance signatures happen through the carrier integration with the carrier's own CargoX keys.

### 6.3 eBL fee rules [h:398372], [h:398378]

- **One-time charge per eBL document**, **payable by any party in possession**. If nobody has paid, the **last party initiating a definitive action** must pay, for example on **request surrender for amendment**, **switch to paper** or **request surrender for delivery**.
  - Bundle string: "The recipient within the chain who decides to make a final action (surrender for delivery, surrender for amendment, etc.) will be required to make the necessary payment." **(bundle-derived)**
- **Pre-paid in units**, bought by bank wire or card (carrier-connected shippers may use cards).
- **Volume discounts** count the eBLs transferred in the current month, and **the counter resets monthly**. Actual prices are only in the in-app price list for connected companies.
- **Request switch to paper** carries an **additional charge on top of the eBL fee**, and **cannot be executed unless the eBL fee has been paid**.
  - The bundle has the string "**Environmental fee for issuing physical documents on paper**" **(bundle-derived)**. **(inferred)** This is the name of that surcharge.
- The bundle has a promotional product `EBL_TRANSFER_PRICE` and strings "**Free eBL Transfers Until %{end_date}**" [bundle:L2604-2607] **(bundle-derived)**.

### 6.4 Carrier-specific stakeholder onboarding

**HMM** [h:398355], [h:398356], [h:398357]. Video walkthrough: `cargox.wistia.com/medias/iqdf2y1qaz`; webinar: `…/n72p0a6pp0`; HMM eBL user manual PDF on hmm21.com.

| Role | Steps |
|---|---|
| **Shipper** | 1. Log in to the **HMM Portal** (`hmm21.com/e-service`) → choose **connect with the CargoX Platform** → redirected to CargoX. With an account: log in. Without one: "simple registration" with **all company details pre-filled from HMM**. **Alternatively** the connection happens the first time the shipper requests an eBL and selects CargoX while switching the B/L to eBL. Result: HMM portal and CargoX accounts are **connected**, enabling eBL receipt. 2. **Add the consignee as a contact** (invite, 4.5). The consignee must accept. |
| **Consignee** | 1. Receives the shipper's invitation at the email it gave as main contact and operator. 2. With an account: accept per 4.5. Without one: register via the link in the invitation email, then accept. After that it can exchange eBLs. |
| **Freight forwarder** | 1. Same HMM-portal connection as the shipper. 2. Invite key stakeholders: **(a) its own agent or office at the destination point**, to whom it will transfer the eBL; **(b) the consignee**, if known at booking. The **destination office** invites the consignee, and the consignee connects with the destination office. |

**Evergreen** [h:821253], [h:821252], [h:821254]:
- **Shipper / forwarder, step 1:** "**Want to test the Evergreen eBL transfer? Limited spots are available. Contact us**" (`cargox.io/contact-us`). Register on CargoX if needed. Connecting accounts enables eBL receipt from Evergreen. The Evergreen portal is **ShipmentLink** (`shipmentlink.com/tam1/jsp/TAM1_Login.jsp`).
- The rest mirrors HMM: add the consignee (shipper), or the destination agent and the consignee (forwarder). The consignee accepts or registers.
- **(inferred)** Evergreen is in a **limited pilot**, while HMM is self-service from the carrier portal.

### 6.5 Amendments, switch to paper, hard copies

- **Carrier eBL amendment:** holder → **Request surrender for amendment**, which transfers possession to the issuer. The carrier reviews and, if it accepts, **issues a new amended eBL; the old one is voided**. This comes from the bundle string "When requesting the surrender of an eBL for amendment, the possession of the eBL is transferred to the issuer…" **(bundle-derived)**.
  - For HMM the request **must be completed on the carrier website**: "To complete the request for surrender for amendment, you are required to continue this process on the %{carrier} website". The bundle constant has HMM amend URL `https://www.hmm21.com/fwd/cargoX-Amend.do` [bundle:L2524-2527] **(bundle-derived)**.
- **Switch to paper (conversion):**
  - "if the shipper needs to switch from an eBL to a BL" → procedure in [gated] 398367 [h:398386], [h:398387].
  - Bundle description: "By requesting to switch to paper, you initiate the return of the eBL document to the issuer. The issuer is the only entity with legal authorization to destroy the electronic document and issue a paper bill of lading in its place." The issuer can **Accept and switch to paper** or **Reject switch to paper**.
  - A switched eBL shows "This document has been switched to paper, it cannot be downloaded". HMM also requires continuing on the carrier website **(bundle-derived)**.
  - It is chargeable (6.3).
- **Hard copy for presentation:** any **past or current holder** can **Download** and print the eBL to show to customs, brokers, insurers or banks. **Title and possession remain on CargoX**; the printout is not the title [h:398386].

### 6.6 Security, tracking, storage, legal recognition [h:398362], [h:398381], [h:398383], [h:398377], [h:398382]

- **ISO/IEC 27001:2022** certified ("one of the first in Slovenia"). **Penetration tests and security audits at least yearly**, with the auditing firms rotated.
- CargoX never accesses private keys and cannot sign for users. **AES-256** encryption at rest.
- Tracking: every action is recorded from start to end, with actor and target. The audit log is "legally valid proof of title and authenticity". Each transaction is verifiable in **block explorers**. The audit log is immutable through private keys, hashing and smart contracts, while **document content and party details stay confidential** on-chain.
- Storage: IPFS plus an Ethereum document-transfer contract (5.1).
- Legal basis cited: the **UNCITRAL Model Law on Electronic Commerce**, the **Rotterdam Rules**, and "specific national laws". **Approved by the International Group of P&I Clubs (IG P&I)**; "CargoX is one of the few eBL providers to receive their approval". MLETR is **not** mentioned in these articles.
- Status tracking: "Yes", via the audit trail [h:398382].

### 6.7 Banks, ERP, interoperability (DCSA)

- **Banks** [h:398387]: any financial institution can **register free** and connect as a contact. Companies can transfer eBLs to banks for e-presentation, and **banks can exchange documents among themselves**.
- **ERP** [h:398379]: REST API.
- **Interoperability** [h:398380], stamped 2025-09-19:
  - CargoX "is a leading force in interoperability proof-of-concept testing". Tests named: with **Lloyds Bank and Enigio** (plus ICC DSI/C4DTI, per the linked blog title), with **edoxOnline** ("world's first transaction between different eBL platforms"), and the **DCSA** interoperability PoC.
  - It says "**The interoperability standards are still in development**". To move an eBL to another platform, **contact support**. There is no self-service.
- **Bundle evidence of implemented interoperability (bundle-derived)**, which may be newer than the help:
  - Provider enum: `CARGOX, TRADE_TRUST, DCSA_EXTERNAL_PLATFORM, EST, FINASTRA` [bundle:L61105-61111].
  - External contact providers: TradeTrust, EST, Finastra, TradeGo (TRGO), cary [bundle:L2495-2516].
  - Transaction types: `ISSUE_EXTERNAL_PLATFORM`, `TRANSFER_EXTERNAL_PLATFORM`, `SURRENDER_EXTERNAL_PLATFORM` [bundle:L36438].
  - Notifications: "**DCSA Issuance request received**", "**DCSA Surrender request received**".
  - Schema ids: `dcsa-3.0.0-default`, `dcsa-3.0.0-general`, `dcsa-3.0.0-20241217-default`; an `/api/dcsa-env-vars/` endpoint; an `is_dcsa_issue_surr` flag [bundle:L5558].
  - **(inferred)** CargoX has implemented **DCSA eBL 3.0 Platform Interoperability (PINT)**-style issuance and surrender with external platforms. The help centre has not caught up.

### 6.8 FIATA electronic B/L (eFBL): the forwarder-issued eBL [h:398373], [h:398374], [h+:398446]

- CargoX, as the "**CargoX Platform for Blockchain Document Transfer (BDT)**", can both **issue and transfer** FIATA's standard-compliant eFBL. As of **18 May 2022**, seven software providers had signed with FIATA; this figure is outdated.
- On CargoX the eFBL creation tool, eFBL verification, and **printing or downloading the PDF are free**. **Electronic transfer of possession** between trading partners, **including banks for e-presentation**, is charged per the price list.
- **Prerequisites:**
  1. Register on the **FIATA Platform** and obtain a **FIATA ID**; FIATA checks that the company meets eFBL issuing conditions.
  2. Register on CargoX with the **same company details** and create a key.

**Steps:**

| # | Step |
|---|---|
| 1 | Email your **FIATA ID** to CargoX support to establish FIATA↔CargoX interoperability. You will be told when it is connected. |
| 2 | Sign in → **Compose** → grey **Choose** on Standard envelope. |
| 3 | **Create FIATA eFBL**. This button is visible **only to companies with the FIATA connection**. |
| 4 | Fill the form: two sections, **Exchanged documents** and **Supply chain consignment** (the latter has clickable subsections). Red markers on the left flag missing fields. Set the **number of originals**: negotiable B/Ls typically **3 originals** (shipper, consignee, bank or third party); non-negotiable = a single original, shown as **"0"** on the B/L. If the eFBL stays electronic from issue to accomplishment, use the wording "**Original electronically issued, not valid on paper**". |
| 5 | **Show preview**. |
| 6 | Check the preview on the right. Edit on the left → **Refresh preview**. Then **Create**, which starts validation. |
| 7 | **Validation by FIATA:** within seconds the eFBL receives an **FBL number (B/L number) and a QR code**. The envelope sits in **Drafts**. You may simply **Download** the PDF and use traditional procedures. |
| 8 | Send via CargoX: select the recipient, open **Properties** and **add a Release agent** → **Seal** → **Transfer** → sign → confirm in Sent. |

- **Templates** [h:398374]:
  1. Create an eFBL (steps 1–7) and label the draft's message, for example with the customer and goods.
  2. For a new shipment: in Drafts, tick the template → **New draft**, which copies the eFBL.
  3. **Amend** to change fields → **Create** (issue) → send as in step 8.
- **TO ORDER consignee** [h+:398446]: the FIATA form already reads "Consigned to order of", so there is no need to type "TO ORDER". It may be entered in the Company field, with country **"N/A"**. FIATA makes country **mandatory**.
- **(inferred)** After transfer, an eFBL follows the Standard-envelope ownership model: forward, return, release cargo by the release agent (5.11), and the amend/destroy/reissue cycle.

### 6.9 eBL state and action model reconstructed from the client bundle (bundle-derived)

The public help does not document any of this; the relevant articles are gated. Evidence: [bundle:L2434-2560], [bundle:L6893-6960], [bundle:L36438], [bundle:L57092], plus UI strings.

**eBL states** (`EBL_STATE`): `DRAFT, ISSUED, AMEND_REQUESTED, AMEND_ACCEPTED, AMENDMENT_REQUESTED, AMENDMENT_ACCEPTED, ISSUED_ON_PAPER, SURRENDER_FOR_DELIVERY_REQUESTED, SURRENDER_FOR_DELIVERY_ACCEPTED, SURRENDER_FOR_TELEX_REQUESTED, SURRENDER_FOR_TELEX_ACCEPTED, SURRENDER_FOR_AMENDMENT_REQUESTED, SURRENDER_FOR_AMENDMENT_ACCEPTED, SWITCHED_TO_PAPER, SWITCH_TO_PAPER_REQUESTED, NULL_AND_VOID, VOIDED`. UI labels seen include "Pending surrender", "Surrendered", "Surrender for amendment accepted (Voided)", "In possession" and "You are the title holder".

**User actions and labels** (`EBL_USER_ACTION_TYPE`):

| Code | UI label | Meaning (from UI text) |
|---|---|---|
| ISSUE_EBL / ISSUE_AND_TRANSFER_EBL | Issue eBL / Issue and transfer eBL | Carrier issuance, optionally transferring straight away |
| TRANSFER_POSSESSION | Transfer possession | "digitally handing over control of the document to another party" |
| TRANSFER_TITLE | Transfer title | Title-only transfer, for order B/Ls |
| TRANSFER_POSSESSION_AND_TITLE | Transfer possession and title | "authorization for the new recipient to take possession of the goods and have full ownership control of the eBL" |
| ENDORSE | Endorse | "You are about to endorse this document. Please select the applicable party:" → **Choose endorsee** → **Endorse document** |
| SIGN_ENDORSEMENT | Sign endorsement | "You are about to sign **blank endorsement**" |
| REQUEST/ACCEPT/REJECT_SURRENDER_FOR_DELIVERY | Request/Accept/Reject surrender for delivery | Holder picks a **surrenderee** ("Choose surrenderee") = release agent. "This act confirms the completion of the delivery process and informs the release agent that you are the authorized party to receive the goods." |
| REQUEST/ACCEPT/REJECT_SURRENDER_FOR_TELEX | … surrender for telex | "digitally transferring the original document to the issuer. Once the surrender for telex is accepted, a **telex presentation** will be sent to the shipper, consignee, and the release agent" (a telex-release conversion) |
| REQUEST/ACCEPT/REJECT_SURRENDER_FOR_AMENDMENT | … surrender for amendment | Returned to issuer; the old eBL is voided and an amended one issued |
| REQUEST/ACCEPT/REJECT_AMENDMENT, AMEND_AND_TRANSFER | Request/Accept/Reject amendment; Amend and transfer | Amendment without full surrender (inferred) |
| REQUEST_SWITCH_TO_PAPER / SWITCH_TO_PAPER / REJECT_SWITCH_TO_PAPER | Request switch to paper / **Accept and switch to paper** / Reject switch to paper | Issuer destroys the eBL and issues paper |
| ISSUE_ON_PAPER | Issue on paper | |
| SIGN | Sign | Co-signature (see the SIGNATORY party) |
| VOID | Void | |
| DRAFT | Draft | |
| SEND_AS_A_COPY | Send as a copy | "By requesting to send eBL document as a copy it will be sent to the recipient of your choice" (a non-title copy) |
| ESCROW_INITIATED / RESOLVED / CANCELLED | (transaction types) | "You have tried sending … through escrow. The escrow conditions were not met and the document was returned free of charge." This suggests conditional (escrow) transfers. |
| HMM_REQUEST_FOR_AMENDMENT/SWITCH_TO_PAPER_PENDING_SHIPPER_NOTIFICATION, SWITCHED_TO_PAPER_SHIPPER_NOTIFICATION | — | Carrier-portal handoff notifications |

**Endorsement / consignee type** (`EBL_ENDORSEMENT_TYPE`): **`TO`** (named or straight consignee), **`TO_ORDER`**, **`TO_BEARER`**. **Endorsement form** (`ENDORSEMENT`): **`NAMED`**, **`BLANK`**. Document flags include `can_be_endorsed` and `was_endorsed`. An audit filter shows the **Endorsement chain**.

**(inferred)** The mapping to the task's terms:
- "to order" = TO_ORDER plus ENDORSE (named endorsement to an endorsee) or SIGN_ENDORSEMENT (blank endorsement);
- "blank" = BLANK, after which it behaves like TO_BEARER;
- "named / straight" = TO, where only possession transfer to the named consignee is possible.

**Party types** (`EBL_PARTY_TYPE`): `ISSUER, CONSIGNOR, ON_BEHALF_OF_SHIPPER, CONSIGNEE, ON_BEHALF_OF_CONSIGNEE, NOTIFY, SURRENDEREE, SIGNATORY, ACCOMPLISHER`.

**Carriers** (`CARRIER`): `HMM, TEST_HMM, YM, EVERGREEN`. Schema type: `hmm`.

**Actions that can reach external platforms** (`EXTERNAL_EBL_ACTIONS`): `TRANSFER_POSSESSION, TRANSFER_POSSESSION_AND_TITLE, ACCEPT_SURRENDER_FOR_DELIVERY`.

**Limits and errors:**
- `MAX_EBL_DOCUMENTS = 1`: "Cannot add multiple EBL documents in possession on a draft" / "Cannot create draft with multiple EBL documents in possession". **One eBL per envelope.**
- Bulk: "Same eBL selected multiple times. Please deselect duplicates." and "Choose EBL action".

### 6.10 Standard-envelope B/L without a carrier integration (from the Standard envelope articles)

**(inferred)** This is assembled from [h:398329], [h:398332], [h:398337]–[h:398340]. It is the original CargoX "BDT" model: any issuer uploads a B/L (PDF) as a **transfer-of-ownership** document type.
1. Issuer: Compose → upload → Properties (type B/L, mandatory fields, **Release agent**, optional notify email) → Seal → Transfer, paying or with collect → sign.
2. Each holder: receives it in Inbox (ownership moves; the sender keeps a grey copy) → Forward to the next holder (free) → sign.
3. The final holder (consignee) transfers it to the **release agent**.
4. Release agent: **Release cargo** → sign → **accomplished** (terminal).
5. Errors: holder → **Return to sender** → issuer **Destroy** (with PDF proof) → reissue, same number allowed.

---

## 7. Consolidated numbers, limits, fees and rules

| Item | Value | Source |
|---|---|---|
| Unit value | 1 𝕌 = US$1 | [h:398372], [h+:398320] |
| Registration cost | Free (company and users) | [h:398321] |
| Free/Basic plan user cap | 10 users (legacy >10 retained) | [h:398265], [h:398308], [h:398310] |
| Standard plan users | Unlimited; per-user licence; prorated on add | [h:398292], [h:398310] |
| Yearly billing discount | 10% | [h:398309], [h:398311] |
| Renewal reminder | 7 days (monthly) / 30 days (yearly) | [h:398308] |
| Downgrade scheduling | ≥ 1 day before renewal | [h:398309] |
| Failed prorated charge | Monthly: added to next cycle. Yearly: settle within 15 days. | [h:398310] |
| 3rd-party (D&B) verification fee | 15 𝕌 ($15); not charged again on re-verification | [h:398290], [h+:398477] |
| Min bank-wire purchase | 15 𝕌 | [h+:398323] |
| Min card purchase | 25 𝕌 | [h+:398465] |
| Card fee | 4% | [h+:398324], [h+:398465] |
| EUR payment surcharge | 3% | [h+:398323] |
| SWIFT service fee | +$6 per transfer | [h+:398323] |
| SEPA / SWIFT clearing | ≤3 / 5–7 business days | [h:398268], [h+:398323] |
| Max units per purchase | 150,000 (bundle) | [bundle:L2384] |
| Document pre-check (Egypt ACI) | 15 𝕌 per envelope; 1 free re-check | [h:398321] |
| Automatic classification trial | 45 days free for new companies | [h+:398330] |
| eBL issuance/transfer | Free until end of 2026 (promo) | [h:398352] ff. |
| eBL fee | Once per eBL; volume tiers reset monthly; switch-to-paper surcharge | [h:398372] |
| Per-document fee | Charged once per document at transfer; forward/return/finalise free | [h:398321], [h:398334] |
| ACI envelope | Per-document fee + one-time per-envelope fee; sender pays; no collect | [h:398321] |
| Audit log history without Standard | 14 days | [h:398294] |
| Statistics report span | ≤ 6 months | [h+:398328] |
| Idle session timeout | 5–120 minutes, or Disabled | [h:398317] |
| Strong password | ≥12 chars, upper, lower, digit, special | [h:398316] |
| Blockchain key password | ≥ 8 chars | [h+:398488] |
| Blockchain key text length | 521 characters | [h+:398488] |
| Verification code | Once per browser session; SMS option after 2 resends | [h:398271], [h+:398491] |
| Inactivity | >3 years → 30-day grace (emails day 0 and day 27) → units deleted | [h:398302] |
| Document storage | 10 years; no count limit | [h:398343] |
| File size limit | 5 MB (bundle constant) | [bundle:L2387] |
| Envelope minimum | ≥ 1 document | [h:398332] |
| eBLs per envelope | 1 (bundle) | [bundle:L2494] |
| Company registration number length | 2–50 (bundle) | [bundle:L2388-2389] |
| Support SLA | Response within 2 business days (all); Standard = "priority queue" | [h:398267], [h:398308] |
| Security certification | ISO/IEC 27001:2022; pen-tests at least yearly | [h:398362] |
| Encryption | AES-256; IPFS storage; Ethereum (or subnetworks) anchoring | [h:398383] |
| Negotiable FIATA B/L originals | typically 3; non-negotiable "0" | [h:398373] |
| Egypt verification mandate | ECA refuses ACID to unverified exporters from 15 Feb 2022 | [h+:422531] |
| Syria/Sudan exception | Since 13 Oct 2021, via ECA/NAFEZA | [h+:398436] |

---

## 8. Error conditions, guardrails and irreversible actions

| Condition | Behaviour | Source |
|---|---|---|
| Recipient not in Contacts | Cannot send; "Invite them now" | [h:398332] |
| Missing document type or mandatory field, or no recipient | **Seal** is inactive. In bulk mode a red (!) shows "Document type is missing". | [h:398332], [h:398351] |
| ACID already used by a sealed envelope | Bulk seal pop-up error | [h:398351] |
| Insufficient units ("I will pay") | Offered to buy units or switch to pay-to-collect | [h:398334] |
| Blockchain transaction failure | Documents go back to the sender (Returned folder), no charge, retry later | [h:398345] |
| Transfer, release, destroy | **Irreversible** (immutable blockchain) | [h:398334], [h:398337], [h:398340] |
| Delete draft | Irreversible | [h:398342] |
| Archive with an active title document | Blocked | [h:398343] |
| Return ACI envelope / finalised document | Not allowed | [h:398338] |
| Destroy by a non-issuer | Not allowed | [h:398340] |
| No-blockchain document | Cannot be finalised, recanted or destroyed | [h:398329] |
| Delete a user with active keys | Blocked until the keys are disabled; the admin needs an active key | [h:398293] |
| Deactivate yourself / last admin | Blocked | [h:398313] |
| User invite from a non-approved domain | Blocked, and the inviter is notified | [h:398315] |
| Login from a non-approved IP | Blocked, except for admins | [h:398314] |
| Free plan, 11th user | Blocked; upgrade required | [h:398310] |
| Key-data change on a verified company | Verification reset | [h:398287], [h:398288] |
| Company in a pending merge | Details locked | [h:398301] |
| Bank payment from a third party | Rejected; bank verification fails | [h:398290], [h+:398323] |
| Wrong VAT after payment | Cannot be corrected | [h+:398323] |
| PayCargo with EUR selected | Cannot proceed; switch to USD | [h+:398327] |
| Switch to paper before the eBL fee is paid | Not executable | [h:398372] |
| More than one eBL in a draft | "Cannot add multiple EBL documents in possession on a draft." (bundle) | bundle-str |
| Deactivated user login | Status notice; active sessions are killed | [h:398313] |
| Unknown sign-ins | Review Sign-in history and contact support | [h:398274] |

---

## 9. UI inventory (screens, tabs, buttons named in the help)

- **Registration:** "I want to register a new company"; Create a company window; Next; Create user; Verify e-mail; verification code box; Complete registration.
- **Activation:** Activate account (email button); Activate account (form).
- **Sign-in:** Next; Sign in; Sign in with my blockchain key; Choose file; More options; Verify; Re-send verification code; Send code to mobile number; Forgot password?; Reset password (×3).
- **Top bar:** Compose; Search; Shortcuts; Help; Account balance (→ Buy units); Subscriptions; Notifications bell (→ View all); Settings gear; App Switcher; avatar; Workspace customization.
- **Folders:** Inbox, Drafts, Sent, Archive, Incoming, Returned.
- **Compose:** Choose (Standard envelope, Egypt ACI envelope); Create FIATA eFBL; Recipient; Invite them now; Upload new; Choose from inbox → Add to draft; Properties (Document type, mandatory fields, notify party, Tags tab, Tag name, Content/Description, Add another tag, Save); Remove; message field; price; Seal; Unseal; Delete draft; Transfer; Send envelope on behalf of (ACI).
- **Transfer wizard:** I will pay; Recipient will pay (pay to collect); Next; key preparation; Sign and Transfer.
- **Incoming:** Accept → "Yes, accept this envelope"; Reject → "Yes, reject this envelope".
- **Envelope and document actions:** Download; Download all; Audit log (with Download PDF and the with/without-watermark arrow); Destroy; Release cargo; Forward; Return to sender; Archive; Unarchive; Close; New draft; Amend; Preview (eBL); Show preview / Refresh preview / Create (eFBL).
- **Bulk:** check marks; Other actions (Set recipient, Set message, clear message, Delete); Seal; Unseal; Transfer; Archive; New draft.
- **Settings > Personal:**
  - Personal details (Edit your details, Save changes, checkboxes);
  - Blockchain keys (Add new blockchain key, Approve; wizard: I already have a blockchain key, Download, I am unable to download files → Copy to clipboard, Choose file, Prepare and add blockchain key; signing: USE BLOCKCHAIN KEY TEXT, Prepare your blockchain key);
  - Privacy and security (Sign DPA Agreement / Download PDF / Edit; Allow other users to sign EBLs in my name toggle; Change password; Sign-in history; App permissions);
  - Notifications;
  - Preferences (compact layout, dark mode, skip transfer review, automatic document classification, language).
- **Settings > Company:**
  - Company details (Reveal ETH address, camera icon, Edit company details → Submit changes → Confirm, Copy company details, Connect to UAE MPCI system, Connect to Abu Dhabi Customs);
  - Company verification (Verify now);
  - Platform users (Add user, Edit user, Add new department, select all, Save changes, Deactivate/Activate, Reset, Approve/Disable, Delete user; tabs Personal details and Privacy & Security; Audit log tab with Show actions filter, search, date range, CSV/PDF);
  - Contacts (Invite new contact, Send invitation; tabs Contacts / Sent invitations / Received invitations; Connect; Reject invitation; Delete contact; Edit your note);
  - Delegations (Invite representative, Us/Representative payee, Change payee, Resend request, Accept, Reject, Terminate, Revoke delegations);
  - Rules and filters (Add rule, When, Set amount, Select action, Add new action, Save rule);
  - Company network (Network global settings toggles, Invite new child company, Invite by email / Choose from existing contacts tabs, Send invite; child: Join the company network, Connect to network, Decline invite);
  - Company Merge (Accept/Reject, with a reason);
  - Company Security (Approved IP addresses: Add IP address, trash, Confirm; Additional login security: No additional security / Restrict login to approved domains only / Integrate with third-party workspace for login, Login with Google/Microsoft, Enable third-party login; Force strong password toggle, Force all users to change…, Enable; Idle session timeout dropdown; Log out all users → Confirm).
- **Settings > Billing:**
  - Buy units (Go to next step, currency EUR/USD, payment method bank/card/Freight-Pay, billing email, Additional information, Continue to review, Complete purchase / Redirect to payment portal / Continue, View pro-forma invoice, Pay with Freight Pay);
  - Invoices (Pro-forma invoices, Invoices, Price list tabs);
  - Tax settings (Verify now, Add VAT number → Add);
  - Statistics (Overall / Envelopes / Documents; date range, filters, department, email CSV/PDF).
- **Settings > General:** Subscriptions (Available plans: Choose, Schedule, billing toggle, Change to yearly payment; Pay now, Cards, Pay; Plan overview: Cancel downgrade); Terms and conditions; Finance and insurance; Sign out.

---

## 10. Contradictions, inconsistencies and outdated items

1. **Plan naming.** "Free" [h:398265], [h:398268], [h:398310], [h:398321] and "Basic" [h:398291], [h:398292], [h:398308], [h+:398482] are used for the same free plan. A link text says "Free-vs-Standard" while the article is titled "Basic vs. Standard". The bundle defines `FREE, FREE_VIP, FREE_LEGACY, BASIC, STANDARD, PROFESSIONAL, PREMIUM`, so the help shows a simplified two-tier view.
2. **Audit log.** "Only available with a Standard plan" versus "Without a subscription, users can only access the last 14 days" [h:398294]. The plan table marks it ❌ for Basic [h:398308].
3. **Automatic classification.** Standard-only [h:398308], but also a 45-day free trial for every new company [h+:398330]. The Preferences article lists it without a plan caveat [h:398277]. [h+:398330] opens by limiting it to the Egypt ACI envelope, then a tip says it also works for Standard envelopes.
4. **Support SLA.** "We guarantee a response within two business days" to everyone [h:398267], versus Basic "No guaranteed timeframe" [h:398308].
5. **Re-verification after a details change.** "Restart the 3rd party verification step" [h:398290], [h:398287] versus "provide an official document; no second 15 𝕌 fee" [h+:398477].
6. **Who pays for documents.** General policy: the issuer, or the first recipient under collect [h:398321]. eBL: "payable by either party in possession", falling on the last party taking a definitive action [h:398372]. This is a deliberate eBL exception, but a design difference nonetheless.
7. **Card eligibility.** Bank-verified companies **or carrier-connected shippers** [h+:398324], versus only bank-verified companies [h+:398465].
8. **Sign-in methods.** "Supports two sign-in methods" [h:398271] ignores third-party Google/Microsoft login [h:398315].
9. **Email change.** Users can change their own email with dual verification [h:398272] (Jan 2026), but the admin Edit user email field is "currently disabled" [h:398291] (Apr 2026).
10. **Tax settings location.** Under Billing [h:398266], versus a top-level gear menu "Tax settings" [h:398297].
11. **Registration checkboxes.** "The other three checkboxes" with only two listed; "LORI" is a typo for EORI [h:398265].
12. **Mid-year seat additions.** Prorated, automatic [h:398310], versus not possible on non-card yearly plans unless seats were reserved [h+:517507].
13. **Notifications list** [h:398275] is incomplete compared with key, merge, subscription and network notifications described elsewhere.
14. **Search filters.** [h:398266] names an "ACID number" tag; [h:398346] lists Document type, Envelope type, Sender, Transport type, Type of goods and eBL tags, without ACID.
15. **Merge article** [h:398301] repeats the "Open the merge entry…" paragraph (a copy error). The finalisation wording is "one of the administrators from each company" versus the status text "once all involved parties confirm". These are compatible, but only one admin per company is needed.
16. **Inactivity notices.** "CargoX is under no obligation to issue notifications" [h:398302] versus "you will receive multiple warnings" [h+:398485].
17. **Interoperability.** "Standards still in development; contact us" [h:398380] (2025-09-19) versus bundle code for DCSA 3.0 external-platform issuance and surrender and TradeTrust/EST/Finastra providers. The help is likely **outdated**.
18. **FIATA eFBL.** "As of 18 May 2022, seven software providers…" [h:398373] is stale.
19. **Bulk actions article** is titled "(Standard and Egypt ACI)" but says it covers eBL too, and points to gated article 398369.
20. **Destroy button visibility.** "Displayed … if you are an issuer and the document was returned to you" [h:398331], versus the destroy article, which requires issuer plus transfer permission [h:398340]. Consistent but differently phrased. An issuer can also delete or change a document before its first transfer [h:398339].
21. **Link rot.** Many cross-links point to `cargox.help/hc/en-us/...` Zendesk URLs and `intercom-help.eu` mirrors. Most "Sept 19, 2025" stamps look like a migration date, not a content review.
22. **"Over 60 types of document formats"** [h:398263] versus "PDF, JPG, XLSX, etc." [h:398329]. The number most likely refers to business document types.
23. **Company verification article title** says "for Egypt ACI", while the process is platform-wide and gates network, delegation and card payments.

---

## 11. Takeaways for the Kuwait platform design (inferred)

- CargoX's trust model rests on **three independent gates**:
  1. a **private, invite-only contact graph** (no directory);
  2. **company KYB**: a bank-payment match plus a D&B registry match, with a manual-document fallback;
  3. **per-user blockchain keys that admins approve**.

  A Kuwait build would substitute a MOCI/PACI or Kuwait-registry check for D&B (**inferred**).
- **Monetisation** stacks three models: prepaid units per document with a single charge in the document's life, per-envelope government-filing fees, and per-user SaaS subscriptions that gate security and admin features.
- **Separation of duties** is built into permissions: *create/seal* is separate from *transfer*, and key approval is separate from administration.
- The **carrier-eBL model** works as an integration. The carrier portal issues into CargoX, holders act in CargoX, and some actions (HMM amendment, switch to paper) hand back to the carrier website.
- Interoperability (DCSA PINT, TradeTrust) appears to have shipped in code before the help documents it.

---

## Open questions / gaps

1. **Gated eBL articles** (398363 transfer possession, 398365 surrender for delivery, 398366 surrender for amendment, 398367 switch to paper, 398368, 398369 eBL bulk actions) returned 401. The exact screens, who signs each step, what the counterparty sees, and the fee point of each eBL action are only partly reconstructable from bundle strings.
2. **Endorsement flows** (to order, blank, named; `ENDORSE`, `SIGN_ENDORSEMENT`, `TRANSFER_TITLE`) are undocumented in public help. It is unclear which carriers issue negotiable (to-order) eBLs on CargoX today, since the public diagram is "non-negotiable".
3. **Prices:** per-document-type fees, eBL volume tiers, the switch-to-paper ("environmental") fee, ACI envelope fee and Standard subscription price per user are not in these articles. They are in the price-list PDF or in-app pages (see note 01).
4. **Which permission** starts company verification and VAT verification. Whether an **eBL-specific permission** exists ("Issue eBL" appears only as a dropdown action in the bundle).
5. **KYB for non-EU and non-Egypt-export countries** (for example GCC, Kuwait): what D&B does where registry data is thin; whether any country needs documents upfront; how UAE CRN / Abu Dhabi Customs connection relates to verification.
6. Whether **accepting a pay-to-collect envelope** requires the recipient's blockchain signature, and whether a **plain receive** needs any key.
7. The **full list of rule triggers and actions** in Rules & filters, and the webhook payload format and security (signing, retries).
8. **Blockchain network in use today:** "Ethereum network or subnetworks". Which chain or L2, the gas model, and whether the company ETH address is a smart-contract identity.
9. **Retention after 10 years**, and data residency or region of storage (IPFS nodes, servers).
10. **MFA options** beyond email and SMS OTP (TOTP, WebAuthn). Whether SSO supports SAML or providers other than Google and Microsoft.
11. **Escrow transfers** (`ESCROW_INITIATED/RESOLVED/CANCELLED`): which conditions and which use cases. Not in the help.
12. **Telex surrender** and **Send as a copy** eBL actions: availability by carrier.
13. **Interoperability in production:** whether DCSA PINT, TradeTrust, EST and Finastra transfers are live for customers, or code only. The help still says "contact us".
14. **Legal:** the list of jurisdictions, MLETR alignment, and the date and scope of the IG P&I approval.
15. **Statistics** export fields; **Finance and insurance** menu contents (named under General, never described).
16. The **language list** for the UI, since the help says only "choose language".
17. **Company network:** whether HQ can see or act on child **documents** under any setting (the help says it cannot open folders), and how disconnection works.
18. **Delegations** exist only for ACI. Whether any representative model exists for eBL or Standard envelopes, beyond the per-user "sign EBLs in my name".
19. **Document creator ("Manage documents" permission):** the help in these groups does not describe the create or docs apps. Other notes or bundles need to cover them.
