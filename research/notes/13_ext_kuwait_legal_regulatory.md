# 13. External research: Kuwait's legal and regulatory environment for an electronic trade document, eBL and customs-filing platform

- **Prepared:** 2026-09-30.
- **Scope:** independent web research on Kuwait law and regulators. It is not based on the CargoX corpus. It complements `12_ext_ebl_legal_standards_competitors.md`, which covers the global eBL, MLETR and standards landscape.
- **Purpose:** show what a CargoX-like platform (blockchain document transfer, eBL, ACI or pre-arrival filings, digital corridors) needs in order to launch and operate **in and from Kuwait**.

**Conventions**
- `[Kn]` is a source tag. The list is at the end, with dates.
- **(inferred)** marks my analysis, not something a source says.
- **UNVERIFIED** means only secondary or low-reliability sources were found.
- **CONFLICT** means sources disagree.
- Arabic statutory text is quoted where the English commentary was ambiguous. The English renderings are my working translations.

**How the research was done**
- Primary texts obtained and read:
  - Law 20/2014: the official English translation hosted by KDIPA.
  - Executive Regulations 48/2014: the full Arabic text.
  - Decree-Law 148/2025: the full Arabic text and its explanatory memorandum.
  - CBK e-payment Instructions (2023).
  - GCC Common Customs Law: the English reference text.
  - CITRA Data Classification Policy v2.3.
  - Council of Ministers Decision 75/2015 (the FDI negative list).
  - The UNCITRAL status tables.
  - PACI Mobile ID pages.
- Customs portals (customs.gov.kw, kgac.gov.kw, cs.kgac.gov.kw) reset the connection or returned 503 throughout. Customs facts therefore rely on WTO TFA notifications, KUNA reports and the system vendor's statements.
- The web-search budget ran out partway through. Some later items therefore rest on pages fetched directly, without a follow-up search.

---

## 0. Executive summary

1. **The core e-law is Law No. 20 of 2014 on Electronic Transactions**, in force since its Executive Regulations were published on 4 Jan 2015 [K1][K6][K7].
   - It was built on the UNCITRAL Model Law on Electronic Commerce (MLEC). UNCITRAL lists Kuwait as a 2014 MLEC enactment, "except for the provisions on certification and electronic signatures" and only "influenced by" the model [K1][K11].
   - It gives electronic records and signatures the legal effect of writing (Art. 3) [K1].
   - It sets up **two signature tiers**: a simple electronic signature and a **"protected electronic signature"** (Art. 19) [K1].
   - Only the protected signature, backed by a certificate from a licensed "authentication services provider", gets the full evidential weight of a handwritten signature (Art. 18; Executive Regulations Art. 5) [K1][K6].
2. **Decree-Law No. 148 of 2025 (issued 23 Oct 2025; published in Kuwait Al-Youm on 2 Nov 2025) rewrote Arts 2 and 3 of Law 20/2014** [K2][K3].
   - It deleted the whole exclusion list. That list covered personal status, waqf and wills, real-estate title deeds, **promissory notes and negotiable bills of exchange**, and "any event that the law requires to be expressed in a written document…".
   - The replacement text says the law applies "taking into account the special provisions … in other laws". It forbids denying legal effect "for any reason".
   - New Art. 3 deems electronic records to satisfy "all the elements required to conclude the disposition or produce any other legal effect, **including registration or publicity**" once the competent body keeps an electronic register [K2].
   - The explanatory memorandum says expressly that this is meant to cover transactions "which the laws require writing as an essential element of validity" [K2].
   - **This is the most important legal development for an eBL platform in Kuwait. Most English-language commentary does not state it clearly** (note 12 recorded it as a gap).
3. **The amendment still does not make a Kuwaiti-law negotiable eBL safe** (inferred).
   - The Maritime Commercial Law (Decree-Law 28/1980) is still built on paper:
     - Art. 176: the carriage contract "shall be made in a form of bill of lading and must be written".
     - Art. 177: two originals, the carrier's copy stamped "non-negotiable".
     - Art. 178: transfer by endorsement, or by delivery for bearer bills [K9][K10].
   - Kuwait has **no functional equivalent of "possession" or "control"** (MLETR Arts 10–11) and no concept of a "singular" electronic record. Scholars also say Kuwaiti law does not define how BL negotiability works even on paper [K10].
   - The writing requirement is now cured. The possession, original and endorsement requirements are not (inferred).
4. **Kuwait has not adopted MLETR.** It is not a party to the Hamburg Rules, the Rotterdam Rules or the Electronic Communications Convention (ECC), and is not listed for the Model Law on Electronic Signatures (MLES) [K11].
   - It **is** a party to the **Hague Rules 1924** (acceded 1969) [K12][K13] and to the **New York Convention** (acceded 28 Apr 1978; in force 27 Jul 1978) [K11].
   - Two Kuwait-based academic papers call for MLETR adoption or reform: Alawneh, June 2024 [K9], and Al-Daboubi and co-authors, Nov 2025 [K10].
   - **No government draft ETR or eBL law was found** (gap).
5. **Legislation is currently made by decree-law.** An Amiri Order of 10 May 2024 (Art. 4) provides that laws are issued as decree-laws while the National Assembly is suspended [K2].
   - This is why DL 148/2025, DL 10/2026 (digital commerce), DL 76/2025 (AML) and DL 78/2026 (commercial concealment) appeared quickly.
   - A targeted MLETR or maritime-law decree-law is therefore procedurally quick if the government wants one (inferred).
6. **Digital identity comes from the Public Authority for Civil Information (PACI).**
   - **Kuwait Mobile ID ("Hawyti"/"My Identity")** supports ID verification, authentication at medium or strong level, and **digital signature** [K14].
   - Signing needs "Qualified" verification. Until July 2026 that meant enrolling at a kiosk. **On 9 Jul 2026 PACI launched in-app activation of e-signature, for Kuwaiti citizens only in phase 1**; expatriates follow later [K16].
   - Private companies can integrate with PACI's permission and SDK. The published service-provider list already includes MOCI, KCCI, Sahel, banks, telcos and Ci-Net [K14][K15].
   - Law 20/2014 Art. 23 gives PACI the national e-authentication infrastructure role [K1].
   - **No public register of licensed private certification service providers (CSPs) was found.** The Council of Ministers' designation of the "competent authority" and the "Root CA manager" could not be confirmed (gap).
7. **There is no comprehensive data protection law.** The baseline is Law 20/2014 Arts 32–37: consent, purpose limitation, accuracy, security and access/correction rights, with criminal penalties of up to 3 years and KD 5,000–20,000 [K1][K8].
   - The CITRA Data Privacy Protection Regulation (DPPR, Decision 26/2024, replacing 42/2021) now applies **only to CITRA licensees** such as telcos and ISPs [K8][K27].
   - **CITRA repealed its Data Classification Policy (Decision 34/2024, Feb 2024)** [K27].
   - The **National Cyber Security Center (NCSC)** issued a new **National Data Classification Framework (Decision 1/2025, 19 Oct 2025)**. It requires **NCSC approval before sensitive data is processed or transferred abroad** by government bodies and designated private entities [K32][K33].
   - It also issued the mandatory **National Basic Cybersecurity Controls (NBCC)**, Decision 2/2026 of 5 Apr 2026, with an 18-month compliance window [K31].
   - An emergency **External Circular 1/2026** lets covered entities use approved cloud providers (Google, Microsoft) under a 24-hour NCSC approval track [K32].
   - **CONFLICT:** trade.gov (Apr 2026) still describes the repealed CITRA tiers as binding [K29].
8. **Cloud.**
   - CITRA's **Cloud Computing Regulatory Framework** (v2.4) requires cloud service providers to hold an annually renewed CITRA licence or registration. Kuwait-hosted providers must show they own or operate the data centre locally [K8][K34].
   - Google announced a Kuwait region on 24 Jan 2023 [K35]. Microsoft announced an "AI-ready" Azure region with CAIT and CITRA on 6 Mar 2025 [K36].
   - **Whether either region is generally available on 2026-09-30 was not confirmed** (gap).
9. **Customs.**
   - Kuwait Customs (the General Administration of Customs, KGAC) runs a **GCS/MicroClear system under a 25-year BOT from Feb 2005**, i.e. to about 2030 (inferred). Over 90% of declarations are electronic [K39].
   - Kuwait applies the **GCC Common Customs Law** (adopted by Kuwait Law 10/2003) [K37][K38], including:
     - Art. 30: sea manifest duties.
     - Art. 46: "may use EDI".
   - Recent steps:
     - GCC customs-link phase 1 went live on 2 Jan 2026 [K44].
     - **Customs Instruction 24/2026** (13 May 2026) created electronic **pre-clearance for land imports**; a declaration auto-cancels if the goods do not arrive within 30 days [K41][K42].
   - No Kuwait equivalent of Egypt's ACI or Saudi Arabia's mandatory advance manifest (ZATCA, from 29 Oct 2025) was found. That is a **product gap** (inferred) [K66].
10. **Certificates of origin for Kuwaiti goods are issued by the Ministry of Commerce and Industry (MOCI)** through an online portal, not by the Kuwait Chamber of Commerce and Industry (KCCI).
    - Q2 2026: 4,989 certificates covering KD 481.6m of exports [K48][K49].
    - KCCI does signature authentication and legalisation of commercial documents [K45][K50].
11. **Payments and finance.**
    - The **CBK Instructions for Regulating the Electronic Payment of Funds** (Resolution 45/471 of 14 May 2023) require CBK registration for e-payment and e-money services. Minimum capital runs from KD 50,000 (small payment provider) to KD 2m (payment-system operator) [K54].
    - A platform that only moves documents is outside scope. One that collects fees or settles trade payments for others may be inside, unless it fits the "commercial intermediary" exclusion (Art. 8) (inferred) [K54].
    - CBK runs the **Wolooj** sandbox and published a draft **Open Banking** framework on 4 Jun 2025 [K57].
12. **AML.** Law 106/2013, amended by Law 24/2016 and DL 76/2025 [K54][K59].
    - The FATF/MENAFATF mutual evaluation (adopted Jun 2024, published 8 Oct 2024) rated Kuwait: 9 Compliant, 20 Largely Compliant, 9 Partially Compliant, 2 Non-Compliant. Effectiveness was low on 4 of 11 Immediate Outcomes [K58].
    - UBO disclosure is mandatory for all MOCI-registered entities: MD 4/2023, amended by Resolution 37/2026 (fines KD 1,000–10,000; licences are not renewed without compliance) [K21][K22][K67].
13. **Setting up the operator.**
    - The default foreign-ownership cap is **49%** (Commercial Law 68/1980 Art. 23) [K24].
    - **100% foreign ownership is possible with a KDIPA investment licence** under Law 116/2013. The negative list (CoM Decision 75/2015) does not cover IT or software, and KDIPA markets "IT, Software Development & Technology" as a target sector [K24][K25].
    - Minimum capital is KD 1,000 for a WLL or single-person company; formation takes about 4–5 weeks [K23].
14. **Other licences that may apply** (inferred from the rules above):
    - a MOCI commercial licence with the right activity;
    - possibly **MOCI digital-commerce registration** under DL 10/2026 (published 1 Mar 2026; takes effect only after implementing regulations; its Art. 30 expressly permits blockchain and smart contracts) [K62][K63];
    - CITRA cloud or SaaS registration if hosting government data;
    - an **e-authentication licence** if the platform issues its own signing certificates (Law 20/2014 Art. 24; unlicensed issuance is a crime under Art. 37(B));
    - CBK registration if it handles funds;
    - PACI written approval for Mobile ID integration;
    - NBCC compliance if designated as critical.
15. **Disputes.**
    - Arbitration is governed by **Law 11/1995 as amended by Law 12/2013** and the Civil and Commercial Procedures Law (CCPL) Arts 173–188; the agreement must be in writing (Art. 173) [K60].
    - Foreign awards are enforceable under the New York Convention (Decree-Law 10/1978) [K60][K11]. There is no UNCITRAL Model Law arbitration statute [K60].
    - Kuwaiti courts claim jurisdiction over foreigners where the obligation arose or was performed in Kuwait (CCPL Art. 24) [K60].
    - Electronic evidence: Law 20/2014 Arts 3, 6, 7, 11, 14 and 17 make electronic records and time-stamps admissible. The Law of Evidence (Decree-Law 39/1980) fills gaps [K1].
    - **No Court of Cassation rulings on blockchain records or eBLs were found** (gap).

### 0.1 Design implications at a glance (inferred)

| Topic | Implication for a Kuwait CargoX-like platform |
|---|---|
| Legal validity of e-documents | Commercial invoices, packing lists, CoOs, sea waybills, delivery orders and customs data are **safe as electronic records** under Law 20/2014 as amended by DL 148/2025. Store the Executive Regulations Art. 2(4) metadata for every record (creator, sender, recipient, reference, create/send/receive timestamps, resend/amend/cancel history) [K6]. |
| Negotiable eBL under Kuwaiti law | **Not yet safe on its own.** Offer (a) a contractual **rulebook** (DCSA/BIMCO/IG-approved style) with English law or ETDA-governed eBLs, and (b) a Kuwaiti "switch-to-paper" fallback. Lobby for an MLETR decree-law plus amendments to Maritime Law Arts 176–178. |
| Signatures | Rely on **PACI Mobile ID protected signatures** for natural-person signatories. Link signatory to company through MOCI registry data. Do not issue your own X.509 certificates to users without a Law 20/2014 Art. 24 licence (criminal risk under Art. 37(B)). |
| Downloadability | Art. 13: an e-document is **not binding on the addressee if the creator prevents retrieval, printing or storage**. Always offer PDF/print/export. |
| Time-stamps | Art. 17: a time-stamp **by an authentication services provider** is evidence of date and time. Blockchain block time is *not* automatically such a time-stamp (inferred). Anchor to a licensed or accredited TSA as well. |
| Data residency | For government-linked data (customs filings, OGA permits), assume **NCSC classification and approval** and prefer in-Kuwait or approved-hyperscaler hosting. Public-chain anchoring of hashes only (no personal data on chain) avoids most transfer issues (inferred). |
| Payments | Keep fee collection through a CBK-registered PSP or a bank, or fit within the Art. 8 exclusions. Do not hold customer funds. |
| Customs | Integrate with KGAC's GCS system (the BOT runs to about 2030) and the GCC customs link. An "ACI/pre-arrival" product is a whitespace, with pre-clearance already launched for land imports. |

---

## 1. Constitutional and legislative context (why things move by decree-law now)

- The explanatory memorandum to DL 148/2025 records that "the Amiri Order was issued on 10/5/2024 and its Article 4 provided that laws are issued by decree-laws" [K2]. The National Assembly has been suspended since May 2024 (inferred from the memorandum's reliance on the order).
- 2025–2026 decree-laws relevant to this platform:
  - **DL 148/2025**: e-transactions [K2].
  - **DL 76/2025**: AML amendments [K59].
  - **DL 10/2026**: digital commerce [K62].
  - **DL 78/2026**: commercial concealment ("fronting"), reported to take effect in early 2027 [K22].
  - **DL 61/2026**: maritime establishments and floating units, 44 articles. This is vessel and small-craft regulation, **not** bills of lading [K65].
- **Implication (inferred):** a stand-alone "Electronic Transferable Records" decree-law, or an amendment to Maritime Law Arts 176–178, needs no parliamentary debate. It requires a ministry sponsor (MOCI, Ministry of Justice, or the Ministry of Communications with CAIT) and Council of Ministers approval.

---

## 2. Electronic Transactions Law No. 20 of 2014 and its Executive Regulations

### 2.1 Instruments and timeline

| Instrument | Date | Notes |
|---|---|---|
| Law No. 20 of 2014 on Electronic Transactions | Issued at Al-Seif Palace 11 Feb 2014 (11 Rabi' al-Akhir 1435) [K1] | 46 articles in 8 chapters. The explanatory memo says it follows the "model law adopted by the United Nations" [K1]. Art. 44 required the executive by-law within 6 months. Art. 46 says effective on publication, while the memo says effective on approval of the by-law [K1]. |
| Executive Regulations: Resolution No. 48 of 2014 | Published and effective 4 Jan 2015 [K6][K7] | 30 articles in 10 chapters [K6]. **CONFLICT on issuer:** Global Compliance News calls it a "Ministerial Resolution" [K7]; one search summary called it a Council of Ministers decision (UNVERIFIED); Chambers links the law and regulations to the **Central Agency for Information Technology (CAIT)** [K8]. |
| UNCITRAL listing | Kuwait 2014, MLEC notes (a) and (d) | (a) "Except for the provisions on certification and electronic signatures"; (d) "influenced by the Model Law" [K11]. |
| **Decree-Law No. 148 of 2025** amending Law 20/2014 | Issued 23 Oct 2025. Published in the Official Gazette and in force 2 Nov 2025 [K3]. Reported by Al-Anba on 3 Nov 2025 with full text [K2]. | Replaces **Arts 2 and 3 only** [K2]. Al Tamimi describes it as amending "selected provisions" [K5]. **CONFLICT:** GLA says it was "published in the Official Gazette on 23 October 2025" and describes Arts 9 and 19 as "amended" [K4]. The published text replaces only Arts 2 and 3; Arts 9 and 19 are the unchanged 2014 text (inferred from [K2] vs [K1]). |

### 2.2 Scope and exclusions: before and after DL 148/2025

**Original Art. 2 (2014)** [K1]
- Scope: the law "shall govern the electronic records, messages, transactions, documents and signatures related to the civil, commercial and administrative transactions". It also governs disputes over their use "unless the parties agree otherwise or if it is found that another law is applicable".
- Excluded from the law:
  - (A) personal status, endowment (waqf) and wills;
  - (B) real-estate title deeds and the real rights arising from them;
  - **(C) "Promissory notes and negotiable bills of exchange"**;
  - **(D) "Any event that the law requires to be expressed in a written document or to be documented or the making of which is subject to a specific provision in another law."**
- Scholars read exclusion (D) as catching the bill of lading, because Maritime Law Art. 176 requires a written BL [K9].

**New Art. 2 (DL 148/2025), Arabic text** [K2]:
> «ما لم تتفق الأطراف على غير ذلك، تسري أحكام هذا القانون على السجلات، والرسائل والمعاملات والمستندات، والتوقيعات الإلكترونية ذات العلاقة بالمعاملات والتصرفات المدنية والتجارية والإدارية، وعلى كل نزاع ينشأ عن استخدامها، وذلك بمراعاة الأحكام الخاصة لأي منها المنصوص عليها في القوانين الأخرى. ولا يعتد لأي سبب، بإنكار الآثار القانونية للسجلات والرسائل والمعاملات والمستندات والتوقيعات الإلكترونية المشار إليها في الفقرة السابقة».

Working translation:
> "Unless the parties agree otherwise, this law applies to electronic records, messages, transactions, documents and signatures relating to civil, commercial and administrative transactions and dispositions, and to every dispute arising from their use, **taking into account the special provisions for any of them stipulated in other laws**. **The denial of the legal effects** of the electronic records, messages, transactions, documents and signatures referred to in the preceding paragraph **shall not be accepted for any reason**."

**New Art. 3 (DL 148/2025)** [K2]:
> «يكون كل من السجل والمستند، والرسالة، والمعاملة، والتوقيع الإلكتروني في مجال المعاملات المدنية والتجارية والإدارية منتجا لذات الآثار القانونية المترتبة على الوثائق والمستندات الورقية والتوقيعات الكتابية، وتعد مستوفاة جميع الأركان المتطلبة لانعقاد التصرف أو ترتيب أي أثر قانوني آخر، بما في ذلك التسجيل أو الإشهار إذا أنشأت الجهة المنوط بها ذلك سجلا إلكترونيا تقيد فيه البيانات أو المعاملات وفقا للأحكام والضوابط المقررة في هذا القانون، وذلك دون الإخلال بما هو منصوص عليه في أي قانون آخر.»

Working translation:
> "Each electronic record, document, message, transaction and signature in civil, commercial and administrative matters produces the same legal effects as paper documents and written signatures. They **are deemed to satisfy all the elements required to conclude the disposition or produce any other legal effect, including registration or publicity**, if the body charged with that establishes an electronic register in which the data or transactions are recorded in accordance with this law, without prejudice to any other law."

**Explanatory memorandum, key passages** [K2]:
- The old Art. 2 "excluded some types of transactions … even if the parties agreed otherwise". The new Art. 2 is meant to "include — among other things — personal-status matters, waqf and wills, **real-estate title deeds** and the real rights arising from them, **and promissory notes and negotiable bills of exchange**, and other matters".
- Where "a specific law required the document or instrument connected with the transaction to take a particular form, **that must be complied with**".
- New Art. 3 is designed "to ensure that the effect of electronic records … extends to civil, commercial or administrative transactions **for which the laws require writing as an essential element of their validity**".
- Motivation given: COVID-era digitalisation, stronger data protection, security levels and user-verification methods, and enabling "government and private entities to launch new electronic services".

**Analysis (inferred)**
1. **Writing requirement, cured.** Where Kuwaiti law requires "writing" (for example Maritime Law Art. 176 "must be written"), an electronic record now satisfies it.
2. **Form requirements, still binding.** The memo says special form requirements in other laws "must be complied with". Maritime Law Art. 177 (two originals; the carrier's copy stamped "non-negotiable") and Art. 178 (endorsement or delivery) are special form and transfer rules. They are not "writing" rules.
3. **Negotiability.** Bills of exchange and promissory notes are no longer excluded. The Commercial Law's rules on negotiable instruments were not amended to add a "control" concept, however.
   - An electronic bill of exchange is now within the ETL's scope, but its negotiation mechanics are undefined.
   - The same is true, even more so, for a document of title such as an order BL.
4. **Electronic registers.** The "registration or publicity" language supports **state-run electronic registries**, for example a MOCI or KGAC-sponsored eBL title registry. Transfers recorded in a registry "established by the body charged with that" would then have registration effect.
   - This suggests a **registry-model eBL** (a government-designated or licensed central registry) could work in Kuwait **without** a full MLETR adoption. It is the model of Korea's 2007 eBL registry (inferred).
5. **Party autonomy** ("unless the parties agree otherwise") remains. A closed-system rulebook among platform members (the Bolero/essDOCS/CargoX model) can rely on it for inter-member effect.

### 2.3 Key definitions (Art. 1) [K1]

- **Electronic Document or Record:** data "created, stored, extracted, copied, sent, communicated or received completely or partially via electronic means … and can be retrieved in perceivable form".
- **Creator:** the person who sends or creates the record. A party that only provides "receiving, processing or saving" services is **not** a creator. This protects platform intermediaries (inferred).
- **Automated Electronic System:** software designed to act or respond "without the intervention or supervision of any natural person". Relevant to smart contracts (see Art. 8).
- **Electronic Signature:** any letters, numbers or symbols "listed in, attached to or associated with" a record that identify and distinguish the signer.
- **Protected Electronic Signature:** one meeting the conditions in Art. 19.
- **Electronic Signature Tool:** includes "private keys".
- **Authentication Services Provider:** a natural or legal person "authorized or licensed by the competent authority to issue electronic authentication certificates" and provide related services.
- **Electronic Authentication Certificate:** a certificate from the licensee linking the signature to the person "pursuant to accredited authentication procedures".
- **Time Stamp:** information provided **by the authentication services provider** fixing date and time, "to be deemed an evidence against all".
- **Competent Authority:** the body "which the state assigns" to supervise licences for authentication and signature services.
- **Executive Regulations additions (Art. 1)** [K6]:
  - "Competent authority": the body the **Council of Ministers** entrusts with licensing.
  - **"Root CA" (جذر التصديق)**: a hierarchical model whose root key derives sub-keys used by CSPs.
  - **"Root CA manager" (مدير جذر التصديق)**: the body the Council of Ministers entrusts with managing the root.
  - Public and private keys.
  - "Time service": NTP synchronisation.
  - Interoperability.
  - Encryption algorithm.

### 2.4 Legal effect and evidence provisions (Chapters 2–3) [K1]

| Art. | Rule | Platform relevance (inferred) |
|---|---|---|
| 3 (new) | Equivalence with paper; deemed to satisfy formation elements, registration and publicity [K2] | See §2.2 |
| 4 | No one is obliged to deal electronically without consent. Consent can be inferred from conduct. **Government bodies must consent explicitly** | Customs/OGA integrations need an explicit circular or decision from each agency |
| 5 | Offer, acceptance and amendment may be electronic | Online contracting and T&Cs are valid |
| 6 | A **hard copy** of an e-record is evidence against all (official documents) or against the signer (unofficial), "to the extent" it matches the original, if the conditions of Arts 19–20 are met | Provide certified printouts with verification QR |
| 7 | The Law of Evidence in Civil and Commercial Matters (Decree-Law 39/1980) fills gaps | – |
| 8 | Contracts between **automated systems** are valid. Contracts between a system and a person are valid only if the person knew or should have known a system would complete the action | Smart-contract flows need clear notice to human users |
| 9 | Legal-effect conditions: saved as created or provably accurate; retrievable; identifies creator, sender and date/time; saved "pursuant to the conditions and rules set by the competent authority" | Immutable storage plus the Art. 2(4) metadata below |
| 10 | Transmission metadata need not meet Art. 9. **Storage and retrieval may be outsourced to a person "who obtains a license"** | UNCLEAR which licence (inferred: possibly CITRA cloud or CSP licensing) |
| 11 | Attribution to the creator; rules on notice of non-issuance and duplicates | Key-compromise and repudiation workflow |
| 12 | Acknowledgement of receipt rules | Delivery receipts on transfers |
| **13** | An e-record **is not binding on the addressee if the creator precludes retrieval, printing, storing or maintaining it** | Must allow export/download/print |
| 14 | E-records may be kept as evidence and bind the parties, unless another law requires written evidence | – |
| 15–16 | Time of sending/receipt (entry into a system outside the sender's control); **place** of sending/receipt = headquarters, or the one most connected to the transaction | Useful for conflict-of-laws clauses |
| **17** | A **time-stamp affixed by the authentication services provider** on an e-signed record is evidence of the date and time of creation, sending and receipt | Blockchain time ≠ statutory time-stamp unless provided by a licensed provider (inferred) |

**Executive Regulations, storage and retrieval (Arts 2–4)** [K6]
- Storage must respect rules for traditional records, keep the "original nature and all original data", and follow agreed retention periods.
- **Every electronic record must contain, at a minimum:**
  - (a) creator information;
  - (b) sender information if different;
  - (c) addressee information;
  - (d) reference or transaction number and its nature;
  - (e)–(g) date and time of creation, sending and receipt "according to the time service or time-stamp or as agreed" under Art. 15;
  - (h) resend, amendment, cancellation or acknowledgement information.
- **Art. 3** requires an audit log of every access or change.
- **Art. 4** requires need-to-know access controls and privacy standards for staff.
- (Chambers summarises Art. 2 in the same way [K8].)

### 2.5 Electronic signatures (Chapter 4) and technical controls

**Law 20/2014** [K1]
- **Art. 18.** An e-signature cannot be denied effect merely for being electronic. **Only the protected signature** has "the same effect allocated to the written signature" under the Law of Evidence, provided the technical controls are observed.
- **Art. 19 (protected signature)** requires all four of:
  1. the signatory can be identified;
  2. the signature is exclusively linked to the signatory;
  3. it is created with a secure tool under the signatory's exclusive control at signing;
  4. any change to the signed data, or to the data–signatory link, is detectable.
- **Art. 20.** A person relying on a protected signature must present the **certificate** showing validity. The relying party must take steps to verify it, subject to any agreement or prior dealings.
- **Art. 21.** Signatory duties: take care; notify without delay of misuse; keep certificate data accurate.

**Executive Regulations Art. 5: conditions for the evidential force of a protected signature** [K6]
1. It must be linked to a **certificate from a licensed CSP**, containing at a minimum:
   - issuer information and the CSP's signature "according to the **X.509 v3** standard";
   - signature type, serial number and scope;
   - signing date per time-stamp, and validity period;
   - the public-key algorithm per the CSP's certificate policy and CPS;
   - usage scope, liability limits, and confidentiality terms for the signer's identity data (name and full address).
2. The certificate must be valid at the time of signing.
3. The signer's identity data must be intact and consistent with the certificate.
4. If signing uses the signer's own data system, the logical and technical link must be sound.
5. There must be a minimum technical and administrative set-up ensuring control of the signing process.
6. The signer must comply with the CSP's procedures.

The article also covers:
- **Precautions:** safeguard the certificate; use tamper-resistant technology per the competent authority's rules; optional third-party audit; report misuse.
- **Relying-party verification:** check that the certificate comes from a licensed CSP and is valid; check the data matches the certificate; check there are no warnings.

**Executive Regulations Art. 6** [K6]
- A signature is "protected and accredited" if the creation tool is exclusive to the signer, changes to the signature or the signed information after signing are detectable, and it **cannot be copied from the medium on which it was created**.
- Item 3 is missing from the published numbering.

**Implications (inferred)**
- A CargoX-style **platform-held key per user** (keys created and held by the platform) is unlikely to count as a "protected" signature. It fails "exclusive control" and "licensed CSP certificate". It would be at most a **simple electronic signature**: valid, but with evidential weight left to the court.
- **PACI Mobile ID signatures**, or a certificate from a licensed or accredited CSP, are the way to reach "protected" status.

### 2.6 Certification service providers (CSPs), root CA and foreign certificates

**Law 20/2014** [K1]
- **Art. 22.** The competent authority licenses and supervises CSPs, sets standards, handles complaints and gives technical opinions in disputes.
- **Art. 23.** **PACI, "in coordination with the competent authority, shall supervise the construction, design and management of the infrastructure of both the electronic authentication and signature in the State of Kuwait".**
- **Art. 24.** No certificate-issuing activity without a licence. The competent authority **may approve foreign competent authorities**, whose certificates then have the same evidential strength as local ones.
- **Art. 25.** Cancellation or suspension for violations.
- **Art. 37(B).** Issuing certificates or providing authentication services without a licence: up to 3 years and KD 5,000–20,000.
- **Art. 38.** False data in a licence application or breach of licence terms: up to 1 year and KD 1,000–10,000. The explanatory memo says KD 3,000–10,000, a **minor CONFLICT** inside [K1].

**Executive Regulations, Chapter 4: CSP licensing and supervision (Arts 7–20)** [K6]
- **Art. 7, requirements:**
  - secure key generation;
  - confidentiality to the competent authority's security level;
  - high-grade infrastructure for issuing, renewing, suspending and revoking certificates, key management, and "best global" information-security standards;
  - **validation data available to all parties with direct links to CRLs**;
  - archiving, migration and continuity plans;
  - **a technical certificate from the Root CA manager** approving the link to the national root.
- **Art. 8.** Contracts, procedures and prices must be approved by the competent authority. An **exit plan** is required.
- **Art. 9.** Guarantees and insurance set by the authority.
- **Art. 10.** Full responsibility to customers, including for outsourced resources.
- **Arts 11–12.** Transfers and mergers need approval. Periodic audit is run by the Root CA manager with the authority.
- **Arts 13–20:**
  - breaches and interoperability suspensions (the CSP must fix within one week);
  - investigations completed within 1 week, extendable by 1 week;
  - remediation within 1 month, extendable to 3 months;
  - revocation grounds;
  - continuity duties: notify customers within 5 working days and migrate them to another licensed CSP;
  - licence extensions capped at 6 months.

**Executive Regulations, Chapter 5: accreditation of foreign CSPs (Arts 21–23)** [K6]
- Accreditation is possible if **any one** of these holds:
  1. Kuwait has approved the CSP in a treaty in force;
  2. it meets Art. 7 requirements (items 1–4);
  3. it is licensed in its home country **and there is an agreement between the foreign licensing body and the Kuwaiti competent authority**.
- The authority decides within **60 days**; silence means refusal.
- Accreditation lasts **4 years** or the treaty term, whichever is shorter.
- **Art. 22.** Foreign certificate classes are mapped to Kuwaiti equivalents.

**Gaps**
- Which body the Council of Ministers designated as "competent authority" and as "Root CA manager" was not confirmed. Candidates are CAIT, PACI, CITRA or MOCI (UNVERIFIED).
- **No public list of licensed Kuwaiti CSPs, and no foreign accreditation (for example of UAE, Saudi or EU qualified trust service providers), was found.**
- In practice PACI's Civil ID and Mobile ID PKI is the de facto national signing infrastructure (inferred from Art. 23 [K1] and [K14]).

### 2.7 Government use (Chapter 5) [K1][K6]

- **Art. 26.** Any government entity may:
  - accept filings in electronic form;
  - **issue permits, licences, decisions or approvals as e-records**;
  - accept e-payments;
  - run e-tenders.
- **Art. 27.** Each entity may prescribe formats, **the "type of the required electronic signature"**, attachment formats, controls, and rules for sending paper documents.
- **Executive Regulations Art. 24.** Entities must announce paper-document requirements on the same web page. They may reuse data held by another agency instead of requesting paper, **and may issue certified electronic true copies** of paper documents to standards set by the competent authority.
- **Implication (inferred):** Art. 26(B) is the legal basis for **electronic OGA permits, electronic certificates of origin and electronic release notes**. KGAC or MOCI circulars under Art. 27 would fix the signature type (for example PACI or protected) for filings through a private platform.

### 2.8 Electronic payment (Chapter 6) [K1][K6]

- **Arts 28–31.** E-transfer is a valid means of payment. Financial institutions must follow CBK Law 32/1968 and AML Law 106/2013, protect customers and banking secrecy, and follow liability rules for unauthorised entries. CBK issues the rules (penalties under Law 32/1968 Art. 85).
- **Executive Regulations Art. 28** defers entirely to CBK instructions. See §7.

### 2.9 Privacy and data protection (Chapter 7) [K1][K6][K8]

**Scope**
- Arts 32–36 bind "governmental bodies, agencies, public institutions, **companies**, non-governmental bodies or employees".

**Rules**
- No unlawful access, disclosure or publication of personal data held electronically concerning "positional affairs, personal status, health status or elements of the financial disclosure", without consent or a reasoned judicial order (Art. 32).
- Purpose must be stated and collection kept within it.
- Data subjects have a right of access and to an official extract (Art. 33), subject to a national-security exception.
- Requests from third parties are decided within 30 days (silence = rejection), with a complaint route (Art. 34).
- Prohibited: unlawful collection or processing, or processing without consent; secondary use.
- Required: accuracy and updating, and protective measures (Art. 35).
- Right to correct or delete inaccurate data (Art. 36).

**Executive Regulations**
- Arts 25–27: requests by the data subject or legal representative only, after paying fees. "Deletion" is only for correction, and prior data must be retained unused.
- Art. 29: **KD 0.250 fee** for data from government records (free between government bodies).

**Penalties**
- Violating Art. 32 or Art. 35(a)–(b): up to 3 years and KD 5,000–20,000, plus confiscation (Art. 37(F)).
- Liability extends to managers (Art. 39).
- First-offence settlement for KD 1,000 (Art. 42).
- Judgments are published (Executive Regulations Art. 30).

### 2.10 What DL 148/2025 did *not* do (inferred from comparing [K1] and [K2])

- It did not add transferable-record, "control" or "singularity" rules.
- It did not designate a trust-services regulator, nor add eIDAS-style qualified trust services (compare UAE Federal Decree-Law 46/2021; see note 12).
- It did not amend the CSP licensing chapter or the privacy chapter.

---

## 3. Bills of lading under Kuwaiti law and eBL recognition

### 3.1 Maritime Commercial Law (Decree-Law No. 28 of 1980): provisions found

Direct text of the Law could not be retrieved (MOJ PDF 404). The articles below come from two peer-reviewed Kuwait-focused papers [K9][K10].

| Art. | Content (as quoted or paraphrased by source) |
|---|---|
| **176** | "The maritime contract of carriage shall be made in a form of bill of lading and must be written" [K9] |
| **177** | "The bill of lading shall be drawn on two originals, one shall be handed over to the shipper and the other to the carrier and shall be stamped by a non-negotiable seal" [K9] |
| **178(1)** | "The bill of lading shall be negotiated by endorsement, whether it is a nominal or Order Bill of Lading". No date of endorsement required. **Bearer bills transfer by mere delivery** [K10] |
| **178(3)** | The carrier may not raise against an endorsee-holder the defences it had against previous holders (a "holder in due course"-like rule), except those based on the BL itself [K10] |
| **179(3)** | Shipper indemnifies the carrier for inaccurate particulars. The carrier cannot contest particulars against anyone except the shipper [K10] |
| **183** | The BL is proof between carrier and shipper and towards third parties. Contrary proof is allowed between carrier and shipper but **not** against third parties [K10] |
| **185(1)–(2)** | The holder may claim delivery at the agreed time and place. If the consignee does not take delivery, the carrier may ask the interim-relief judge to deposit the goods with a trustee [K10] |
| **193** | Holder's claim for loss, damage or delay [K10] |

**Doctrinal state** [K10]
- Kuwaiti Maritime Law "does not outline the rules governing the negotiability of both the Order Bill of Lading and the Nominal Bill of Lading". Nor does it define the holder's position.
- The authors propose:
  - **assignment rules** (Civil Code Decree-Law 67/1980, Arts 364–371) for nominal (straight) BLs;
  - **subrogation** for order BLs.
- Court of Cassation cases cited:
  - 496/2001 (7 Jun 2001);
  - 710/2001 (27 Oct 2002);
  - 765/2002 (18 Oct 2003);
  - 732 and 737/2003 (23 Jun 2004), on transfer of a marine insurance policy "along with the bill of lading";
  - 56/2005 (18 Jun 2006).
- The authors recommend that Kuwait copy **UAE Maritime Law 2023 Art. 163(2)–(3)**:
  - an electronic BL has the same force and is "tradable through electronic means";
  - it is valid if the system identifies the legitimate holder, is secure, and lets the possessor prove possession.

### 3.2 Would an eBL be recognised in Kuwait? (inferred analysis)

| Issue | Pre-Nov 2025 | Post DL 148/2025 |
|---|---|---|
| Is an electronic BL within the e-law at all? | Arguably excluded by Art. 2(D) (written-form requirement) [K9] | **Yes, within scope.** Art. 2(D) was deleted and denial of legal effect is barred [K2] |
| Does an e-BL satisfy "must be written" (Art. 176)? | No | **Yes.** New Art. 3 deems writing and formation elements met. The memo expressly targets writing-as-validity requirements [K2] |
| "Two originals", "non-negotiable stamp" (Art. 177) | Paper concept | **Still unresolved.** The memo keeps special form requirements. There is no "original" or "singularity" rule for e-records beyond Art. 9 integrity [K1][K2] |
| Transfer by endorsement or delivery (Art. 178) | Possession-based | **Unresolved.** There is no "control" equivalent to possession. An electronic "endorsement" is probably an e-signature (valid), but "delivery" of a bearer eBL has no statutory analogue |
| Document of title effects (Art. 183, holder in due course, Art. 178(3)) | Paper | Depend on transfer being effective. **Legally uncertain** |
| Registry model | – | New Art. 3 gives **registration/publicity effect** where "the body charged" keeps an electronic register. A designated eBL registry could work, but no body has been designated [K2] |
| Contractual (closed-system) eBL | Possible between members under party autonomy (Art. 2 "unless the parties agree otherwise") | Same, and strengthened by the ban on denying legal effect. Still **cannot bind non-members** (for example a court-appointed trustee, a third-party purchaser, or customs) |
| Foreign governing law (for example English law and ETDA 2023) | Needs a choice-of-law analysis under Law 5/1961 on foreign-element relations (listed in the ETL preamble [K1]). Not researched | Same. Kuwaiti courts may still apply Kuwaiti mandatory rules on delivery at a Kuwaiti port (gap) |

**Bottom line (inferred)**
- **Non-negotiable eBLs, sea waybills and electronic delivery orders:** usable now.
- **Negotiable (order or bearer) eBLs** for Kuwait imports: usable in practice under a rulebook and English law or ETDA, as major lines and banks already do elsewhere. There is residual Kuwaiti-court risk on title transfer and delivery.
- **Kuwaiti-law negotiable eBLs** need either:
  - (i) an MLETR-style decree-law (Arts 10–11 on "control" and a reliable method), or
  - (ii) a designated electronic BL register under new Art. 3, **plus** targeted amendments to Maritime Law Arts 176–178.

### 3.3 Status of UNCITRAL and other instruments for Kuwait (UNCITRAL pages accessed 2026-09-30 [K11])

| Instrument | Kuwait status |
|---|---|
| MLEC 1996 | **Listed: 2014**, notes (a) "except for the provisions on certification and electronic signatures" and (d) "influenced by" |
| MLES 2001 | Not listed |
| MLETR 2017 | **Not listed.** Current list: Bahrain 2018, Belize 2021, China 2025, France 2024, Kiribati 2021, Marshall Islands 2025, Mauritius 2025, PNG 2022, Paraguay 2021, Singapore 2021, Timor-Leste 2024, UAE ADGM 2021, UK 2023 |
| ECC 2005 | Not a party (Bahrain and Saudi Arabia are) |
| Hamburg Rules 1978 | Not a party (no GCC state is) |
| Rotterdam Rules 2008 | Not a party (no GCC state is) |
| New York Convention 1958 | **Party:** accession 28 Apr 1978, in force 27 Jul 1978 (reservation (a)) |
| Hague Rules 1924 | **Party:** 1969 laws signed by Amir Sabah Al-Salem [K12]; note 12 records accession on 25 Jul 1969 [K13] |
| WCO Revised Kyoto Convention | Acceded in 2017 (WCO SG, 30 Mar 2018: "accession to the Revised Kyoto Convention and Istanbul Convention last year") [K40] |

### 3.4 Moves toward MLETR or eBL law in Kuwait

- **Government:** no draft ETR law, MLETR task force or ministerial statement was found (search budget exhausted before an exhaustive Arabic search; see gaps).
  - DL 148/2025's emphasis on "commercial papers" and "electronic registers" is the only official movement, and it is indirect [K2].
  - DL 61/2026 (maritime establishments) does not touch BLs [K65].
- **Academia:**
  - Alawneh (Kuwait International Law School), *KU Journal of Law* vol. 48 no. 2 (June 2024), "The Application of UNCITRAL MLETR in Kuwait" [K9]. He urges MLETR adoption "following the path of Bahrain, Singapore and ADGM", either by amending Law 20/2014 or by a new ETR law. He also urges a **GCC-level unified EDI platform "such as … Bolero"**.
  - Al-Daboubi, Aljarallah and Al-Qheiwi, *Lex Portus* 11(5) (published 30 Nov 2025) [K10]. They recommend adopting UAE Art. 163-style eBL provisions.
- **Regional benchmarks** (detail in note 12):
  - Bahrain Law 55/2018 (MLETR);
  - UAE Federal Maritime Law 43/2023 Art. 163 (eBL; in force 29 Mar 2024);
  - Oman RD 39/2025 (new ETL without exclusions);
  - Qatar draft MLETR law;
  - Saudi Arabia's ZATCA BL-endorsement e-service.

### 3.5 Commercial Law (Decree-Law 68/1980): other points

- Art. 23 sets the 49% foreign-ownership cap and the agency requirement [K24].
- Law 1/2024 reportedly amended Art. 24 to let foreign companies open a branch without a local agent (UNVERIFIED, low-reliability source [K68]).
- The Commercial Law's negotiable-instrument and documentary-credit provisions were not reviewed (gap).

---

## 4. Digital identity, e-signature infrastructure and KYB data

### 4.1 PACI and the Civil ID PKI

- PACI runs the civil registry: Law 22/1982 on the civil information system is cited in the ETL preamble [K1].
- Civil ID smart cards carry embedded PKI certificates used for authentication and digital signatures. This rests on vendor descriptions [K18] and is consistent with Art. 23 [K1].

### 4.2 Kuwait Mobile ID ("Hawyti" / "My Identity")

- **Functions** [K14]:
  - ID verification by QR;
  - authentication to government and **non-government** e-services;
  - **"Digital Signature of electronic documents and transactions"**;
  - a credential wallet (driving licence, birth certificate, vehicle registration, children's Civil IDs, AFYA insurance card) with QR verification.
- **Eligibility** [K14]: citizens and residents over 5 with a valid Civil ID (more than one month left); new residents. Article-20 (domestic worker) residents are eligible. One device per person. Usable abroad.
- **Verification levels** [K14]:
  - **"High"** (self-registration via the phone and NFC read of the Civil ID): ID verification, **medium-level** authentication, wallet. **No signing.**
  - **"Qualified"** (enrolled at a PACI self-service kiosk): adds **strong** authentication and **digital signature**.
  - Kiosks are in NBK (5), KFH (16), Boubyan (5), KIB (5), Burgan (3), Al Rajhi, ABK (5), CBK (4) and PACI HQ (19) [K14].
- **Change on 9 Jul 2026:** PACI launched **activation of the e-signature service directly in the app**, with no kiosk visit [K16].
  - It needs a valid Civil ID, a passport and the app.
  - **Phase 1 is Kuwaiti citizens only.** Other categories come in later phases.
  - Implication: **expatriate staff at forwarders, shipping agents and banks still need kiosk enrolment for signing** (inferred).
- **Published "Service Providers"** (organisations integrated with Mobile ID) [K14]:
  - Banks: KFH, Boubyan, NBK, Kuwait Credit Bank, Al Rajhi, Ahli United, CBK;
  - Government: Ministry of Justice, **MOCI**, Insurance Regulatory Unit;
  - Telcos: Zain, STC, Ooredoo;
  - Others: Kuwait College of Science and Technology, Aman Exchange, Al-Sayer Group, **Ci-Net** (credit bureau), Kamco Investment, **KCCI**, **Sahel**, the **e-Stamp** application.
- **How private integration works** (vendor description; UNVERIFIED as to PACI's current terms) [K15]:
  - Obtain **written permission from PACI**.
  - Obtain PACI's **SDK**.
  - Build separate test and production integrations with PACI's API servers.
  - Users need at least medium ("High" verification) security; signing needs the kiosk or "Qualified" level.
  - Three authentication patterns:
    1. the organisation scans the user's QR;
    2. the user scans the organisation's QR;
    3. a push notification is triggered by the Civil ID number.
  - Signing flow: the organisation's request is signed with an **organisation key issued and signed by PACI**. PACI verifies it and pushes it to the user's app. On approval "the document's hash is … signed using PACI's Private Key", which is verifiable via PACI APIs.
  - **This suggests a server-side or remote-signing model operated by PACI.** Whether it meets Art. 19 "exclusive control" and Executive Regulations Art. 5 "licensed CSP certificate" is an **open legal question**. PACI's statutory role under Art. 23 makes it the de facto accepted national scheme (inferred).
- **Sahel** is the unified government app. PACI and ministries keep adding services, for example the PACI civil-registration certificate on 20 Jul 2026 and Ministry of Finance state-property payments on 9 Jul 2026 [K16][K17]. Sahel is itself a Mobile ID service provider [K14].
- **Implication (inferred):** a Kuwait platform should:
  - (a) integrate Mobile ID for login and signing of Kuwait-resident individuals;
  - (b) map each signer to a company through MOCI authorised-signatory data;
  - (c) keep a separate foreign-party identity route (eIDAS/UAE Pass/LEI/vLEI or KYB vendor) for non-residents.

### 4.3 National root CA and licensed CSPs

- The Executive Regulations define a national **Root CA** and a Council-of-Ministers-designated **Root CA manager**. Every licensed CSP must obtain the Root CA manager's technical approval to chain to the national root [K6].
- **Not found:** the designation decision, the root certificate or CPS, or any list of licensed CSPs or accredited foreign CSPs (gap).
- KPA's FY2026-27 tender plan includes "deployment of an electronic signature platform" [K51]. Government agencies are building their own signing platforms, probably on PACI or national PKI (inferred).

### 4.4 MOCI company registry and commercial licence data (KYB)

- **MOCI e-services** [K19] include:
  - the Smart Commercial License;
  - company formation via the **Kuwait Business Center**;
  - "Electronic services for managing the commercial registry";
  - the AML/CFT department portal and **goAML** notifications for DNFBPs;
  - UBO guidance, and **Circular 9/2026 on reporting inaccurate UBO information**;
  - Ministerial Resolution 25/2025 (AML violation matrix for DNFBPs);
  - the certificate-of-origin portal.
- **Smart licence:** in Nov 2025 MOCI directed all government agencies to verify commercial licences via an **embedded barcode**, as the primary electronic verification method [K20].
  - Implication: the platform can machine-verify licence data by barcode or QR at onboarding (inferred). **No public MOCI KYB API was found** (gap).
- **Shareholder registers** are not public for WLLs, single-person companies or unlisted KSCs; only listed companies are public [K23]. KYB will therefore rely on the counterparty's documents, MOCI verification and UBO declarations (inferred).
- **UBO regime** (MOCI Decision 4/2023, effective 1 Apr 2023 [K67]):
  - amended by **Resolution 37/2026 (16 Apr 2026)**: no licence granted or renewed without UBO compliance; fines of **KD 1,000–10,000**; fines also for persons knowingly registered as a false UBO [K21];
  - a further **Ministerial Decision 156/2026** reportedly cut the filing window from 60 to **15 days** and added nominee-arrangement notifications (GLA summary; UNVERIFIED text) [K22].
- **DL 78/2026 on commercial concealment** (anti-"fronting"): criminalises hidden foreign ownership and extends liability to management, with whistle-blower rewards; reportedly effective early 2027 [K22].
  - Implication: nominee "Kuwaiti partner" structures for the operator are risky. Use KDIPA 100% ownership instead (inferred).

---

## 5. Data protection, cloud and cybersecurity

### 5.1 Map of the regime (as of Sep 2026)

| Layer | Instrument | Who it binds | Key points |
|---|---|---|---|
| General baseline | Law 20/2014 Arts 32–37 plus Executive Regulations 25–27 [K1][K6] | Government bodies **and companies** holding personal data electronically | Consent, purpose, accuracy, security, access/correction; criminal penalties |
| Cybercrime | Law 63/2015 [K8] | Everyone | Unauthorised access: 6 months / KD 500–2,000. Aggravated to 3 years / KD 3,000–10,000 (personal data), and to 10 years / KD 5,000–20,000 for government systems when data is altered or disclosed, covering bank-account data too |
| Telecom privacy | **CITRA DPPR, Decision 26/2024** (effective 19 Feb 2024, repealing 42/2021) [K8][K27] | **CITRA licensees only** (telecoms, ISPs, public-network operators) | Consent; purpose; security; users informed of transfers abroad; **breach notice to CITRA and users within 24 hours** [K8]. (The 2021 version had a 72-hour rule per a secondary source; UNVERIFIED) |
| Data classification (repealed) | CITRA Data Classification Policy v2.3 [K28], **repealed by CITRA Decision 34/2024 (Feb 2024)** [K27][K8] | Was: public and private entities | 4 tiers. Tier 3/4 encryption in transit. Former rule: Tier 4 must be stored in Kuwait; Tier 3 hybrid allowed [K8] |
| **National data classification** | **NCSC Decision 1/2025, "Regulation of the National Framework for Data Classification"** (Al-Kuwait Al-Youm issue 1761, 19 Oct 2025; repeals NCSC Decision 7/2023) [K33][K32] | Government, military, security and public entities, **plus private bodies designated by NCSC** under Decree 37/2022 | Classify all data. **Prior NCSC approval to process or transfer sensitive data outside Kuwait** ("Accreditation and Approval Policy", Forms 5 and 6, possible bilateral meetings). Aligned with ISO 27001/27701 and NIST SP 800-60 [K33] |
| Emergency cloud track | **NCSC External Circular 1/2026** [K32] | Same "concerned entities" | Temporary exception: transfer and process via **approved cloud providers (Google Cloud, Microsoft)** after filing **Form 7**. NCSC decides within 24 hours. The full classification document is due within 4 months. Linked to "regional instability" [K32] |
| Cyber baseline | **NCSC Decision 2/2026, National Basic Cybersecurity Controls (NBCC)** (5 Apr 2026) [K31] | Civil government agencies, military, security, **critical private-sector institutions** | Mandatory minimum controls, including a **cloud security appendix**; annual self-assessment; **18 months** to comply (to about Oct 2027) |
| Cloud providers | **CITRA Cloud Computing Regulatory Framework (v2.4)** plus "Cloud Service Providers Regulations and Commitments" [K8][K34] | CSPs licensed by CITRA; data-centre owners; public-sector subscribers; **private subscribers hosting government data** | Annual CITRA operational licence. Proof of owning or operating a Kuwait data centre via a local entity. MOCI activity licence. **Not available to foreigners** except through a Kuwaiti entity or KDIPA. Privacy-policy content rules (cookies, third parties, data relocation on M&A, exit and deletion). Data-hub tariff Resolution 67/2022 [K34] |
| Payments sector | CBK e-payment Instructions 2023 [K54] | CBK-registered PSPs and e-money issuers | **Prior written CBK approval for outsourcing a cloud service provider**; CBK cybersecurity and BCP instructions |
| Digital commerce | **DL 10/2026** (published 1 Mar 2026) [K62] | Online sellers and platforms dealing with Kuwait consumers | Art. 32 applies NCSC standards; Art. 28 requires CBK-licensed PSPs; 5-year retention of influencer records |

### 5.2 What must stay in Kuwait? (inferred synthesis; note the CONFLICT)

- **No general localisation law exists** for private-sector personal data after Feb 2024. Chambers 2026 says localisation is "not generally addressed" and transfers default to Law 20/2014 consent rules [K8].
- **CONFLICT:** trade.gov (last published 23 Apr 2026) still says tiers 3 and 4 "must not be hosted or stored outside Kuwait" and that government-entity data is tier 4 [K29]. This appears **stale**: it cites the repealed CITRA policy.
- **But** for anything touching **government data** (customs declarations, OGA permits, KGAC or KPA data feeds), NCSC Decision 1/2025 applies to the government counterparty and to designated private entities. Transfers abroad of "sensitive" data need NCSC prior approval [K33][K32]. GLA describes the combined effect as information flows that are "traceable, accountable, and **primarily local**" [K30].
- **Practical architecture (inferred):**
  - Host the Kuwait instance (documents, personal data, government-linked filings) **in Kuwait** or on an **NCSC-approved hyperscaler** region or configuration.
  - Put only **hashes or proofs on a public or permissioned chain**, never personal data or document content.
  - Keep cross-border document exchange (for example with CargoX, UAE or Egypt corridors) **party-initiated and consented** under Law 20/2014 Art. 32.
  - Seek NCSC classification sign-off early if the platform will be "designated" or will host government data.

### 5.3 Hyperscalers and government cloud

- **Google Cloud**
  - Strategic alliance with the Government of Kuwait: 5 Jan 2023 press release [K35].
  - Region announcement: 24 Jan 2023. "When it opens…", with the Government of Kuwait and Alshaya as anchor customers; no date given [K35].
  - April 2025: partnership with the Minister of State for Communications (Omar Al-Omar) on a **national digital integration platform** connecting government systems [K69].
- **Microsoft**
  - 6 Mar 2025: agreement signed by **CAIT and CITRA** for the "first Azure Region in Kuwait" ("AI-ready").
  - It also includes a Technology Innovation Hub (AI Innovation Center, Cloud Center of Excellence) and Copilot across government [K36].
  - GLA (Nov 2025) adds planned "AI-enabled data center capabilities … a center for cloud auditing" [K30].
- NCSC's emergency circular names **Google Cloud and Microsoft** as approved providers [K32].
- **Region go-live status as of 2026-09-30: not verified** (gap).

---

## 6. Customs, trade facilitation and government trade documents

### 6.1 Legal base

- **GCC Common Customs Law**, applied in Kuwait by **Law No. 10 of 2003**: 17 sections, 178 articles, plus Rules of Implementation [K38][K37]. Articles relevant to the platform [K37]:
  - **Art. 30 (sea):**
    - all imported goods must be in the manifest;
    - a single manifest per load, signed by the master, with ship name and nationality, goods types and weights, packages and marks, **consignor and consignee names**, and ports of loading;
    - the original manifest is produced on entering the customs zone;
    - on berthing the master submits the cargo manifest, stores and crew list, passenger list, the list of goods for this port, and "all the shipping documents which the customs office may require".
    - **Art. 30(e) on timing: the English reference text says within "sixty-three hours from the time the ship enters the seaport, excluding official holidays".** This looks like a translation artefact (possibly Arabic "36 hours"). **UNVERIFIED; check against the Arabic text** [K37].
  - **Art. 31:** manifests of irregular vessels, vessels without a local agent, and sailing ships must be endorsed by customs at the port of loading.
  - **Art. 36:** land manifest submitted "immediately upon arrival".
  - **Arts 38–39:** air manifest delivered on arrival.
  - **Art. 41:** export manifest and exit permission.
  - **Art. 44:** containers and pallets per DG instructions; no splitting of consignments without approval.
  - **Art. 46: "The Administration may use Electronic Data Interchange (EDI) in customs clearance."**
  - Chapter VII fines cover non-submission or late submission of manifests.
- **Tariff:** the GCC Integrated Customs Tariff with **12-digit codes** has applied since 1 Jan 2025 [K47].
- **Implication (inferred):** the law allows but does not *mandate* advance electronic manifests. Pre-arrival obligations would come from KGAC instructions (like Instruction 24/2026 for land) or a GCC Customs Union Authority decision.

### 6.2 KGAC systems

- **GCS / MicroClear** [K39]:
  - In **Feb 2005** KGAC awarded **Global Clearinghouse Systems** (a JV majority-owned by Agility/ICS) a **25-year BOT** to modernise and run Kuwait Customs IT. That implies an end date around **2030** (inferred).
  - Scope: software, hardware, network, data centre, **cargo computerisation (manifest, declaration, inspection, risk management, revenue collection)**, messaging and security.
  - Over 90% of declarations are cleared electronically. "All the major freight forwarders and expediters, including major airlines and sea-borne carriers use MicroClear".
- **System URL notified to WTO:** "Kuwait Customs System https://cs.kgac.gov.kw". An OGA-release login exists at kgac.gov.kw/Oga/Login (search index) [K45].
- **Single window:** WCO noted "progress with Single Window implementation" in March 2018, along with the "Golden Sector Companies" trusted-trader scheme (a precursor to AEO) and plans for a Cargo Targeting System [K40].
  - The WTO TFA notification says "all restriction and prohibition are configured against each HS code items, also the restriction or prohibition agency is defined … During the clearance process satisfying the OGA approval is a must" [K45]. OGA approvals are embedded in the customs system.
  - The brand name **"Mubaasher Single Window"** appears only on an aggregator site (UNVERIFIED) [K45-alt].
- **GCC customs link, phase 1:** live 2 Jan 2026 with the GCC Customs Union Authority. It exchanges declaration data and supporting documents among all GCC states over the Gulf network [K44].
- **Pre-clearance (land):** **Customs Instruction No. 24 of 2026** (KUNA, 13 May 2026) [K41][K42]:
  - importers or agents may file electronically **before arrival**;
  - the **declaration auto-cancels if goods do not arrive within 30 days**;
  - aimed at land ports and truck waiting times.
- **Sea pre-arrival "Bayan":** a Kuwaiti forwarder's blog (3 Jun 2026) says the "Kuwait Single Window lets you file Bayan before your vessel berths at Shuwaikh" and that GCC-origin certificates must be present before submission [K43]. **Low reliability; not confirmed by KGAC.**
- **Corridors** (from note 12):
  - UAE–Kuwait Virtual Trade Corridor MoU (AD Ports/Maqta ATLP–KGAC, 4 Apr 2022);
  - Saudi–Kuwait land customs technical link for pre-arrival data at Al-Khafji/Al-Ruqai (reported 3 Aug 2026) [K13].
- **Comparator:** Saudi ZATCA made **advance manifest and declaration mandatory for sea imports from 29 Oct 2025** [K66]. Kuwait has not announced this (as far as found).

### 6.3 Import documentation practice (trade.gov, last published 29 Apr 2026) [K46]

- Import licensing via MOCI. **Importers of licensed products must be Kuwaiti citizens or Kuwait-based brokers.** Licences are valid for 1 year and cover multiple shipments. Industrial items need Public Authority for Industry (PAI) licences.
- **Only local agents may clear goods at customs**, with a letter of representation and an end-user letter.
- Required documents: commercial invoice (1 original + 2 copies, legalised by a chamber of commerce); **certificate of origin** (1 + 2, legalised); packing list (stamped); **bill of lading, 3 copies**, showing shipper, consignee name and address, destination, goods, charges, **the number of BLs in the set**, and the on-board acknowledgement.
- **"The import license holder's name must appear on the bill of lading, and they must be a Kuwaiti national."**
- **Implication (inferred):** eBL data fields must carry the Kuwaiti import-licence holder. Customs and OGA workflows assume a licensed broker/agent role, so the platform should serve brokers, not replace them.

### 6.4 Other government agencies (OGAs) notified to WTO [K45]

| Agency | Role for imports |
|---|---|
| **Public Authority for Food and Nutrition (PAFN)** | Food import and release procedures manual (pafn.gov.kw/AR/ProceduresManual). Downloadable forms include export fitness certificates for the GCC/Arab states, veterinary health certificates for export, and a **halal food import guide (Aug 2025)** [K64] |
| Public Authority for Agriculture Affairs and Fish Resources (PAAF) | Agricultural, veterinary and plant permits |
| **Public Authority for Industry (PAI)** | Industrial licences, standards and conformity (ksm.pai.gov.kw); also rules of origin for industrial goods |
| Ministry of Health | Customs clearance e-service for medical products (eservices.moh.gov.kw/SPCMS) |
| Kuwait Ports Authority (KPA) | Container search, port tariffs |
| **Ministry of Commerce and Industry (MOCI)** | Rules of origin; **certificates of Kuwaiti origin** |
| **KCCI** | Rules of origin and document legalisation |
| CITRA | Type approval of radio equipment [K45-alt] |

### 6.5 Certificates of origin

- **MOCI "Online portal for Certificate of Origin Services"** [K49]:
  - online issuance, amendment, cancellation, extra copies, and invoice stamping;
  - conditions: product made in Kuwait with value-added per the relevant trade agreement, and a valid factory or company licence;
  - handled by the Export Development / International Relations Department;
  - processing time **5–10 minutes**; fees depend on invoice value.
- **Volume, Q2 2026** [K48]: **4,989 certificates, KD 481.6m** of non-oil exports, KD 25,000 in fees.
  - GCC: 4,381 certificates, KD 351.8m.
  - Arab states: 591 certificates, KD 23.1m.
  - EU and Americas: 15 certificates, KD 106.8m.
- **KCCI:** a "Signature Authentication" service for documents submitted by members to official bodies [K50], and legalisation of invoices [K46]. No KCCI **electronic** CoO was found (gap). KCCI is a Mobile ID service provider [K14].
- **Implication (inferred):** e-CoO in Kuwait is already a **government-issued electronic record** (Art. 26(B)). Platform integration means MOCI API or portal access plus verifiable PDF/QR. **Gap:** whether MOCI CoOs carry a digital signature verifiable abroad, and whether GCC partners accept them paperless.

### 6.6 Kuwait Ports Authority (KPA) and the port community system

- A 2020 interview with the KPA Director General announced a **Port Community System** "window" linking KPA, KGAC, the Ministry of Interior, shipping companies and cargo owners. It also mentioned an online "Port Gateway" and that e-manifest document services had started [K52][K53].
- **KPA tender plan FY2026-27** (Al-Rai via Hellenic Shipping News, 24 Jun 2026) lists 17 projects, including **enterprise content management and electronic archiving, "deployment of an electronic signature platform"**, primary and backup data centres, and DWDM links between ports and HQ [K51].
- **Status of an operational PCS in 2026: not verified** (gap).

---

## 7. Financial regulation relevant to trade finance and payments

### 7.1 CBK electronic payment regime

**Instrument:** **Resolution No. 45/471 of 2023 promulgating the Instructions Regulating the Electronic Payment of Funds** (CBK Board, 14 May 2023; repeals Resolution 44/430 of 2018). Basis: Law 32/1968, AML Law 106/2013 (as amended by Law 24/2016), **ETL 20/2014**, and Companies Law 1/2016 [K54].

**Registration:** the activity (e-payment, e-money, payment-system operation) may not be carried on without **entry in the CBK Register**. Local banks are exempt (Art. 3) [K54].

**Categories** [K54]:

| Category | Legal form | Minimum paid-up capital | Key limits |
|---|---|---|---|
| Small e-payment service provider | KSC or WLL | KD 50,000 | No e-money, no BNPL; average monthly volume ≤ KD 8m |
| Large e-payment service provider | KSC | KD 250,000 | No e-money, no BNPL |
| Small e-money service provider | KSC or WLL | KD 100,000 | Per customer ≤ KD 1,500 stored and ≤ KD 1,500 per month; float ≤ KD 1m; average daily balance ≤ KD 800k; average monthly volume ≤ KD 8m |
| Large e-money service provider | KSC | KD 1,000,000 | Per customer ≤ KD 5,000 stored and ≤ KD 5,000 per month |
| E-payment system operator | KSC | KD 2,000,000 | Operates a retail payment system |

**In scope (Art. 7):** acquiring, direct debit, issuing payment instruments, e-money, BNPL, limited-purpose e-money, and anything else the Governor designates [K54].

**Out of scope (Art. 8)** [K54] includes:
- payments through a **commercial intermediary authorised under commercial agreements on behalf of the payer or the payee — "and not both"** (examples: delivery platforms, rent collection);
- single-issuer closed-loop value;
- securities settlement and clearing systems;
- cheques;
- intra-group payments.

**Conduct:** CBK cybersecurity instructions, data confidentiality, BCP, **prior CBK approval for material outsourcing or cloud**, incident reporting, secrecy (the Art. 30 area), and AML/CFT compliance (Art. 27) [K54][K55].

**Later measures**
- CBK added 5 providers to the register on 7 Apr 2024 and 7 on 24 Nov 2024 (CBK press releases; titles via search) [K56].
- A **June 2025 circular** on the "Electronic Payment Services Gateway System" makes providers legally responsible for uploaded documents, restricts who may upload, and requires annual fit-and-proper reviews [K55].

**Implication (inferred):** a document platform that invoices its own fees is not a payment service. A platform that collects freight, duties or trade payments **on behalf of both sides** (escrow-like), or holds balances, likely needs CBK registration or a bank or PSP partner.

### 7.2 KNET, instant payments, sandbox and open banking

- **KNET** (the Shared Electronic Banking Services Company) is the national switch. The **WAMD** instant-payment service runs through K-Net under CBK supervision [K70]. **Details UNVERIFIED.**
- **Regulatory sandbox:** CBK launched it in 2018 [K71]. It is now part of the **Wolooj** innovation hub [K57].
- **Open Banking:** a draft Open Banking Regulatory Framework was published for **four weeks' consultation on 4 Jun 2025**. A fintech was already testing open-banking services in Wolooj. Roll-out will be phased after testing [K57].
- **DL 10/2026 Art. 31** creates a separate **MOCI digital-commerce sandbox** for business models "not covered by existing legislation" [K62]. This is potentially relevant for a novel eBL model (inferred).

### 7.3 AML/CFT and KYB

- **Law 106/2013** on AML/CFT [K54]:
  - amended by Law 24/2016 [K54];
  - amended by **DL 76/2025**, which replaced Art. 25 (Council of Ministers implements UNSC Chapter VII resolutions on the Foreign Minister's recommendation) and added **Art. 33 bis** (fines of **KD 10,000–500,000 per violation** of targeted-sanctions decisions) [K59].
- **FATF/MENAFATF mutual evaluation** (FATF adoption June 2024; MENAFATF Oct 2024; published 8 Oct 2024) [K58]:
  - "adequate legal and supervisory framework" but "serious shortcomings in delivering effective outcomes";
  - technical compliance: 9 C, 20 LC, 9 PC, 2 NC;
  - effectiveness: 7 moderate, 4 low;
  - enhanced follow-up: the 1st report was adopted Nov 2025; the 2nd re-rated R.6, 7, 8, 24, 26, 28 and 38.
- **MOCI** supervises DNFBPs (goAML, violation matrix Resolution 25/2025, sector guidance) [K19].
- **Implication (inferred):** the platform itself is probably neither a financial institution nor a DNFBP unless it handles funds. However:
  - banks will rely on its KYB for trade-finance document flows;
  - trade-based money laundering (TBML) red flags on BL and invoice data (unusual routing, over- or under-invoicing) are a selling point;
  - sanctions screening of parties and vessels is expected given Art. 33 bis;
  - collect UBO data aligned with the MOCI regime.

### 7.4 Trade finance and CMA

- CBK rules specific to documentary credits or eUCP, and the Commercial Law's documentary-credit articles, **were not reviewed** (gap).
- The Capital Markets Authority (Law 7/2010) is relevant only if eBL-backed receivables or tokens are offered as securities or investments. Its current stance on virtual assets was not researched (gap).

---

## 8. Licensing needed to operate the platform in Kuwait

### 8.1 Corporate vehicle and foreign ownership

- **Default:** foreign investors may not own **more than 49%** of a Kuwaiti company (Commercial Law 68/1980 Art. 23) [K24][K23].
- **KDIPA route (Law 116/2013):**
  - up to **100%** foreign ownership in non-restricted sectors via an **investment licence** for a WLL, KSC, single-person company or **branch**, or a representative office (market study only) [K24];
  - KDIPA scores applications on Kuwaiti jobs, technology transfer, training, local suppliers, SME support, diversification and novel technology [K24];
  - incentives: **income-tax exemptions or holidays of up to 10 years** and customs-duty exemptions [K24];
  - KDIPA-licensed entities are **exempt from the 3-year track-record and prior-government-project conditions** for tender classification (CAPT By-laws Art. 19(8)) [K24];
  - Law 7/2025 lets KDIPA-licensed entities own real estate needed for operations [K24];
  - the first wholly foreign-owned single-person company was IBM in 2015 [K24];
  - KDIPA reported **US$725m** of new FDI in FY2024-25 [K23].
- **Negative list** (Council of Ministers Decision 75/2015, 26 Jan 2015; Official Gazette 1221, 1 Feb 2015) [K25]:
  - extraction of crude petroleum; extraction of natural gas;
  - coke-oven products; fertilisers and nitrogen compounds; gas manufacture and distribution;
  - real estate (except privately operated building-development projects);
  - security and investigation; public administration and defence; membership organisations;
  - labour recruitment, including domestic labour.
  - **IT, software and trade-document platforms are not excluded.** KDIPA's site lists "IT, Software Development & Technology" as a promoted sector [K25].
- **Company forms** [K23]:
  - WLL: 2–50 partners, minimum capital **KD 1,000**;
  - single-person company: 1 owner, KD 1,000;
  - KSC: at least 5 shareholders, typically ≥ KD 10,000, 2-year founder lock-up;
  - formation takes about **4–5 weeks**;
  - activities needing sector approval (for example CMA) take longer.
- **Companies Law 1/2016 amendment (Decree 106/2024):**
  - WLL extraordinary general meetings: a second meeting has a quorum of more than 50%;
  - resolutions need more than 50% of capital (previously 75%);
  - protect minority foreign partners contractually [K26].
- **Anti-fronting:** DL 78/2026 (reportedly from early 2027) makes nominee structures criminal [K22].

### 8.2 Licensing and registration matrix (inferred unless cited)

| Activity of the platform | Licence or registration | Authority | Basis |
|---|---|---|---|
| Operating any business | Commercial licence (smart licence) with an IT or e-platform activity; UBO filing | MOCI | [K19][K20][K21] |
| 100% foreign ownership | Investment licence | KDIPA | Law 116/2013 [K24] |
| Online commercial activity toward Kuwait users | **Registration under DL 10/2026 Art. 3** (applies to activity "dealing in goods, providing services, advertising, or exchanging data" by electronic means). Mostly consumer-oriented; applicability to B2B document platforms is **unclear** | MOCI | [K62]. **CONFLICT on commencement:** GLA says one month after implementing regulations (due within 1 year) [K62]; Al-Rai says 6 months after publication [K63] |
| Issuing signing certificates or time-stamps to users | **Authentication services licence** (or use PACI or a licensed CSP instead) | "Competent authority" (designation unconfirmed) | Law 20/2014 Arts 24, 37(B); Executive Regulations 7–20 [K1][K6] |
| Storing records for others "if required by law to be saved" | Possibly a licence under Art. 10 ("a person who obtains a license in storing and retrieving documents") | Unclear | [K1] |
| Hosting in Kuwait / SaaS for public sector or government data | CITRA cloud licence or registration (annual); data-centre ownership rules | CITRA | Cloud Framework [K34][K8] |
| Government-data handling; being designated or critical | NCSC data classification approval; NBCC compliance within 18 months | NCSC | Decisions 1/2025, 2/2026 [K33][K31] |
| Mobile ID login or signing | Written permission, SDK, test and production onboarding | PACI | [K15] |
| Collecting or settling payments for users | CBK Register (PSP or e-money) or partner with a bank or PSP | CBK | Resolution 45/471 of 2023 [K54] |
| Filing customs declarations as an agent | Customs broker or agent status (only local agents clear goods) | KGAC | [K46]. The platform should act as a **technology provider to licensed brokers** |
| Telecom services (none expected) | CITRA licence (would trigger the DPPR) | CITRA | [K8] |

### 8.3 Local partner

- **Not required with a KDIPA licence** [K24].
- Otherwise a Kuwaiti majority (≥ 51%) or an agent is required. The 2024 branch-without-agent reform is UNVERIFIED [K68].
- Government-facing contracts (KGAC or KPA procurement) follow the Public Tenders Law 49/2016. KDIPA status helps [K24].
- Kuwaitisation quotas were **not researched** (gap).

---

## 9. Disputes: courts, arbitration, jurisdiction clauses and electronic evidence

### 9.1 Courts and jurisdiction (Chambers Litigation 2026, updated 2 Dec 2025) [K60]

- **Structure:** Court of First Instance (with commercial circuits), Court of Appeal, and **Court of Cassation** (final, on points of law). There are separate commercial, labour, administrative and family courts.
- **Timing:** full three-tier litigation takes about 2–4 years; arbitration takes about 3–6 months to an award.
- **Jurisdiction over foreigners (CCPL, Decree-Law 38/1980, Arts 24–27):** Kuwaiti courts have jurisdiction if the foreign defendant has a chosen domicile in Kuwait, the case concerns property in Kuwait, or the **obligation arose, was performed or was to be performed in Kuwait**. Submission to jurisdiction also confers it (Art. 26).
  - **Implication (inferred):** a foreign exclusive-jurisdiction clause will not reliably oust Kuwaiti courts for delivery or cargo claims at Kuwaiti ports. **Arbitration clauses are the more reliable forum-control tool.**
- **Foreign judgments:** recognition by a lawsuit (CCPL Art. 199 conditions: competent court, no conflict with Kuwaiti public order or morality). The **Riyadh Arab Agreement for Judicial Cooperation** also applies.

### 9.2 Arbitration [K60][K11]

- **Laws:**
  - the Judicial Arbitration in Civil and Commercial Matters Law, **Law 11/1995 as amended by Law 12/2013**;
  - **CCPL Arts 173–188**;
  - there is no UNCITRAL Model Law arbitration statute, and practitioners call for reform.
- **Art. 173:** a valid agreement must be **in writing**, define the disputes covered, and be made by parties with capacity. Criminal and labour matters are non-arbitrable; agency and distributorship disputes are generally arbitrable.
  - Under new ETL Art. 3, an arbitration clause accepted electronically (click-through T&Cs) should meet "writing" (inferred). **Use a protected (PACI) signature for high-value members.**
- **Art. 179:** the arbitrator gives notice of the first session within 30 days. **Absent agreement, the award is due within 6 months.**
- **New York Convention:** Decree-Law 10/1978 [K60]. Accession 28 Apr 1978, in force 27 Jul 1978 [K11]. Enforcement requires an Arabic translation, the agreement, and authenticity certificates [K60].
- **Recommendation (inferred):** platform rulebook disputes should go to institutional arbitration seated outside Kuwait (for example ICC or LCIA, DIAC or ADGM-AC) or at a KCCI centre (**not researched**), with a Kuwaiti-law carve-out for customs and regulatory matters.

### 9.3 Electronic evidence

- **Statutory position** [K1][K6]:
  - equivalence (Art. 3);
  - hard copies (Art. 6);
  - the Evidence Law fills gaps (Art. 7);
  - attribution rules (Art. 11);
  - retention as evidence (Art. 14);
  - **licensed time-stamp** (Art. 17);
  - **protected signature** equals a handwritten one (Art. 18);
  - Executive Regulations Art. 5 lists what a court or relying party checks: licensed CSP, valid certificate, matching data, no warnings.
- **Academic view:** Prof. Mahmoud Abdel Rahman Mohamed (KILAW, 2019) finds Kuwaiti rules broadly aligned with comparative laws and UNCITRAL on the evidential authority of e-documents (Art. 9) and e-signatures (Art. 19). He proposes amendments to strengthen security [K61].
- **Case law:** no Court of Cassation rulings on blockchain records, e-signature disputes or eBLs were found (gap). The Cassation cases found concern paper BL and insurance assignment [K10].
- **Platform evidence pack (inferred):**
  - for each document and transfer, export a signed PDF;
  - the Executive Regulations Art. 2(4) metadata;
  - the access log (Executive Regulations Art. 3);
  - certificate chains (Mobile ID or CSP);
  - an independent time-stamp;
  - the blockchain anchor proof;
  - an expert-report template for court-appointed experts (Kuwaiti courts use experts heavily; Chambers notes the court-managed evidence process) [K60].

---

## 10. Synthesis: a legal architecture for a Kuwaiti CargoX-equivalent (inferred)

1. **Regime A: Kuwaiti-law electronic records (available now).** Invoices, packing lists, sea waybills, delivery orders, arrival notices, e-CoO references, OGA permits and customs data. Legal basis: Law 20/2014 as amended by DL 148/2025. Signatures via PACI Mobile ID (protected) or simple e-signatures with a strong audit trail.
2. **Regime B: negotiable eBL (available now under contract and foreign law).**
   - A member rulebook, relying on party autonomy under Art. 2 and the ban on denying legal effect.
   - Governing law English law or ETDA for the eBL itself; a Kuwaiti-seated or foreign arbitration clause.
   - An "exit to paper" option for Kuwaiti court or delivery disputes.
   - Seek International Group of P&I Clubs acceptance (see note 12).
3. **Regime C: Kuwaiti-law eBL (needs a legal fix).** Advocate one of:
   - (i) **an MLETR decree-law** (Arts 10–11 control; reliable-method criteria modelled on France's Decree 2025-811 or UK ETDA s.2);
   - (ii) **Council of Ministers designation of an electronic BL registry** under new Art. 3 ("registration or publicity"), with MOCI or KGAC as registrar and private platforms as licensed operators;
   - (iii) amendments to **Maritime Law Arts 176–178** mirroring UAE Art. 163(2)–(3).
4. **Trust layer:**
   - designation of the ETL "competent authority" and the Root CA manager;
   - an accreditation route for foreign CSPs (Executive Regulations Art. 21(3) requires an agreement with the foreign licensing body, for example the UAE TDRA or EU trust lists);
   - a PACI API tier for **organisation (seal) certificates**, which do not exist today (gap).
5. **Government filings:**
   - KGAC integration (the GCS BOT to about 2030 is a strategic window; a successor single-window procurement is plausible from about 2028; inferred);
   - an ACI or pre-arrival product modelled on Egypt's Nafeza/ACID and Saudi ZATCA's advance-manifest rules;
   - hooks for the GCC customs link.
6. **Data and hosting:**
   - in-Kuwait or NCSC-approved hyperscaler hosting;
   - hashes only on chain;
   - NBCC alignment;
   - early NCSC classification engagement if handling government data.

---

## Open questions / gaps

1. **Competent authority and Root CA manager.** Which bodies the Council of Ministers designated under the ETL Executive Regulations Art. 1 (CAIT? PACI? CITRA? MOCI?). Whether any private CSP has ever been licensed, or any foreign CSP accredited under Executive Regulations Art. 21.
2. **Issuer of Resolution 48/2014.** Ministerial vs Council of Ministers (CONFLICT [K7] vs search summary; Chambers attributes it to CAIT [K8]).
3. **Implementing measures for DL 148/2025.** Were new Executive Regulations or a circular issued, and does any body now run an "electronic register" with registration effect under new Art. 3?
4. **Direct text of Maritime Law 28/1980 Arts 176–200.** Types of BL, contents, originals, delivery against surrender, letters of indemnity. Text was obtained only via secondary academic quotations [K9][K10].
5. **Government MLETR or eBL initiative.** No draft law, task force or ministerial statement was found. An Arabic search of Kuwait Al-Youm, MOCI and MOJ announcements (2025–2026) is needed; the search budget ran out.
6. **Legal nature of PACI Mobile ID signatures.** Does the remote or server-side signing model (per [K15]) satisfy ETL Art. 19 and Executive Regulations Arts 5–6? Is there a PACI certificate policy or CPS? Are there **organisation or e-seal certificates** for companies?
7. **PACI integration terms for private platforms.** Fees, SLA, approval criteria, and whether non-Kuwaiti-resident users (foreign shippers) can be onboarded at all.
8. **KGAC specifics.**
   - The exact Arabic wording and hours of GCC Common Customs Law Art. 30(e). The English text says "sixty-three hours", which is suspect.
   - Any KGAC advance-manifest or pre-arrival requirement for **sea** cargo.
   - The official name and scope of the "single window" (the "Mubaasher" branding is unverified).
   - Status of the GCS BOT (expiry, renewal, successor tender).
   - Whether KGAC accepts eBLs or electronic delivery orders for release.
   - KGAC's portals were unreachable from this environment.
9. **KPA PCS.** Is a port community system live in 2026? Is there e-DO/e-release integration with shipping agents?
10. **Cloud region status.** Have Google Cloud's Kuwait region and Microsoft's Azure Kuwait region launched? Which configurations are NCSC-approved?
11. **NCSC scope.** Which private entities are "designated" under Decree 37/2022? Would a trade-document platform connected to KGAC be designated or "critical"? The full text of Decision 1/2025 and the approval forms (5, 6, 7) was not read.
12. **DL 10/2026 digital commerce.** Does it apply to B2B document platforms? Status and date of the implementing regulations; the commencement CONFLICT ([K62] vs [K63]).
13. **CBK.** Treatment of platform-mediated trade payments or escrow. Any CBK rules on eUCP or electronic presentation in documentary credits. Kuwaiti banks' eBL acceptance (no Kuwaiti bank eBL transaction found). WAMD and KNET details.
14. **CMA.** Stance on tokenised trade assets or virtual assets. Not researched.
15. **Evidence and case law.** Any Court of Cassation rulings on e-mail/WhatsApp, e-signatures, blockchain evidence or eBLs. Any e-litigation or remote-hearing reforms (none found in Chambers 2026 [K60]).
16. **Conflict of laws.** How Law 5/1961 treats a foreign-law-governed eBL for goods delivered in Kuwait. Mandatory application of Maritime Law provisions (Hague Rules scope).
17. **Kuwaitisation and labour-quota** obligations for a KDIPA-licensed tech company. **Tax** (15% corporate income tax on foreign-owned bodies; any domestic minimum top-up tax) was not researched here.
18. **KCCI.** Does KCCI issue electronic CoOs for re-exports? Does it run an arbitration centre, and what are its rules and fees?
19. **UBO Decision 156/2026.** The text is unverified (known only from a GLA summary title [K22]).
20. **GLA's claim that Arts 9 and 19 were "amended" by DL 148/2025.** The published text shows only Arts 2–3 replaced [K2]. Confirm against the Kuwait Al-Youm PDF.

---

## Sources

Dates are publication or last-update dates where known. "Accessed" means read on 2026-09-30.

- **[K1]** *Law No. 20 of 2014 Concerning Electronic Transactions*, official English translation with explanatory memorandum (issued 11 Feb 2014), hosted by KDIPA (uploaded Aug 2022). https://kdipa.gov.kw/wp-content/uploads/2022/08/%D9%82%D8%A7%D9%86%D9%88%D9%86-%D8%A7%D9%84%D9%85%D8%B9%D8%A7%D9%85%D9%84%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D9%84%D9%83%D8%AA%D8%B1%D9%88%D9%86%D9%8A%D8%A9-20-%D9%84%D8%B3%D9%86%D8%A9-2014-%D9%85%D8%AA%D8%B1%D8%AC%D9%85-%D8%A8%D8%A7%D9%84%D9%84%D8%BA%D8%A9-%D8%A7%D9%84%D8%A7%D9%86%D8%AC%D9%84%D9%8A%D8%B2%D9%8A%D8%A9.pdf
- **[K2]** Al-Anba, «تعديل بعض أحكام قانون «المعاملات» الإلكترونية». Full text of Decree-Law 148/2025 (new Arts 2–3) and explanatory memorandum (3 Nov 2025). https://www.alanba.com.kw/1330866
- **[K3]** EastLaws, "Decree Law No. 148 | 2025 | issued on 23-10-2025 | published on 02-11-2025 | date of entry into force 02-11-2025" (metadata from page title; page behind Cloudflare). https://www.eastlaws.com/legislation-full-text/en/kuwait/decree-law/02-11-2025/no-148?type=1&id=4866911
- **[K4]** GLA & Company (Asad Ahmad, Fahad Al Zouman), "Kuwait Enacts Decree-Law No. 148 of 2025 Amending the Electronic Transactions Law", Legal500 (1 Dec 2025). https://www.legal500.com/developments/thought-leadership/kuwait-enacts-decree-law-no-148-of-2025-amending-the-electronic-transactions-law/ (also https://www.glaco.com/blog/kuwait-enacts-decree-law-no-148-of-2025-amending-the-electronic-transactions-law/)
- **[K5]** Al Tamimi & Co. (Aaron Dikos, Ahmed El Fass, Margaret McKenzie), "Updates to Kuwait's Electronic Transactions Law", Mondaq (Nov 2025). https://www.mondaq.com/contracts-and-commercial-law/1702722/updates-to-kuwaits-electronic-transactions-law
- **[K6]** Al-Anba, «صدور اللائحة التنفيذية لقانون المعاملات الإلكترونية». Full Arabic text of Executive Regulations Resolution 48/2014, 30 articles (4 Jan 2015). https://www.alanba.com.kw/ar/kuwait-news/526218/04-01-2015-%D8%B5%D8%AF%D9%88%D8%B1-%D8%A7%D9%84%D9%84%D8%A7%D8%A6%D8%AD%D8%A9-%D8%A7%D9%84%D8%AA%D9%86%D9%81%D9%8A%D8%B0%D9%8A%D8%A9-%D9%84%D9%82%D8%A7%D9%86%D9%88%D9%86-%D8%A7%D9%84%D9%85%D8%B9%D8%A7%D9%85%D9%84%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D9%84%D9%83%D8%AA%D8%B1%D9%88%D9%86%D9%8A%D8%A9/
- **[K7]** Global Compliance News (Baker McKenzie), "Kuwait: Law regarding Electronic Transactions in force…" (11 Dec 2015). https://www.globalcompliancenews.com/2015/12/11/kuwait-law-regarding-electronic-transactions-in-force-introduction-of-a-concept-akin-to-data-privacy/
- **[K8]** Chambers Global Practice Guides, *Data Protection & Privacy 2026: Kuwait* (GLA & Company; last updated 10 Mar 2026). https://practiceguides.chambers.com/practice-guides/data-protection-privacy-2026/kuwait
- **[K9]** Tariq Shafiq Alawneh, "The Application of UNCITRAL Model Law on Electronic Transferable Records in Kuwait: A Comparative Study", *Journal of Law* (Kuwait University) vol. 48 no. 2 (June 2024). https://journals.ku.edu.kw/jol/index.php/jol/article/download/3039/2869/5029
- **[K10]** Derar Al-Daboubi, Mohammad Aljarallah, Mohammad Ashraf Khalid Al-Qheiwi, "The Legal Framework of the Negotiability of the Bill of Lading under Kuwaiti Maritime Law: A Comparative Study", *Lex Portus* 11(5):7–21, doi:10.62821/lp11501 (published 30 Nov 2025). https://lexportus.net.ua/en/225-uncategories/ctati-vypuska-5-2025/575-al-daboubi-1151; PDF https://lexportus.net.ua/vipusk-5-2025/al_daboubi_1151.pdf
- **[K11]** UNCITRAL status pages (accessed 2026-09-30):
  - MLETR: https://uncitral.un.org/en/texts/ecommerce/modellaw/electronic_transferable_records/status
  - MLEC: https://uncitral.un.org/en/texts/ecommerce/modellaw/electronic_commerce/status
  - MLES: https://uncitral.un.org/en/texts/ecommerce/modellaw/electronic_signatures/status
  - ECC: https://uncitral.un.org/en/texts/ecommerce/conventions/electronic_communications/status
  - Hamburg Rules: https://uncitral.un.org/en/texts/transportgoods/conventions/hamburg_rules/status
  - Rotterdam Rules: https://uncitral.un.org/en/texts/transportgoods/conventions/rotterdam_rules/status
  - New York Convention: https://uncitral.un.org/en/texts/arbitration/conventions/foreign_arbitral_awards/status2
- **[K12]** Kuwait Times, "Today in Kuwait's history" (entry: 1969 laws on joining the 1924 Brussels bill-of-lading convention; undated page, via search). https://kuwaittimes.com/article/44249/kuwait/today-in-kuwaits-history/amp
- **[K13]** Internal: `research/notes/12_ext_ebl_legal_standards_competitors.md`. Hague accession 25 Jul 1969 [S19]; UAE–Kuwait VTC [S101]; GCC link [S102]; Saudi–Kuwait link [S103]; DL 10/2026 [S118].
- **[K14]** PACI Kuwait Mobile ID site (site © 2021; accessed 2026-09-30):
  - Home: https://hawyti.paci.gov.kw/English/Home.aspx
  - FAQ: https://hawyti.paci.gov.kw/English/Faq.aspx
  - Service Providers: https://hawyti.paci.gov.kw/English/ServiceProviders.aspx
- **[K15]** Sharper Software, "Mobile ID (Hawyti) Integration" (vendor page, undated). https://www.sharpersoftware.com/data/mobile-id
- **[K16]** Kuwait Times, "New digital services unveiled: PACI removes kiosk requirement for e-signatures…" (9 Jul 2026). https://kuwaittimes.com/article/46261/kuwait/other-news/new-digital-services-unveiled/; Times Kuwait, "PACI rolls out seamless digital signature activation via 'My Identity'" (9 Jul 2026). https://timeskuwait.com/paci-rolls-out-seamless-digital-signature-activation-via-my-identity/
- **[K17]** Kuwait Times, "PACI launches digital registration certificate service on Sahel" (20 Jul 2026). https://kuwaittimes.com/article/46785/kuwait/other-news/paci-launches-digital-registration-certificate-service-on-sahel/
- **[K18]** eMudhra (vendor), "Kuwait Mobile ID: Features, Benefits & Usage" (7 Mar 2025). https://emudhra.com/en/blog/kuwait-mobile-id-features-benefits-usage-guid; "How PKI Powers Secure Digital Services & E-Governance in Kuwait" (16 Feb 2026). https://emudhra.com/en/blog/pki-kuwait-digital-trust-e-governance
- **[K19]** MOCI, e-services and guidance menu (accessed 2026-09-30). https://www.moci.gov.kw/en/e-service/online-portal-certificate-origin-services
- **[K20]** LexisNexis ME, "Kuwait: Launches Smart Licence System for Business Permits" (14 Nov 2025, citing Al Qabas 10 Nov 2025). https://www.lexis.ae/2025/11/14/kwt-launches-smart-licence-system-for-business-permits/
- **[K21]** Deloitte Middle East, "Kuwait – Updates to Ultimate Beneficial Owner Regulations" (Resolution 37/2026 of 16 Apr 2026). https://www.deloitte.com/middle-east/en/services/tax/perspectives/kuwait-updates-to-ultimate-beneficial-owner-regulations.html
- **[K22]** Mondaq, Kuwait Corporate/Commercial Law listing. GLA summaries of "Ministerial Decision No. 156 of 2026" (UBO) and "Decree-Law No. 78 of 2026 on Combating Commercial Concealment" (accessed 2026-09-30). https://www.mondaq.com/kuwait/corporatecommercial-law
- **[K23]** Legal500 Country Comparative Guides, "Kuwait: Investing In" (2025/26 edition; accessed 2026-09-30). https://www.legal500.com/guides/chapter/kuwait-investing-in/
- **[K24]** Al Tamimi & Co. (Ahmed El Fass), "KDIPA, The Past And The Future", Mondaq (11 Jul 2025). https://www.mondaq.com/corporate-and-company-law/1649694/kdipa-the-past-and-the-future
- **[K25]** Council of Ministers Decision No. 75 of 2015, List of Excluded Direct Investments (26 Jan 2015), unofficial translation hosted by KDIPA. https://kdipa.gov.kw/wp-content/uploads/2021/09/cmd752015.pdf; KDIPA home (accessed 2026-09-30). https://www.kdipa.gov.kw/
- **[K26]** Meysan (Barak AlAjeel), "Kuwait's Companies Law Amendment…" (3 Dec 2024). https://www.meysan.com/kuwaits-companies-law-amendment-a-win-for-local-partners-a-risk-for-foreign-investors/
- **[K27]** GLA & Company, "NEWS ALERT! CITRA repeals its Data Classification Policy under Decision 34/2024, and issues a new set of Data Privacy Protection Regulations under Decision 26/2024" (28 Feb 2024). https://www.glaco.com/blog/news-alert-kuwaits-communication-and-information-technology-regulatory-authority-citra-repeals-its-data-classification-policy-under-decision-34-2024-and-issues-a-new-set-of-data-privacy-prot/
- **[K28]** CITRA, *Data Classification Policy, State of Kuwait v2.3* (PDF; repealed Feb 2024 per [K27]). https://www.citra.gov.kw/sites/en/LegalReferences/Data_Classification.pdf
- **[K29]** US ITA, *Kuwait Country Commercial Guide: Digital Economy* (last published 23 Apr 2026). https://www.trade.gov/country-commercial-guides/kuwait-digital-economy
- **[K30]** GLA & Company, "Kuwait's AI Revolution: Law, Cloud, and Cybersecurity at the Core of Digital Transformation", Legal500 (5 Nov 2025). https://www.legal500.com/developments/?p=53064
- **[K31]** RSM Kuwait, "Kuwait's Mandatory Cybersecurity Baseline: NCSC Decision No. 2 of 2026 (NBCC)" (2026). https://www.rsm.global/kuwait/node/282
- **[K32]** ASAR Legal, "Emergency data transfers from Kuwait: NCSC introduces temporary measures" (2026; read via fetch summary). https://www.asarlegal.com/emergency-data-transfers-from-kuwait
- **[K33]** Wefaq Law, "Kuwait Reinforces Cybersecurity Governance with the 2025 National Data Classification Framework" (page 404 on fetch; details from search-index extract: NCSC Decision 1/2025, Al-Kuwait Al-Youm issue 1761, 19 Oct 2025, repealing Decision 7/2023). https://www.wefaqlaw.com/post/kuwait-reinforces-cybersecurity-governance-with-the-2025-national-data-classification-framework
- **[K34]** Al Tamimi & Co. (Rana Hegazi), "Data centre regulation in Kuwait" (c. 2023). https://turtl.tamimi.com/story/data-centre-regulation-in-kuwait/
- **[K35]** Google Cloud Blog (Tarek Khalil), "A new Google Cloud region is coming to Kuwait" (24 Jan 2023). https://cloud.google.com/blog/products/infrastructure/bringing-a-new-google-cloud-region-to-kuwait; Google Cloud press release (5 Jan 2023). https://www.googlecloudpresscorner.com/2023-01-05-The-Government-of-Kuwait-Selects-Google-Cloud-to-Commence-Nationwide-Digital-Transformation-Roadmap
- **[K36]** Middle East AI News (Carrington Malin), "Microsoft, Kuwait plan new AI-ready Azure region" (6 Mar 2025). https://www.middleeastainews.com/p/new-microsoft-kuwait-azure-region
- **[K37]** GCC Secretariat General, *Common Customs Law of the GCC States, Rules of Implementation and Explanatory Notes* (English reference text, Jan 2003). https://gcc-sg.org/en/MediaCenter/DigitalLibrary/Documents/1274258180.pdf; bilingual Omani edition. https://customs.gov.om/media/tkdjyd2u/law.pdf
- **[K38]** ICNL library, "Kuwait: Law No. 10 of 2003 on the Common Customs Law of the GCC States". https://www.icnl.org/research/library/kuwait_kuwaitcommoncustomsgcc2003/
- **[K39]** ICS (Agility), "Kuwait General Administration of Customs Project" (accessed 2026-09-30). https://icsinspections.com/projects/kuwait-general-administration-of-customs-project/
- **[K40]** WCO, "Modernization of Kuwait Customs in progress" (30 Mar 2018). https://wcoomd.org/en/media/newsroom/2018/march/modernization-of-kuwait-customs-in-progress.aspx
- **[K41]** Kuwait Times / KUNA, "Kuwait Customs launches pre-clearance system to speed up goods release" (13 May 2026). https://kuwaittimes.com/article/43588/kuwait/kuwait-customs-launches-pre-clearance-system-to-speed-up-goods-release/
- **[K42]** Times Kuwait, "Kuwait Customs launches electronic pre-clearance system for land shipments" (19 Jun 2026). https://timeskuwait.com/kuwait-customs-launches-electronic-pre-clearance-system-for-land-shipments/
- **[K43]** Qaf Xpress (forwarder blog; low reliability), "Pre-arrival Bayan: the head start most Kuwait importers don't take" (3 Jun 2026). https://qafxpress.com/blog/pre-arrival-bayan-kuwait-importers-2026-06-03
- **[K44]** LexisNexis ME, "Kuwait: Government Launches GCC Customs-Link System…" (8 Jan 2026, citing Gulf Press 4 Jan 2026). https://www.lexis.ae/2026/01/08/kwt-government-launches-gcc-customs-link-system/
- **[K45]** WTO TFA Database, "Kuwait, the State of: Information for governments and traders" (TFA Art. 1 notifications; accessed 2026-09-30). https://tfadatabase.org/en/members/kuwait/publication-of-information-for-governments-and-traders. [K45-alt] Goods Across Borders, Kuwait page (aggregator; low reliability). https://goodsacrossborders.com/countries/kuwait
- **[K46]** US ITA, *Kuwait Country Commercial Guide: Import Requirements and Documentation* (last published 29 Apr 2026). https://www.trade.gov/country-commercial-guides/kuwait-import-requirements-and-documentation
- **[K47]** KPMG, "Tax Alert: GCC countries implement the GCC Integrated Customs Tariff" (2025; via search). https://kpmg.com/sa/en/insights/tax-insights/tax-alert-gcc-countries-implement-the-gcc-integrated-customs-tariff.html
- **[K48]** Kuwait Times / KUNA, "Kuwait issues 4,989 certificates for KD 481.6m in non-oil exports in Q2" (10 Aug 2026). https://kuwaittimes.com/article/47918/kuwait/other-news/kuwait-issues-4989-certificates-for-kd-4816m-in-non-oil-exports-in-q2/
- **[K49]** MOCI, "Online portal for Certificate of Origin Services" and "Issuance of certificates of origin" (accessed 2026-09-30). https://www.moci.gov.kw/en/e-service/online-portal-certificate-origin-services; https://moci.gov.kw/en/es/c_service/detail/49254/
- **[K50]** Kuwait Government Online, KCCI "Signature Authentication" service page (via search). https://e.gov.kw/sites/kgoEnglish/Pages/Services/KCCI/SignatureAuthentication.aspx
- **[K51]** Hellenic Shipping News (citing Al-Rai), "Kuwait Ports Authority unveils tender programme for FY2026-27" (24 Jun 2026). https://www.hellenicshippingnews.com/?p=1138479
- **[K52]** Jura.lt (Robban Assafina interview with KPA DG Sheikh Yousef Al-Abdullah Al-Sabah), "…Launching the Smart Ports' Project" (c. 2020). https://jura.lt/en/news/10512-sheikh-yousef-al-abdullah-al-sabah-developing-a-new-port-in-southern-kuwait-and-launching-the-smart-ports-project
- **[K53]** Baird Maritime, "Kuwait Ports Authority unveils facility expansion projects" (21 Dec 2020). https://www.bairdmaritime.com/shipping/boxships/kuwait-ports-authority-unveils-facility-expansion-projects
- **[K54]** Central Bank of Kuwait, *Instructions for Regulating the Electronic Payment of Funds*, Resolution No. 45/471 of 2023 (14 May 2023; official English translation). https://www.cbk.gov.kw/en/images/e-payment-instructions-2023-161512_v40_tcm10-161512.pdf
- **[K55]** The Paypers (Paula Albu), "Kuwait Central Bank scales oversight over e-payment providers" (20 Jun 2025). https://thepaypers.com/fraud-and-fincrime/news/kuwait-central-bank-scales-oversight-over-e-payment-providers
- **[K56]** CBK press releases, "CBK Adds 5 New Companies to e-Payment Services Providers… Register" (7 Apr 2024) and "CBK Adds 7 New Companies…" (24 Nov 2024) (titles via search). https://www.cbk.gov.kw/en/cbk-news/announcements-and-press-releases/press-releases/2024/04/202404071100-cbk-adds-5-new-companies-to-e-payment-services-providers-e-money-services; https://www.cbk.gov.kw/en/cbk-news/announcements-and-press-releases/press-releases/2024/11/202411240700-cbk-adds-7-new-companies-to-the-register-of-e-payment-services-providers-e-money
- **[K57]** CBK press release, "CBK issues draft Open Banking Regulatory Framework" (4 Jun 2025). https://www.cbk.gov.kw/en/cbk-news/announcements-and-press-releases/press-releases/2025/06/202506040800-cbk-issues-draft-open-banking-regulatory-framework
- **[K58]** FATF, "Kuwait's measures to combat money laundering and terrorist financing" (MER, published 8 Oct 2024). https://www.fatf-gafi.org/en/publications/Mutualevaluations/MER-Kuwait-2024.html; MENAFATF, 2nd Enhanced Follow-Up Report of Kuwait (via search). https://menafatf.org/sites/default/files/Newsletter/2nd%20EFUR%20of%20Kuwait-%20Report%20-EN%20%281%29.pdf
- **[K59]** Zawya, "Kuwait enhances laws to combat money laundering and terror funding" (DL 76/2025; via search summary). https://www.zawya.com/en/economy/policy/kuwait-enhances-laws-to-combat-money-laundering-and-terror-funding-tdvdgoz6
- **[K60]** Chambers Global Practice Guides, *Litigation 2026: Kuwait* (Taher Group Law Firm, Fawaz Alkhateeb; last updated 2 Dec 2025). https://practiceguides.chambers.com/practice-guides/litigation-2026/kuwait
- **[K61]** Prof. Mahmoud Abdel Rahman Mohamed, "Authority of Electronic Means in Establishing Civil, Commercial and Administrative Transactions in Accordance with the Kuwait Electronic Transactions Law", *KILAW Journal* (posted 15 Oct 2019). https://journal.kilaw.edu.kw/authority-of-electronic-means-in-establishing-civil-commercial-and-administrative-transactions-in-accordance-with-the-kuwait-electronic-transactions-law-a-comparative-study/?lang=en
- **[K62]** GLA & Company, "Kuwait's New Digital Commerce Law: What Businesses Need to Know" (9 Apr 2026). https://www.glaco.com/blog/kuwaits-new-digital-commerce-law-what-businesses-need-to-know/
- **[K63]** Al-Rai, «صدور مرسوم أميري بقانون لتنظيم العمل في قطاع التجارة الرقمية» and «القانون ينظّم التجارة الرقمية…» (Feb 2026; via search summary). https://www.alraimedia.com/article/1757545/ ; https://www.alraimedia.com/article/1757657/
- **[K64]** PAFN, Procedures Manual / forms page (accessed 2026-09-30). https://www.pafn.gov.kw/AR/ProceduresManual
- **[K65]** Economy Middle East, "Kuwait strengthens maritime safety framework with new law for vessels, floating units" (DL 61/2026; via search summary). https://economymiddleeast.com/news/kuwait-strengthens-maritime-safety-framework-with-new-law-for-vessels-floating-units/
- **[K66]** Al Arabiya, «السعودية تُلزم المستوردين بتقديم "مانيفست" الشحن مسبقًا…» (3 May 2025; ZATCA mandatory advance manifest from 29 Oct 2025, via search summary). https://alarabiya.net/aswaq/saudi-economy/2025/05/03/
- **[K67]** BDO, "Kuwait – Companies now required to identify ultimate beneficial owners" / "UBO regulations in Kuwait effective 1 April 2023" (2023; via search). https://kw-www.bdo.global/en-gb/insights/featured-insights/ultimate-beneficial-ownership-(ubo)-regulations-in-kuwait-effective-1-april-2023
- **[K68]** Moneys Magazine, "Kuwait's Commercial Law Amendment Opens Doors to Foreign Investors" (Law 1/2024 amending Commercial Law Art. 24; low reliability, via search snippet). https://moneysmagazine.com/kuwaits-commercial-law-amendment-opens-doors-to-foreign-investors/
- **[K69]** MEA Tech Watch, "Kuwait Partners with Google Cloud to Launch National Digital Integration Platform" (16 Apr 2025; page 403 on fetch; title and summary via search). https://meatechwatch.com/2025/04/16/kuwait-partners-with-google-cloud-to-launch-national-digital-integration-platform/
- **[K70]** FintechFutures, tag page "Central Bank of Kuwait" (item: "Kuwait's central bank approves launch of new WAMD instant payments system"; page 403 on fetch; via search). https://fintechfutures.com/tag/central-bank-of-kuwait
- **[K71]** Finextra, "Kuwait joins fintech sandbox rush" (2018; via search). https://finextra.com/newsarticle/33039/kuwait-joins-fintech-sandbox-rush
