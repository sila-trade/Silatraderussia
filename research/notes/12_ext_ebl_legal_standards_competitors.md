# 12 — External research: the global eBL / electronic trade document landscape (law, standards, P&I approval, competitors, architectures, market data)

Research date: **2026-09-30**. This is independent web research. The local CargoX corpus (`/home/user/CargoX/research/corpus`) was used only to cross-check CargoX's own claims.
Purpose: map the legal, standards and competitive environment that a **Kuwait-based, CargoX-like electronic trade document platform** has to fit into.

Conventions:
- `[S#]` points to the numbered **Sources** list at the end. Every entry there has a URL and a date: the publication date where known, otherwise the date it was accessed.
- **(inferred)** marks my own analysis or extrapolation rather than something a source states.
- **(unverified)** marks something from memory or a secondary summary that I could not confirm against a primary source in this session.
- **CONFLICT** marks sources that disagree. **STALE** marks information that may be out of date.

---

## 0. Executive summary: what matters for a Kuwait platform

1. **Legal basis is the gating factor, and Kuwait does not have one yet for transferable records.** Kuwait's Electronic Transactions Law No. 20 of 2014, Art. 2, excluded "promissory notes and negotiable bills of exchange", and also anything another law requires to be in writing [S14]. The Kuwaiti Maritime Commercial Law No. 28 of 1980 requires a *written* bill of lading (Art. 176) drawn up in *two originals* (Art. 177) [S18]. **Decree-Law No. 148 of 2025**, published in the Official Gazette on 23 Oct 2025 and in force the same day, widened Law 20/2014 to cover personal status, real estate and **commercial papers (الأوراق التجارية)**. It also gave electronic registers the same effect as paper registration [S15][S16][S17]. None of the available summaries mention an MLETR-style "control/singularity" regime for transferable records, or any amendment to the Maritime Law's writing and two-original rules. So **Kuwait is not an MLETR jurisdiction** (it is absent from UNCITRAL's list [S1]), and a Kuwait-law eBL cannot yet be shown to be "legally recognised as equivalent to paper" (inferred).
2. **Across the GCC:** Bahrain (Law 55/2018, the world's first MLETR adopter [S1][S26]) and the ADGM free zone in Abu Dhabi (2021 [S1]) are MLETR jurisdictions. Onshore UAE recognises eBLs through **Art. 163 of the Maritime Law (Federal Decree-Law 43/2023, in force 29 Mar 2024)**. That article requires the method to identify the legitimate holder, guarantee safety and allow the possessor to establish possession [S27][S28]. Qatar finished a **first draft MLETR-aligned law in July 2025**, which puts it at stage 6 on the ICC DSI tracker [S23]. Saudi Arabia (Electronic Transactions Law M/18 of 2007) and Oman (a new Electronic Transactions Law, RD 39/2025) have general e-transaction laws but no transferable-record provisions I could find [S20][S24].
3. **P&I cover works differently since 20 Feb 2025.** The International Group of P&I Clubs (IG) now "deems approved" any system that (a) permits only e-bills whose governing law recognises them as equivalent to paper, and (b) shows reliability through an independent audit, a supervisory, accreditation or voluntary-scheme declaration, or industry standards [S5]. The IG list currently shows **15 approved + 6 deemed-approved systems**, CargoX included [S4]. For Kuwait this means a new platform can get P&I-compatible status quickly, but *only* for e-bills governed by an MLETR-type law such as English (ETDA), Singapore, Bahrain, ADGM or French law, until Kuwait legislates (inferred).
4. **Interoperability is now contractual as well as technical.** On 4 Jun 2026, five IG-approved platforms (CargoX, edoxOnline, TradeGo, WaveBL, eTEU) adopted the **DCSA Standard Annex for eBL Platform Interoperability v2**, each with IG approval [S53]. It sits on top of the **DCSA PINT 3.0 API** and a **Control Tracking Registry (CTR)** [S52][S57]. A separate ICE–GSBN–IQAX interoperability route uses GSBN as the CTR [S85]. A new Kuwait platform should implement PINT 3.0, CTR support and the Standard Annex from the start (inferred).
5. **Adoption is still early but accelerating.** eBLs were about 1.2% of bills in 2021 [S54], about 11% by Aug 2025 [S61], and **12.8% per DCSA in Nov 2025** [S55]. Nine (now ten) DCSA carriers committed to **50% within five years and 100% by 2030** [S54]. In the Dec 2024 FIT survey, 49.2% of firms used eBLs in some form, but **only 21% of banks** had adopted them [S62].
6. **Two new multilateral instruments.** The **UN Convention on Negotiable Cargo Documents** ("Accra Convention") was adopted by the UNGA on 15 Dec 2025 (res. 80/162) [S42]. It enters into force 180 days after the 10th ratification [S45], and the signing ceremony is planned for Accra on 26 Oct 2026 [S46]. It creates a multimodal negotiable document and its eNCD rules were drafted with reference to MLETR [S42]. Separately, **ISO 5909** (DLT-based eBL business processes and data) was published in January 2026 [S70].
7. **Competitive field.** Serious competitors now have P&I approval, a published legal framework, DCSA v3.0 / PINT, and bank connectivity. Scale leaders include IQAX (**1 million+ eBL transactions** by May 2026 [S84]), GSBN (300,000+ eBLs by Aug 2024 [S86]), WaveBL (500,000+ issuances; website counter, undated), ICE CargoDocs (10,000+ companies, 60 banking groups, 83 countries [S74]) and CargoX (160,000+ companies, 12 million documents since 2018 [S53]). Free or near-free eBL is now a competitive weapon: **CargoX offers free eBL issuance and transfer until the end of 2026** [S98].
8. **Failed networks show what not to build.** TradeLens (closed Q1 2023), we.trade (June 2022), Marco Polo (Feb 2023) and Contour (Nov 2023) were consortium-owned, permissioned networks that failed on neutrality, network effects and revenue, not on technology [S95][S96][S97]. A state-backed Kuwaiti platform has to avoid being seen as a single-owner "digital island" (inferred).
9. **The Middle East corridor context favours a Kuwait platform built for interoperability.** Relevant initiatives include:
   - a UAE–Kuwait virtual trade corridor MoU on AD Ports / Maqta ATLP (Apr 2022) [S101];
   - Kuwait's GCC customs-link phase 1 (2 Jan 2026) [S102];
   - a Saudi–Kuwait customs technical link at Al-Khafji / Al-Ruqai (Aug 2026) [S103];
   - about 70% of Kuwait's port imports originating from Dubai [S104];
   - Abu Dhabi Customs working with GSBN (Jan 2026) [S88] and with CargoX / Shanghai E&P (Dec 2025) [S99].

---

## 1. Legal frameworks

### 1.1 UNCITRAL Model Law on Electronic Transferable Records (MLETR, 2017): core requirements

UNCITRAL adopted MLETR on **13 July 2017** [S3]. It is technology-neutral ("registry, token, distributed ledger or other technology") and does **not** change the substantive law of bills of lading, bills of exchange and so on [S2][S3]. Key provisions, quoted from the official text [S2]:

| Article | Content |
|---|---|
| Art. 8 (writing) and Art. 9 (signature) | A signature requirement is met if "a reliable method is used to identify that person and to indicate that person's intention in respect of the information contained in the electronic transferable record". |
| **Art. 10 (transferable documents or instruments)** | An electronic record meets a legal requirement for a transferable document if (a) it contains the information required in the paper document, and (b) "a reliable method is used: (i) **To identify that electronic record as the electronic transferable record**; (ii) To render that electronic record **capable of being subject to control from its creation until it ceases to have any effect or validity**; and (iii) To **retain the integrity** of that electronic record." Art. 10(2) defines integrity as the information having "remained complete and unaltered apart from any change which arises in the normal course of communication, storage and display". |
| **Art. 11 (control)** | Possession is replaced by control: "a reliable method is used: (a) To establish **exclusive control** of that electronic transferable record by a person; and (b) To **identify that person as the person in control**." Transfer of possession equals transfer of control (Art. 11(2)). |
| **Art. 12 (general reliability standard)** | The method must be "as reliable as appropriate", considering: (i) operational rules; (ii) assurance of data integrity; (iii) ability to prevent unauthorized access; (iv) security of hardware and software; (v) regularity and extent of **audit by an independent body**; (vi) a **declaration by a supervisory body, accreditation body or voluntary scheme**; (vii) any applicable **industry standard**. Alternatively, the method may be "(b) Proven in fact to have fulfilled the function". |
| Art. 13 and Art. 14 | Time and place indications; the location of servers does not create a place of business. |
| Art. 15 (endorsement) and Art. 16 (amendment) | Endorsement data included in the ETR must satisfy Arts 8–9. Amendments must use a reliable method "so that the amended information is identified as such". |
| **Art. 17 and Art. 18 (change of medium)** | Paper can become an ETR and an ETR can become paper through a reliable method plus an inserted statement. The old medium "shall be made inoperative". |
| **Art. 19 (non-discrimination of foreign ETRs)** | An ETR "shall not be denied legal effect … on the sole ground that it was issued or used abroad". Private international law rules are unaffected. |

**Singularity versus uniqueness.** The Explanatory Note (paras 81–85) drops the notion of "uniqueness", because an absolute guarantee of non-replicability "may not be technically feasible". It replaces it with two combined approaches: **"singularity"**, meaning reliable identification of *the* record that entitles its holder to performance, and **"control"**. Their joint effect is "the prevention of unauthorized replication of an electronic transferable record by the system" [S2]. Para 112 notes that the two operate independently: exclusive control over a *multiple* record, or non-exclusive control over a *single* record, are both possible. Para 115 notes that using a third-party service provider does not affect exclusivity [S2]. Paras 65–66 say registry-based systems may require acceptance of system rules, while in token/DLT systems "that lack a centralized operator" consent may be inferred from conduct [S2].

**Implication for design (inferred).** An MLETR-compliant platform has to produce auditable evidence of five things: (1) record identity, i.e. the "the" record versus copies; (2) exclusive control and identification of the controller; (3) integrity across the whole lifecycle; (4) change of medium; and (5) reliability evidence (operational rules, security, audit or certification). Those five map directly onto platform features and certifications (see §4).

### 1.2 MLETR adoption: official UNCITRAL list (accessed 2026-09-30) [S1]

UNCITRAL lists **13 jurisdictions**. The page is "updated whenever the UNCITRAL Secretariat is informed" and carries no date. Years shown are enactment years, not dates of entry into force [S1].

| Jurisdiction | Year | Notes |
|---|---|---|
| **Bahrain** | 2018 | First adopter: Law No. 55 of 2018 on Electronic Transferable Records [S26][S117] |
| Belize | 2021 | |
| China | 2025 | **Bills of lading only**: revised Maritime Code, adopted 28 Oct 2025, effective 1 May 2026 [S36] |
| France | 2024 | Law 2024-537 of 13 Jun 2024 plus Decree 2025-811 [S32][S33] |
| Kiribati | 2021 | |
| Marshall Islands | 2025 | "influenced by" MLETR principles |
| Mauritius | 2025 | **Bills of exchange only** |
| Papua New Guinea | 2022 | |
| Paraguay | 2021 | |
| Singapore | 2021 | ETA amendment in force 19 Mar 2021 [S31] |
| Timor-Leste | 2024 | |
| **UAE – Abu Dhabi Global Market (ADGM)** | 2021 | Free zone only. The ADGM instrument is the Electronic Transactions Regulations 2021 (name unverified) |
| United Kingdom | 2023 | "influenced by" MLETR: Electronic Trade Documents Act 2023 [S30] |

**Jurisdictions with eBL or ETR recognition that are *not* (or not fully) on the UNCITRAL list**, as of 2026-09-30:
- **Germany**: HGB §516(2) has, since the 2013 maritime law reform (reform year from memory), treated an electronic record as equivalent to a bill of lading if it "fulfils the same functions" and authenticity and integrity are ensured. The §516(3) power to issue an implementing ordinance has never been used. ICC Germany commissioned an MLETR-based reform (Lobbyregister entry RV0001828, active 11 Jun 2024 – 5 Jan 2026) [S34].
- **Netherlands**: Act introducing the electronic bill of lading (Kamerstuk 36743). Passed by the Tweede Kamer on 12 Mar 2026 and the Eerste Kamer on 31 Mar 2026, published as Stb. 2026, 140, **in force 1 Jul 2026**. It covers **bills of lading only** ("MLETR-lite") and includes a 3-year review clause for other documents [S35].
- **UAE onshore**: Maritime Law Art. 163 (Federal Decree-Law 43/2023) [S27]. **CONFLICT:** the Dubai Shipping Agents Association says Federal Decree-Law 46/2021 "aligns with MLETR" [S27], but UNCITRAL lists only ADGM [S1].
- **India**: **CONFLICT.** The DCSA/FIT deck of 27 Nov 2025 says "In 2025, India approved the Bills of Lading Act, extending digital recognition" [S55]. Fox Mandal (Jul 2025), however, says the Bills of Lading Act 2025 (Rajya Sabha 21 Jul 2025) "will not result in legal recognition of e-bills of lading" [S39]. essCert's Q1 2026 bulletin describes India's MLETR-aligned legislation as still "proposed" [S41]. Treat India as **not yet MLETR-compliant**.
- **United States**: no MLETR adoption. Electronic documents of title are governed by UCC Article 7 (2003 revision; all states), with **§7-106 "control"** as the functional equivalent of possession and indorsement, and §7-105 for medium change. The 2022 UCC amendments revised the control concept, but I did not verify the detail of §7-106 in those amendments. The federal Pomerene Act has no eBL provisions (unverified) [S40].
- **Japan**: the Legislative Council adopted an outline for Commercial Code amendments (bills of lading) in **Sept 2024**. As of **Sept 2026 no bill had been submitted to the Diet**; the Japan Trade DX Association petitioned the Vice-Minister of Justice on 31 Aug 2026 [S37].
- **Hong Kong**: B2B trade document consultation (29 Dec 2025 – 27 Mar 2026) on amending the Electronic Transactions Ordinance by reference to MLETR. A bill is targeted "within 2026" [S38].
- **Thailand**: bill amending the Electronic Transactions Act to adopt MLETR principles (reported Q2 2026) [S41].
- **Qatar**: first draft MLETR-aligned law completed in July 2025 [S23].

### 1.3 Momentum metrics: the ICC DSI MLETR tracker

- ICC DSI reports that **62.5% of global exports** now come from economies that have adopted, aligned with, or committed to aligning with MLETR, up from **34.3% in Oct 2023** (GTR, 18 Jun 2026) [S47]. Economies at stages 2–5 account for about 26% of global GDP [S47].
- **Stage definitions** (ICC DSI tracker legend) [S48]: 1 MLETR socialisation → 2 political support (public statements, G20/G7 declarations, trade agreements) → 3 domestic analysis (gaps identified) → 4 readiness assessment (laws requiring amendment assessed) → 5 stakeholder consultation → 6 legislative drafting → 7 passage of legislation → 8 entry into force. The tracker PDF I could access is **undated and STALE (c. 2022)**. In it, Kuwait, Saudi Arabia, Oman and the UAE appear in the long "additional jurisdictions / in progress" list with no stage clearly legible [S48].
- The same article reports a *new* DSI tracker for the **NCD Convention**, with six stages: 28 economies engaged and 10 signatures needed [S47].

### 1.4 GCC status table (as of 2026-09-30)

| State | General e-transactions law | Transferable-record / eBL provision | MLETR status | Transport conventions | Evidence |
|---|---|---|---|---|---|
| **Bahrain** | Legislative Decree 54/2018 on Electronic Communications and Transactions (unverified) | **Law No. 55 of 2018 on Electronic Transferable Records** | **Adopted (2018), first in the world** | – | [S1][S26][S117]. First ICE CargoDocs eBL import into Bahrain: Anglo American → Bahrain Steel, HSBC Bahrain as issuing bank, 23 Jul 2024 [S76] |
| **UAE – ADGM** | ADGM regulations | ADGM ETR regime (2021) | **Adopted (2021)** | – | [S1]. Singapore–ADGM TradeTrust eBL/trade-finance pilot (MAS, IMDA, FSRA, DBS, Emirates NBD, Standard Chartered), Nov 2021 [S29] |
| **UAE – onshore** | Federal Decree-Law 46/2021 on Electronic Transactions and Trust Services (eIDAS-like; repealed Federal Law 1/2006) | **Maritime Law (Federal Decree-Law 43/2023) Art. 163** (in force 29 Mar 2024): a BL "may be issued in any electronic means" with the same effect and tradability. Validity requires a method that (a) can define the legitimate holder, (b) guarantees safety, (c) lets the possessor establish possession. Commercial Transactions Law 50/2022 also cited | Not on the UNCITRAL list (**CONFLICT** with the DSAA's claim) | – | [S27][S28] |
| **Saudi Arabia** | Electronic Transactions Law, Royal Decree M/18 (27 Mar 2007). Art. 3 excludes only (1) personal status and (2) real-property deeds, unless the competent authority approves | None found. The Commercial Maritime Law (2018/2019) eBL article is unverified | No | Not party to Hague-Visby, Hamburg or Rotterdam (per Chambers 2026) | [S20][S21]. ZATCA runs a **free "Transfer of Goods Ownership (Endorsement of Bills of Lading)" e-service**, released 10 Feb 2022, for importer-to-importer or importer-to-agent transfers [S22] |
| **Qatar** | Electronic Commerce and Transactions Law (Decree-Law 16/2010, number unverified), which excludes negotiable instruments | **Draft MLETR-aligned law completed** (ICC Qatar MLETR Taskforce) | In progress, **stage 6** (drafting) since Jul 2025 | – | [S23][S116] |
| **Oman** | **New Electronic Transactions Law, Royal Decree 39/2025** (signed 9 Apr 2025; Official Gazette no. 1591, 13 Apr 2025; in force the next day). Replaces RD 69/2008. Removes the old exclusions (personal status, court procedures, notarisation) but preserves Central Bank of Oman autonomy (Art. 3). Art. 10 treats an electronic document as an "original" if a technically reliable method verifies integrity | No control or transferability provisions found in the text read | No | – | [S24][S25] |
| **Kuwait** | Law 20/2014, amended by **Decree-Law 148/2025** (published in the Official Gazette 23 Oct 2025) | None identified. Maritime Commercial Law 28/1980 Arts 176–177 still require a written BL in two originals | **No** (not on the UNCITRAL list) | **Party to the Hague Rules 1924** (accession 25 Jul 1969) | [S14][S15][S16][S17][S18][S19] |

### 1.5 Kuwait in detail

- **Law No. 20 of 2014 on Electronic Transactions**, official English translation hosted by KDIPA [S14]:
  - **Art. 2** applies the law to electronic records, messages, transactions, documents and signatures in civil, commercial and administrative matters. It excluded: (A) personal status, endowment and wills; (B) real estate title deeds; **(C) "Promissory notes and negotiable bills of exchange"**; **(D) "Any event that the law requires to be expressed in a written document or to be documented or the making of which is subject to a specific provision in another law."**
  - **Art. 3** gives electronic records the same legal effect as writing "whenever carried out pursuant to the provisions of this law".
  - **Art. 4** makes use voluntary, but requires *explicit* consent from government bodies.
  - Arts 19–22: protected signatures and certification services. Arts 26–27: government use. Art. 28: electronic money transfer.
- **Decree-Law No. 148 of 2025** amending Law 20/2014:
  - Al-Jarida (30 Sep 2025) reports the scope now covers "all records, documents, messages, transactions and electronic signatures related to all civil, commercial and administrative dispositions, **including personal status, real estate and commercial papers (الأوراق التجارية)**". It also gives electronic documents equal effect "including **registration and publicity** once the competent authority establishes an electronic register", and states that legal effect may not be denied [S15].
  - GLA & Company cite amended **Art. 9** (conditions for legal effect of electronic documents) and **Art. 19** (protected signatures). They report publication in the Official Gazette on **23 Oct 2025**, in force on publication [S16].
  - Al Tamimi (10 Nov 2025) describe it as amending "selected provisions" [S17].
  - **Gap:** none of these summaries says whether exclusion (D) survived. That matters because it is what keeps the Maritime Law's written-BL requirement outside e-law. None mentions a transferable-record "control" regime either.
  - **Inference:** DL 148/2025 is a strong enabling step for electronic negotiable instruments and state electronic registries. Without MLETR-type Art. 10–11 provisions and a Maritime Law amendment, however, a Kuwait-law negotiable eBL remains legally uncertain.
- **Maritime Commercial Law (Decree-Law No. 28 of 1980)** [S18]:
  - **Art. 176**: the contract of carriage "shall be made in a form of bill of lading and must be written".
  - **Art. 177**: the BL "shall be drawn on two originals, one … handed over to the shipper and the other to the carrier", the latter stamped "non-negotiable".
  - Dr. Tariq Alawneh (Kuwait International Law School), writing in the Kuwait University Journal of Law (June 2024), recommends that Kuwait adopt MLETR, "following the path of Bahrain, Singapore and Abu Dhabi Global Market". He suggests either expanding Law 20/2014 or passing a stand-alone ETR law, and proposes a **GCC-level unified platform** [S18].
- **International conventions:** Kuwait acceded to the **Hague Rules (1924)** on 25 Jul 1969 [S19]. The Hague Rules are silent on electronic records, so equivalence must come from domestic law or contract (inferred).
- **Other recent Kuwaiti digital law (context):** Decree-Law No. 10 of 2026 on digital commerce was reported in Feb 2026 [S118]. I could not access the text, so it is **unverified**.

### 1.6 United Kingdom: Electronic Trade Documents Act 2023 (ETDA)

- Royal Assent 20 Jul 2023 (unverified); **in force 20 Sep 2023** [S30][S6].
- **s.1 "paper trade documents"**: the class is defined by function, "commonly used" in trade or its finance, and includes bills of exchange, promissory notes, bills of lading, ship's delivery orders, warehouse receipts, mate's receipts, marine insurance policies and cargo insurance certificates. This list is from memory; only the functional definition was confirmed.
- **s.2 qualifying criteria** (verbatim [S30]): "a reliable system is used to— (a) identify the document so that it can be distinguished from any copies, (b) protect the document against unauthorised alteration, (c) secure that it is not possible for more than one person to exercise control of the document at any one time, (d) allow any person who is able to exercise control of the document to demonstrate that the person is able to do so, and (e) secure that a transfer of the document has effect to deprive any person who was able to exercise control of the document immediately before the transfer of the ability to do so."
- Other sections: s.3 possession, indorsement and effect; s.4 change of form; s.5–6 exceptions and regulations.
- **Why it matters:** English law governs a large share of international BLs and commodity trade, so an eBL "subject to English law" is IG-compliant under the 2025 deemed-approval test. ICE's IG-approved "Local Law eB/L" (10 Nov 2023) relies on ETDA rather than its DSUA rulebook [S73]. A Kuwait platform could offer English-law eBLs on day one (inferred).

### 1.7 Singapore: Electronic Transactions (Amendment) Act 2021

- Passed by Parliament on 1 Feb 2021; **in force 19 Mar 2021** [S31].
- Inserts **Part IIA "Electronic Transferable Records" (ss. 16A–16S)**. s.16B states that it adopts MLETR [S31].
- Removed the previous exclusion of negotiable instruments, documents of title, bills of lading and similar documents (per the A&G / Rajah & Tann article titles) [S31].
- Singapore's ecosystem includes **IMDA TradeTrust** (§3.10), the **TradeTrust Readiness Programme** (Feb 2026 – Mar 2027) [S90], SGTraDex, Credore, ChainDoX and TradeGo.

### 1.8 France: Law 2024-537 plus Decree 2025-811, a model for secondary regulation

- **Law No. 2024-537 of 13 June 2024** ("loi attractivité", Title II, Arts 14–17) amended the commercial, monetary and financial, insurance and transport codes to create the *titre transférable électronique*. Art. 16 requires a "reliable method" [S32]. Bills of lading may be established, signed, transferred, modified, preserved and delivered electronically under Arts 15–16 [S32].
- **Decree No. 2025-811 of 12 Aug 2025** (JORF no. 0188, 14 Aug 2025; in force the next day) defines that reliable method [S33]. **This is the most detailed statutory specification of an eBL "reliable system" found anywhere**, and it maps well onto Kuwaiti implementing regulations (inferred).
- **Art. 2** requires a process that ensures creation, signature, modification, transfer, preservation and archiving, and meets five objectives:
  1. **Uniqueness (unicité)**: the process must prevent multiple demands for the same obligation by (a) attesting that the eTTE is "the only valid version" and (b) detecting that any other document is not, or is no longer, the valid version.
  2. **Identify the holder** as the person with exclusive control.
  3. **Exclusive control**: only the holder may demand performance, modify or have it modified, or transfer.
  4. **Identify successive signatories and holders**, using eID **certified at eIDAS "substantial" assurance level** (or an equivalent non-EU certification).
  5. **Integrity**: accurately reflect permitted additions, deletions and strike-outs; keep a **history of every action**; be able to produce an **integrity report** from creation. Integrity is presumed if the record is kept by a qualified eIDAS e-archiving service.
- **Art. 3** requires evaluation and **certification by an independent assessment body, issued less than 5 years earlier and without significant reservation**, with detailed findings on each of the five objectives and a **public attestation** carrying a qualified e-signature or seal.
- **Art. 4** covers change of medium: the date, the converter's identity (full legal details) and a notice address, plus a visible electronic fingerprint on paper printouts. A document marked "converted" cannot give rise to obligations.

### 1.9 Other developments

- **China:** revised Maritime Code adopted on 28 Oct 2025, effective 1 May 2026. It contains a new section on electronic transport records whose conditions include reliable identification of issuer and transferee, exclusive control ("only one person … exercises control at any time"), integrity, and an audit trail of transfers, endorsements and amendments [S36]. The CAC and nine other departments issued **Provisions on Promoting and Regulating the Application of Electronic Documents** on 17 Apr 2026, **effective 1 Sep 2026**, which work as an implementing rule [S36][S41].
- **Hong Kong:** HKMA's **Project Ensemble**, which GSBN joined on 28 Aug 2024, is testing **tokenised eBLs** with atomic interbank settlement (HSBC, Hang Seng) [S86].
- **EU:** eFTI (electronic freight transport information) and EMSWe are advancing multimodal data exchange (per a Danish respondent in FONASBA 2025 [S27]). No EU-wide ETR law exists yet (inferred).
- **G7:** in the **Framework for G7 Collaboration on Electronic Transferable Records** (Digital & Tech Ministers, London, 28 Apr 2021), the G7 agreed to "champion" MLETR and map domestic barriers [S51].
- **Trade agreements:** DEPA Art. 2.3(2) ("Each Party shall endeavour to adopt" MLETR) and the Singapore–Australia DEA Art. 8(4) are cited in the ICC DSI tracker [S48]. The WTO E-commerce JSI draft "calls for States to endeavour to adopt domestic legislation consistent with MLETR" [S48]. Whether Kuwait participates in the JSI is **unverified**.

### 1.10 Transport conventions: Hague, Hague-Visby, Hamburg, Rotterdam, and the new NCD Convention

- **Hague (1924) and Hague-Visby (1968/79):** they apply to contracts "covered by a bill of lading or any similar document of title" and say nothing about electronic records, so equivalence depends on national ETR law (e.g. ETDA) or a contractual rulebook (inferred). **Kuwait is a Hague Rules party** [S19].
- **Hamburg Rules (1978):** Art. 14(3) allows a BL signature by "mechanical or electronic means" where local law permits (from memory; unverified). No GCC state is known to be a party (unverified).
- **Rotterdam Rules (2008):** Chapter 3 (Arts 8–10) on "electronic transport records". A negotiable ETR's "issuance" and "transfer" are defined through **exclusive control** from creation until it ceases to have effect. Art. 9 requires procedures for issuance and transfer, integrity, the holder demonstrating holder status, and confirmation of delivery [S43][S119]. **Not in force:** 5 parties (Spain 19 Jan 2011, Togo 17 Jul 2012, Congo 28 Jan 2014, Cameroon 11 Oct 2017, Benin 7 Nov 2019) against 20 required. 21 further states have signed without ratifying [S43]. Its ETR concepts inspired MLETR (inferred).
- **UN Convention on Negotiable Cargo Documents (2025), the "Accra Convention"** [S42][S44][S45][S46][S47]:
  - Adopted by UNGA **res. 80/162 on 15 Dec 2025** [S42]. **CONFLICT:** Hill Dickinson gives 16 Dec 2025 [S44].
  - Creates a **negotiable cargo document (NCD)** for any mode (road, rail, air, sea, multimodal), issued by converting an existing transport document or as a stand-alone NCD (Art. 3).
  - Art. 7(1): "rights … exercisable only by the holder". **Art. 7(4): an NCD is a document of title.** Art. 11: transfer by possession or endorsement. **Arts 12–18: electronic NCDs**, "drafted with reference to" MLETR [S42][S44].
  - Complements, and does not alter, carrier-liability regimes [S42]. Freight-forwarder liabilities are unchanged [S45].
  - **Entry into force 180 days after the 10th ratification** [S45].
  - Signing: **CONFLICT on timing.** Ghana's Shippers' Authority says **26 Oct 2026, Accra** [S46]; Hill Dickinson (Feb 2026) said "summer 2026" [S44]. Treat 26 Oct 2026 as the latest planned date (inferred).
  - The **FIATA eFBL** is marketed as NCD-compatible [S66].
  - For Kuwait, signing and ratifying the NCD Convention would be a fast, treaty-level route to recognising electronic negotiable cargo documents, particularly for the land corridors to Saudi Arabia, Iraq and the GCC. It is complementary to MLETR, not a substitute (inferred).

### 1.11 ICC rules and how banks accept eBLs

- **UCP 600 (2007)** has no electronic presentation rules. Under Art. 20 (bill of lading) and Art. 17 (originals), an LC calling for a "full set of originals" presumes paper (inferred).
- **eUCP** is a supplement to UCP 600, applied only if the credit expressly incorporates it.
  - Version 2.0 took effect on 1 Jul 2019 (as part of the ICC eRules) [S49].
  - **Version 2.1 (effective 1 Jul 2023)** is an alignment with MLETR, "not a revision". It changes **e3(b)**: the definition of "electronic record" now includes an **"electronic transferable record"**, defined as "an electronic record that contains the information that would be required in the equivalent paper document, such as a negotiable bill of lading or an assignable insurance document". It also adds recommendations on SWIFT MT700 fields [S49].
- **eURC 1.1** (supplement to URC 522 for collections) was aligned with MLETR, effective 1 Jul 2023 [S49].
- **URDTT v1.0** (Uniform Rules for Digital Trade Transactions), published and effective 1 Oct 2021. It is technology- and messaging-neutral, targets a fully digital environment including corporates and non-bank financiers, and is built around electronic records evidencing a sale and an electronic payment obligation. Development ran through more than six drafts and over 1,500 comments [S50].
- **How bank acceptance works in practice** (inferred from the rules and market evidence):
  1. The LC must incorporate eUCP 2.1 and name a presentation place or system.
  2. The bank must be able to *receive control* of the eBL, as holder or pledgee, on the same platform or via interoperability, and to endorse or return it.
  3. Examination follows UCP 600 / ISBP 821 on the data. Under eUCP, a single electronic record satisfies an "originals" requirement (eUCP e9; from memory).
  4. The bank's security interest depends on control under the governing law (MLETR / ETDA / UCC §7-106).
- **Market evidence:**
  - **Only 21% of banks had adopted eBLs** and 28% planned to within two years (FIT survey, Dec 2024) [S62].
  - BNP Paribas Canada completed a first eUCP ePresentation on ICE CargoDocs (Q1 2026) [S41].
  - ICE, GSBN and IQAX completed a live cross-platform ePresentation under an eUCP LC (Dec 2025) [S41].
  - HSBC Thailand and China Zheshang Bank did a cross-platform eBL trade-finance deal via GSBN / ICE / IQAX [S85].
  - Trafigura renewed a **US$3.06bn eBL-backed borrowing facility with 29 banks**, using ICE CargoDocs eBLs as collateral (Q4 2025) [S41].
  - WaveBL ran a Swift network-connectivity proof of value with five banks, including **Emirates NBD**, and MSC as issuer [S82].

---

## 2. Industry standards and approvals

### 2.1 International Group of P&I Clubs (IG): approval regime and full current list

**Why it matters.** P&I Club rules have covered liabilities for cargo carried under paperless systems only if the system was **approved by the Group**, and only since 20 Feb 2010. Before then all electronic systems were excluded [S6][S7]. Charter parties that use the BIMCO eBL Clause 2014 oblige owners to use only IG-approved systems (§2.3) [S64]. In practice, carriers need IG approval before they will issue on a platform (inferred). The IG consists of 12 principal clubs (13 before the NorthStandard merger) covering about 90% of ocean-going tonnage [S73][S7].

**New process from 20 Feb 2025** (notice dated 4 Feb 2025) [S5]:
- **Deemed approval** applies to systems that (1) permit "E-bills which are subject to a governing law which gives legal recognition to them as equivalent to paper bills of lading" **only**, and (2) are reliable, evidenced by "an audit by an independent body; or a declaration by a supervisory, regulatory or accreditation body or applicable voluntary scheme; or applicable industry standards". These three routes deliberately mirror MLETR Art. 12(a)(v)–(vii).
- Providers submitting evidence are **listed on the IG website**. Clubs no longer issue circulars.
- Previously approved systems keep their status. The case-by-case route remains for rulebook-based ("contractual") e-bills.

**Full list as published on igpandi.org (accessed 2026-09-30)** [S4]:

| # | Provider | System | T&C / legal framework on file | Status |
|---|---|---|---|---|
| 1 | Bolero International Ltd (WiseTech Global) | The Bolero System | Bolero Rulebook | Approved (2010) |
| 2 | BRITC ETRADE SOLUTION Co., Ltd | BRITC eBL | T&C v1.01 and Contract of Use v1.01 (Mar 2024) | Approved (circulars Apr 2024) [S13] |
| 3 | CargoX | CargoX | Special T&C v1 (10 Feb 2020), v2 (May 2025); **DCSA Standard Annex v2** | Approved (20 Feb 2020) [S7] |
| 4 | Covantis | Covantis eBL powered by Secro | Service Agreement & T&C (15 Oct 2024; 12 Feb 2025); Interoperability Annex v20250603 | Approved |
| 5 | Enigio AB | trace:original™ | SaaS T&C 2026 v4; Extended T&C 2026 v1; Standard Annex 2026 v1; Terms of Use 2026 v1 | Approved (4 Apr 2024, "12th") [S11][S115] |
| 6 | eTEU Technologies Ltd (London) | eTEU eBL Platform | T&C (7 Sep 2022; 22 Sep 2025); **DCSA Standard Annex v2** | Approved (circular 20 Dec 2023) [S12] |
| 7 | E-Title Authority Pte Ltd (Singapore) | e-title system | Electronic Title User Agreement v1.2 | Approved (27 Oct 2015) [S9] |
| 8 | Global Share S.A. (Buenos Aires) | edoxOnline | e-BL T&C (18 May 2018); **DCSA Standard Annex v2** | Approved (11 Jun 2019; 4th system, first blockchain) [S10] |
| 9 | ICE Digital Trade (formerly essDOCS) | ICE CargoDocs | DSUA 2021.1 and 2023.1; ICE Access Agreement 2023.1 and 2024.1 | Approved (2010). "Local Law eB/L" approved 10 Nov 2023 [S73] |
| 10 | IQAX Limited (Hong Kong) | IQAX eBL | T&C (17 Feb 2022; 11 Dec 2025); Interoperable Addendums (6 Dec 2024; 11 Feb 2026) | Approved (2022) [S114] |
| 11 | Korea Trade Network (KTNET) | uLogisHub eBL platform | v1.01 (1 May 2025) | Approved (2025) |
| 12 | Secro Inc. | Secro | Customer Agreement and Standard e-bill (6 Oct 2022; 16 Mar 2023; 13 Nov 2023); SaaS Agreement v20241125; Interoperability Annex v20250603; Core workflow automation v20250828; MSA and Core Agreement v29032026 | Approved (2022/23) [S112] |
| 13 | TradeGo PTE. LTD (Singapore) | TradeGo eBL | User Agreement v1 (15 Dec 2022), v2024.06.12; Amendment No. 1 (**DCSA Standard Annex v2**) | Approved (Jan 2023) [S111] |
| 14 | WAVE (WaveBL, Israel) | WAVEBL | Application & Network Bylaws v1 (20 Dec 2019), v2.0 (1 Dec 2023); **DCSA Standard Annex v2** | Approved (Dec 2019 / early 2020) |
| 15 | Yodaplus Technologies Pvt. Ltd (India) | DocuTrade | T&C (Oct 2025) | Approved (late 2025) |
| 16 | AEOTrade (Beijing) Technology Co., Ltd | AEOTrade-eBL Platform | T&C 202512 | **Deemed approved** |
| 17 | BlockPeer Technologies, Inc | BlockPeer Trade | eBL Platform T&C (26 Jun 2025, v2) | **Deemed approved** |
| 18 | ChainDoX Pte (the IG page reads "Pte Pty") | ChainDoX (CDX) | T&Cs (Final) | **Deemed approved** |
| 19 | Credore | Credore | eBL T&C, **Singapore-law and English-law/UK ETDA versions** | **Deemed approved** |
| 20 | DEX DIGITAL TECHNOLOGIES PTE. LTD | SGTraDex eBL solution | Wallet T&C; eBL Additional T&C | **Deemed approved** |
| 21 | Incubatrix Ltd | Portalis – Trade and eBL Infrastructure | Portalis Rulebook | **Deemed approved** |

Notes:
- Removed from the list: **TradeLens**, added 24 Mar 2021 as the 7th system [S8], left the list after it shut down (inferred from its absence).
- **GSBN** received IG approval for its system (GTR headline [S87]). It is not listed separately, presumably because IQAX eBL is the product (inferred).
- Four **TradeTrust-enabled** platforms are IG-approved: AEOTrade, BlockPeer, Credore and SGTraDex [S90].
- **Deemed-approved systems are almost all MLETR/ETDA-law platforms**, many Singapore-based. Credore offers Singapore-law and English-law versions. This shows how a new entrant from a non-MLETR jurisdiction can qualify: by **selecting an MLETR governing law for the e-bill** (inferred).

**Approval chronology** (from the IG list and club circulars): 2010 Bolero and essDOCS → Oct 2015 e-title → Jun 2019 edoxOnline → Dec 2019/early 2020 WaveBL → Feb 2020 CargoX → Mar 2021 TradeLens → 2022 IQAX, Secro → Dec 2022/Jan 2023 TradeGo → Nov 2023 ICE "Local Law" and eTEU (circular Dec 2023) → Apr 2024 BRITC and Enigio → Oct 2024 / Feb 2025 Covantis → May 2025 KTNET → Oct 2025 Yodaplus → from Feb 2025, deemed approvals [S4][S7][S8][S9][S10][S11][S12][S13].

### 2.2 DCSA: eBL standard 3.0, PINT interoperability, CTR, Standard Annex, and the 2030 commitment

**DCSA basics.** A non-profit, vendor-neutral standards body founded in 2019 by carriers. Standards are free and open-source, and members represent about 75% of global container trade [S55]. Members: MSC, Maersk, CMA CGM, Hapag-Lloyd, ONE, Evergreen, Yang Ming, HMM, ZIM **and PIL** (10 listed in May 2025 [S60]). COSCO/OOCL are not listed (they use GSBN/IQAX).

**Timeline** [S55]:
- 2019: founded.
- 2021–2024: eBL standard v1.0 → v2.0 → v3.0 developed.
- 2022: PoC between CargoX and edoxOnline; FIT Alliance formed.
- Feb 2023: "100% eBL by 2030" commitment.
- 2024: first multi-platform real-world eBL transaction.
- Mar 2025: first implementation of the eBL standard, by HMM.
- **May 2025: final eBL standard v3.0 published**, and the first live standards-based interoperable eBL (CargoX ↔ edoxOnline, HMM carrier, Suzano shipper, Brazil → China straight eBL; announced 15 May 2025) [S52][S60].
- **4 Jun 2026: five platforms adopt Standard Annex v2** [S53].

**Adoption status** (DCSA, 27 Nov 2025) [S55]: **4 member carriers** had implemented the DCSA eBL standard; **6 eBL solution providers** had implemented it; **9** solution providers were actively involved; **eBL usage was 12.8%**.

**2030 commitment** (15 Feb 2023) [S54]: nine carriers (MSC, Maersk, CMA CGM, Hapag-Lloyd, ONE, Evergreen, Yang Ming, HMM, ZIM) committed to "converting **50%** of original bills of lading to digital **within five years** and **100% by 2030**", on DCSA standards. Context given: about **45 million BLs** issued each year; 1.2% electronic in 2021; potential **US$6.5bn** direct savings and **US$30–40bn** annual trade growth. **CONFLICT:** MSC's Saudi eBL page (via search summary) says "50% … by 2027"; five years from Feb 2023 is roughly Feb 2028.

**DCSA eBL API set (v3.0.0)**, confirmed from DCSA's public OpenAPI repository [S57][S58]:
- `DCSA_EBL` 3.0.0, "Shipping Instructions and Transport Document API". Carrier ↔ shipper/forwarder: SI submission, draft TD approval, notifications (`/v3/shipping-instructions-notifications`, `/v3/transport-document-notifications`).
- `DCSA_EBL_ISS` 3.0.0, the Issuance API. Carrier → eBL platform: `/v3/ebl-issuance-requests` and `/v3/ebl-issuance-responses`. It carries an **IssuanceManifest** of SHA-256 checksums over the RFC 8785 canonical JSON of the transport document, the carrier's visualisation (PDF) and the `issueTo` party, signed as a JWS.
- `DCSA_EBL_SUR` 3.0.0, the Surrender API (platform → carrier).
- `DCSA_EBL_PINT` 3.0.0, the Platform Interoperability API (below).
- Digital signatures: DCSA guide v03 on "SHA-256 hashing, canonical JSON and JSON Web Signatures (JWS)", certificate exchange, and signing and validating the issuance manifest [S59].
- IQAX was first to go live with eBL API v3.0 (on GSBN, 11 Jun 2025) [S84]. Bolero Galileo runs "on DCSA API v3.0" (Sep 2026) [S78].

**PINT 3.0.0 in technical detail**, from the spec [S57]:
- **Flow:** optional `POST /v3/receiver-validation`, where the sending user checks the receiver's party code and gets back the party name. Then `POST /v3/envelopes` starts the transfer, `PUT …/additional-documents/{checksum}` sends each supporting document one at a time, and `PUT …/finish-transfer` completes it. The receiving platform returns a **JWS-signed `EnvelopeTransferFinishedResponse`**, which is the only non-repudiable response. Response codes include `BENV` (bad envelope).
- **Envelope:**
  - `transportDocument`: the eBL data, which must stay unchanged for the eBL's lifetime.
  - `envelopeManifestSignedContent` (JWS): SHA-256 checksums of the transport document and of the last transfer-chain entry, plus metadata for the eBLVisualisationByCarrier and supporting documents.
  - `envelopeTransferChain[]`: JWS-signed entries forming a **hash chain**. Each entry carries `previousEnvelopeTransferChainEntrySignedContentChecksum`, `eblPlatform` (a 4-letter DCSA platform code, e.g. "BOLE"), `transportDocumentChecksum`, an optional `issuanceManifestSignedContent`, `controlTrackingRegistry`, and `transactions[]`.
- **Transaction `actionCode`s:** `ISSUE`, `TRANSFER` (possession), `ENDORSE`, `ENDORSE_TO_ORDER`, `BLANK_ENDORSE`, `SURRENDER_FOR_DELIVERY`, `SURRENDER_FOR_AMENDMENT` (reason `SWTP` = switch to paper), `SACC` / `SREJ` (carrier accepts or rejects a surrender), `SIGN`. `ISSUE` must appear exactly once, as the first transaction. After `SACC`, no further transactions are valid. Endorsement "must always take place on the eBL platform of the current endorsee, who also holds possession". A cross-platform `ENDORSE` or `SACC` is only a notification and does not transfer possession. The spec also notes that "the split between title holder and BL possessor is not explicitly defined in the DCSA standard".
- **Document types:** straight (`isToOrder=false`), blank-endorsed, and to-order/negotiable (with an `endorsee` party).
- **Party identification:** `identifyingCodes` with `codeListProvider`, e.g. **`GLEIF`/`LEI`**, **`W3C`/`DID`**, `DNB`/`DUNS`, or `NA`. Party types include `NATURAL_PERSON`, `LEGAL_PERSON` and `ASSOCIATION_OF_PERSONS` [S57].
- **CTR (Control Tracking Registry):** "The first platform chooses what registry to use, if any, and this registry must be used for all remaining cross platform transfers." The CTR "is the **final arbiter** on which platform has control of the eBL at any given moment". Transfers "not recorded in the CTR are invalid and must be rejected", and "PINT level information is advisory at best" [S57]. DCSA describes it as "an authoritative record preventing eBL duplication and double financing" [S53]. DCSA's public pages do not say who operates the DCSA CTR (**gap**).
- **Legal layer:** the **MSPIA** (Multilateral Service Provider Interoperability Agreement) between providers, plus the **DCSA Standard Annex**, incorporated into each platform's user terms [S56]. Annex **v2** is "the legal foundation that allows users on different platforms to transact with one another, **including in jurisdictions that have not yet adopted enabling legislation**" [S53]. It was adopted by CargoX, edoxOnline, TradeGo, WaveBL and eTEU, each IG-approved; "additional platforms [are] progressing" [S53]. Covantis, Secro and Enigio list their own "Interoperability Annex" or "Standard Annex" documents on the IG list [S4].
- **Lessons from the pilot** (DCSA) [S55]: "Market readiness lagged behind standards … (only HMM)". Onboarding of shippers and consignees is the critical path. Scale requires banks and platforms to adopt in step. A shared multilateral legal framework is essential because platform bylaws and jurisdictions differ. The IG approved the interoperability legal framework before the live pilot.

### 2.3 BIMCO

- **BIMCO Electronic Bills of Lading Clause 2014** (for charter parties) [S64]: "(a) At the Charterers' option, bills of lading, waybills and delivery orders … shall be issued, signed and transmitted in electronic form with the same effect as their paper equivalent. (b) … the Owners shall subscribe to and use Electronic (Paperless) Trading Systems as directed by the Charterers, **provided such systems are approved by the International Group of P&I Clubs**. Any fees … for the Charterers' account. (c) The Charterers agree to hold the Owners harmless … additional liability … to the extent that such liability does not arise from Owners' negligence."
- **BIMCO eBL Standard (bulk):**
  - v1 (2022): 20 predefined data fields.
  - **v2.0, released 26 Sep 2026**: **36 fields**, "aligned with the UN/CEFACT standard", described as "**ISO 5909 ready**", consistent with CONGENBILL, and freely available to any eBL provider [S65].
- **BIMCO "25x25" campaign** (25% eBL in bulk by 2025): surpassed a year early in **iron ore** (BHP, Rio Tinto, Vale, Anglo American) [S41 Q4-2025].
- BIMCO co-founded the **FIT Alliance** with DCSA, FIATA, ICC and SWIFT [S65].

### 2.4 FIATA eFBL (electronic FIATA Multimodal Transport Bill of Lading)

- The FBL dates from 1968 and complies with the UNCTAD/ICC Rules and UCP 600 [S66].
- The **eFBL launched in 2022** with **Komgo** as technology partner: each document is recorded on an immutable ledger and verifiable by all parties via Komgo's **Trakk** [S67]. CargoWise customers could connect from June 2022 [S67].
- **21 software providers** signed up, including AKANEA, CANdata, Cargosoft, **CargoWise**, **CargoX**, **edoxOnline**, **Enigio**, Riege, **TradeGo**, Usyncro and others [S67].
- **FIATA Practical Guide to the eFBL** (Geneva, **1 Apr 2026**) covers onboarding, the **FIATA Digital Identity** framework, liability insurance, and a new **"Insured eFBL"** option. It is aligned with the UN/CEFACT MMT RDM and the WCO Data Model, built on MLETR, and compatible with the NCD Convention [S66].
- A joint UN/CEFACT–FIATA group built the digital FBL on the MMT RDM [S71].
- CargoX powered a multimodal eFBL pilot covering road, rail and sea [S66].

### 2.5 FIT Alliance

The Future International Trade Alliance consists of BIMCO, DCSA, FIATA, ICC and SWIFT, formed in 2022 [S55]. Its **eBL declaration** has **350+ signatories** (Nov 2025) [S55]. The FIT / ICC survey of Dec 2024 is summarised in §5.

### 2.6 Data and identity standards

- **UN/CEFACT Multimodal Transport Reference Data Model (MMT RDM):** harmonised semantics for all multimodal transport data. The UN/CEFACT eBL subset is reused by ISO 5909 and the FIATA eFBL [S70][S71].
- **WCO Data Model:** **v4.2.0 (15 Jul 2025)** added Customs Bonds and Certificates of Origin datasets [S68]. **v4.3.0 (15 Jul 2026)** added maritime passenger and crew advance information, AEO mutual recognition, **JSON tags** for web implementations, and wider digital document support [S68]. It is relevant for making Kuwait's eBL data reusable for customs pre-arrival and ACI-style filings (inferred).
- **ICC DSI Key Trade Documents and Data Elements (KTDDE):** 18-month analysis of **36 key trade documents** (the WTO–UNCITRAL–ESCAP Paperless Trade Toolkit list). Batch 1 in Mar 2023, Batch 2 in Nov 2023, **final report 24 Apr 2024**, with an interactive Key Trade Data Glossary. Documents are classified as "standardised", "standards exist without interoperability" or "early-stage" [S69]. The KTDDE page for the bill of lading lists its data elements [S69].
- **ISO:**
  - **ISO 5909**, "Business processes and data interchange of electronic bill of lading based on distributed ledger technology (DLT)", **published Jan 2026** [S70]. It covers roles, BL types, multi-port transport, issuing, endorsement, surrender, data elements and authorisation rules, reusing the UN/CEFACT BL/Waybill subset of the MMT RDM.
  - Security certifications cited by providers: CargoX **ISO/IEC 27001:2022** [S98]; WaveBL **ISO 27017** [S80].
  - **ISO 17442** (LEI), and ISO 17442-3 (vLEI; unverified).
- **LEI / vLEI:**
  - DCSA PINT/eBL party codes explicitly support **GLEIF LEI** and **W3C DIDs** [S57].
  - **GLEIF approved TradeGo as a Qualified vLEI Issuer** (9 Jul 2025) to embed vLEI credentials across eBL, e-contracts, digital payments and e-bunkering. TradeGo claims up to 90% lower payment-compliance cost [S72].
  - GLEIF and WaveBL partnered on vLEI in trade shipping (11 Jul 2024) [S72].
  - The French decree requires **eIDAS "substantial" eID** for signatories and holders, which is a regulatory benchmark for identity assurance [S33].
  - For Kuwait: tie party identity to the LEI/vLEI plus a national eID / PACI Mobile ID and the commercial registry. This is inferred; Kuwait's LEI issuing situation was not researched.

---

## 3. Competitors and peers

### 3.1 Comparison matrix

"Model": **R** = central registry / database operated by provider; **P** = permissioned DLT; **T** = token on public chain; **D** = document-centric hash-anchoring.

| Platform | Owner / HQ | Model / tech | IG status | Pricing (public info) | Scale / geography | Notable adopters | Middle East presence |
|---|---|---|---|---|---|---|---|
| **ICE CargoDocs** (ex-essDOCS, founded 2005) | Intercontinental Exchange (acquired, announced 13 Apr 2022) [S75]; London | **R** (central platform). DSUA rulebook, or "Local Law eB/L" under ETDA/MLETR [S73] | Approved 2010; Local Law approved 10 Nov 2023 | Not public (**gap**) | **10,000+ companies, 60 banking groups, 83 economies** for Electronic Title Documents; 70,000+ companies across ICE digital trade [S74] | Commodity majors (metals, agri, oil & gas); Trafigura US$3.06bn eBL-backed facility (29 banks) [S41]; BNP Paribas Canada eUCP [S41] | **First CargoDocs eBL import into Bahrain** (Anglo American → Bahrain Steel; HSBC Bahrain; 23 Jul 2024) [S76] |
| **Bolero** (Galileo) | WiseTech Global (acquired 1 Jul 2022) [S77]; London. Originally a 1999 SWIFT / TT Club JV [S79] | **R**: **Bolero Title Registry** under the multilateral **Bolero Rulebook** (English law) [S79]; DCSA API v3.0 [S78] | Approved 2010 | Not public | Link to 200+ carriers via CargoWise/INTTRA (inferred from [S77][S78]) | **Evergreen**: Bolero-powered "iBL" for 7+ years, extended to Galileo on 2 Sep 2026 [S78] | Not found (**gap**) |
| **WaveBL** | WAVE BL Ltd, Israel | **P**: "patented blockchain-based technology", end-to-end encrypted [S80]. Network Bylaws v2.0 | Approved (bylaws Dec 2019) | **One party pays for the whole eBL lifecycle**; "consumption-based annual credits"; 10 free eBLs offered for a bank intro [S80] | 500,000+ issuances (site counter, undated); 90–130+ countries; Series B US$26m (6 Jun 2023; NewRoad, ZIM, Reefknot/Temasek-K+N) [S81] | **MSC** (global eBL since Apr 2021 [S83]), ZIM, Hapag-Lloyd, ONE, Evergreen integration | **Emirates NBD** in the Swift PoV [S82]. MSC's UAE and Saudi eBL pages (inferred to use WaveBL) |
| **IQAX eBL** | IQAX Ltd, Hong Kong (OOCL/OOIL-affiliated; inferred) | **P** on **GSBN (Hyperledger Fabric)** [S87] | Approved 2022; interop addendums Dec 2024 / Feb 2026 | Not public | **1 million+ eBL transactions (27 May 2026)**; 40,000+ customers; 100+ economies [S84]. Earlier: 12,000+ customers and 180,000 carrier eBLs (2023–24) | COSCO, OOCL, **Hapag-Lloyd**, COSCO Bulk/Energy, ONE (via GSBN) | Via GSBN: **Abu Dhabi Customs cooperation (30 Jan 2026)** [S88] |
| **GSBN** | Not-for-profit, Hong Kong; incorporated Mar 2021 by COSCO Shipping Lines, COSCO Ports, Hapag-Lloyd, Hutchison Ports, OOCL, SIPG, Qingdao Port and PSA [S87] | **P** (Fabric); acts as **CTR** for ICE ↔ IQAX interoperability [S85] | IG nod (GTR) [S87] | Member-funded (inferred) | 14,000+ customers; **300,000+ eBLs (Aug 2024)** [S86] | Carriers above; Portbase, ICTSI, Westport | **Abu Dhabi Customs uses GSBN eBL data for clearance** [S88] |
| **CargoX** | CargoX d.o.o., Ljubljana, Slovenia | **T**: public blockchain (Ethereum → Polygon), encrypted documents off-chain, user-held private keys [S98][corpus] | Approved 20 Feb 2020 (first public-blockchain system) [S7]; v2 May 2025; Standard Annex v2 | **Free eBL issuance and transfer until end-2026** [S98]. Filing products priced per unit, e.g. Egypt ACI US$150 per filing + US$3/doc capped at US$15 (corpus) | **160,000+ companies; 12 million documents since 2018** (Jun 2026) [S53]; 150,000 companies in 190 countries, 10 million docs (Dec 2025) [S99] | **HMM** (25 Jun 2024) [S100], Evergreen (corpus), Suzano; FIATA eFBL | **Strongest ME footprint among eBL vendors** (inferred): Egypt ACI/Nafeza, UAE MPCI, Abu Dhabi Customs "TradeChain", AD Customs–Shanghai E&P corridor MoU (3 Dec 2025) [S99] |
| **edoxOnline** | Global Share S.A., Buenos Aires | Blockchain-supported (specific ledger unverified) [S10] | Approved 11 Jun 2019 (first blockchain) | Not public | LatAm agri exports (grain Argentina → China) | Suzano (first PINT live transfer with CargoX) [S52] | None found |
| **TradeTrust** | **IMDA Singapore**, open-source framework | **T**: **Token Registry** (a "Soulbound" variant loosely based on ERC-721) + **Title Escrow** contract holding the token with **beneficiary (owner) and holder** roles; OpenAttestation for verifiable documents. Mainnets: **Ethereum, Polygon, XDC, Stability, Astron**. The repo says "contracts have not gone through formal audits yet" [S89] | Framework, not a platform. Four TradeTrust-enabled platforms IG-approved (AEOTrade, BlockPeer, Credore, SGTraDex) [S90] | **Free / open-source**; network gas fees (inferred). IMDA Readiness Programme funding (Feb 2026 – Mar 2027), milestone-based [S90] | Model Terms for TradeTrust eBLs (2025, WFW) [S90] | Singapore ecosystem; ExxonMobil / Bunkerchain / VLK bunkering pilot (Q1 2023) | **ADGM–Singapore pilot with Emirates NBD (Nov 2021)** [S29] |
| **Enigio trace:original** | Enigio AB, Stockholm | **D**: the file travels; hash references and version evidence are anchored on a ledger; transfer by sending the file to a digital address; patented (US, SG) [S92] | Approved 4 Apr 2024 | Not public; SaaS | Tier-1 bank focus; Finastra app partnership; Surecomp; ITFA DNI pilot [S92] | Lloyds-led €6m round (per GTR; date unverified) | None found |
| **Secro** / **Covantis eBL powered by Secro** | Secro Inc. (founded 2021). Covantis, Geneva (ADM, Bunge, Cargill, COFCO, LDC, Marubeni, Viterra) [S93] | Blockchain / tokenised docs [S93] | Both approved | SaaS; Series A US$10m (May 2025) [S93] | "130 enterprise clients", including 5 of the top 10 commodity traders [S93] | Agri majors via Covantis | None found |
| **TradeGo** | TradeGo Pte Ltd, Singapore | Blockchain | Approved (Jan 2023) [S111]; Standard Annex v2 | Not public | – | ONE (DCSA pilot) [S52]; **vLEI QVI** [S72] | None found |
| **eTEU** | eTEU Technologies Ltd, London | Web front end with blockchain back end [S12] | Approved (Dec 2023); Standard Annex v2 | Not public | – | – | None found |
| **Komgo** | Komgo SA, Geneva (bank/trader consortium) | **P** (Quorum); Trakk document-fraud checks; GTK (Global Trade Konnect) for guarantees, LCs and SBLCs (2025) [S94] | **Not an IG-listed eBL system** | SaaS | 10,000+ corporate users; 60+ banks (2025); acquired GTC in 2022 [S94] | FIATA eFBL verification engine [S67] | None found (Gulf commodity banks likely; unverified) |
| **Others on the IG list** | BRITC (Apr 2024; Korean-language circular issued, nationality unverified) [S13]; KTNET uLogisHub (Korea, May 2025); Yodaplus DocuTrade (India, Oct 2025); AEOTrade (China); BlockPeer; ChainDoX; Credore; SGTraDex; Portalis (Incubatrix) | mixed | see §2.1 | | | | |
| **TradeLens** (CLOSED) | Maersk + IBM (launched 2018) | **P** (IBM Hyperledger Fabric) | IG-approved 24 Mar 2021 [S8] | – | By mid-2019, 5 of the 6 largest carriers were on it | Maersk, MSC, CMA CGM, Hapag-Lloyd, ONE | First UAE eBL (Safeline Freight / Fortuna DMCC; https://www.maritimegateway.com/tradelens-issues-the-first-electronic-bill-of-lading-in-the-uae/, date unverified) |
| **Contour** (CLOSED) | 9 banks (Bangkok Bank, BNP Paribas, Citi, CTBC, HSBC, ING, SEB, SMBC, StanChart) + R3, CryptoBLK, Bain, TIS | **P** (R3 Corda), LC network | n/a | – | Only **60–70 transactions/month** [S96] | – | – |
| **Marco Polo** (CLOSED) | TradeIX + R3 | **P** (Corda), open-account finance | n/a | – | Liquidation Feb 2023 [S97] | – | – |
| **we.trade** (CLOSED) | European bank consortium | **P** | n/a | – | Insolvent Jun 2022 [S96] | – | – |

### 3.2 Profiles: what is distinctive about each

- **ICE Digital Trade (CargoDocs).**
  - The second commercial eBL, operational from 2010 after Bolero's 1999 launch [S75]. It dominates commodity and bulk trades.
  - The **dual legal model** is a notable design choice. Users pick either DSUA (contractual rulebook) or **Local Law eB/L** (statutory, under ETDA/MLETR), and "ICE can now self-certify compliance with future local laws", which allows fast expansion to new jurisdictions [S73].
  - The Local Law option removes the need for every party in the chain to sign the DSUA [S73].
  - Interoperability: GSBN-routed transfers to IQAX (pilot Mar 2025: OOCL eBL from an oil & gas company on CargoDocs to Deqing Sunny Plastics on IQAX; IG approved the interop addenda in Jan 2025) [S85].
  - Documents: bills of lading, warehouse warrants, promissory notes and bills of exchange, plus ePresentation to banks, splits, recuts, convert-to-paper, and official copies for customs [S74].
- **Bolero.**
  - The oldest (1999). Central **Title Registry** plus the **Rulebook**, a multilateral contract providing evidential admissibility and estoppel against repudiating Bolero messages [S79].
  - Now inside WiseTech (CargoWise), giving distribution into forwarder TMS workflows [S77][S78].
  - Galileo (2020) covers LCs, ePresentations, guarantees, open account and eBLs [S77].
- **WaveBL.**
  - Carrier-centric (MSC anchor), with a proprietary DLT.
  - **Pricing innovation:** a single payer covers the whole lifecycle [S80].
  - Bank network via the Swift PoV (Emirates NBD among the five banks) [S82]. vLEI partnership with GLEIF [S72]. Signed the DCSA Standard Annex v2 [S53].
- **IQAX / GSBN.**
  - Scale leader in container eBLs by transaction count (1m+ by May 2026) [S84].
  - GSBN's not-for-profit, carrier/terminal-owned consortium model has so far avoided the TradeLens fate: COSCO, Hapag-Lloyd, PSA, Hutchison and others as members (inferred).
  - Tokenisation (Project Ensemble) points to where eBLs are heading as collateral [S86].
- **CargoX.**
  - The only IG-approved system on a public chain in 2020 [S7]. Public ledger as audit trail, private keys held by users, AES-256 document encryption, ISO 27001:2022 [S98].
  - Government filings (Egypt ACI, UAE MPCI) create a traffic base and ME presence. Free eBL promotion through 2026 [S98]. First PINT production transfer (May 2025) [S52].
- **TradeTrust.**
  - Government-led, open-source rails rather than a platform. The public-chain token registry model is the closest analogue to CargoX's approach.
  - Emphasises MLETR compliance in Singapore and cross-framework interoperability, and funds adoption (Readiness Programme) [S89][S90][S91].
  - Weaknesses: unaudited contracts per the repository [S89]; wallet and key management for enterprises; gas-fee exposure (inferred).
- **Enigio.**
  - Document-centric "digital original", portable across systems without licences. Suited to banks and negotiable instruments (bills of exchange, ITFA DNI) [S92].
  - Planned "digital envelope" product (GTR). Patents in the US and Singapore [S92].
- **Secro / Covantis.** Commodity trade workflow (agri), tokenised documents, Interoperability Annex on file with the IG [S4][S93].
- **Komgo.** Commodity trade finance workflow rather than an eBL title system. Supplies the verification engine for the FIATA eFBL [S67][S94].

### 3.3 Closed platforms: why they failed (lessons for a Kuwait platform)

- **TradeLens** (Maersk/IBM; launched 2018; shutdown announced 29–30 Nov 2022; offline by end Q1 2023). Maersk: "while we successfully developed a viable platform, **the need for full global industry collaboration has not been achieved**" [S95]. It failed to reach commercial viability as an independent business, and competitors were reluctant to join a Maersk-controlled platform (widely reported; inferred from [S95]).
- **we.trade** (bank consortium; insolvent June 2022) [S96].
- **Marco Polo** (TradeIX/R3 Corda; insolvent 22 Feb 2023). A US$12m Bank of America deal fell through. Debts were €5.2m, with liabilities exceeding assets by €2.5m. The 2021 loss was about US$29m, with cumulative losses of US$85m. Production was repeatedly delayed [S97].
- **Contour** (R3 Corda LC network; announced 27 Oct 2023; closed 30 Nov 2023). Bank shareholders stopped funding amid a "challenging investment climate", with only 60–70 transactions a month [S96]. Its rulebook had been acquired from we.trade [S96].
- **Common failure modes (inferred):**
  1. Consortium or incumbent ownership deterred competitors (neutrality problem).
  2. Closed "digital islands" with no interoperability.
  3. Low transaction density against high fixed cost.
  4. Permissioned blockchain added little beyond a central database.
  5. Dependence on a few sponsors' funding.
  - Survivors combine neutrality, IG approval, carrier anchors, pay-per-use or single-payer pricing, and (from 2025–26) standard interoperability.
- **Kuwait implication (inferred):** a state-linked platform should be **legally neutral** (open to any IG-approved platform through PINT/CTR), **avoid lock-in**, and anchor volume through government use cases such as customs pre-arrival data, KGAC clearance, port delivery orders and Kuwait-linked GCC corridors, as CargoX does with Egypt ACI and UAE MPCI.

---

## 4. Architecture patterns for title transfer

### 4.1 Functional requirements every architecture must meet

| Requirement | MLETR [S2] | UK ETDA s.2(2) [S30] | France Decree 2025-811 Art. 2 [S33] | UAE Maritime Law Art. 163(3) [S27] | China Maritime Code 2025 [S36] |
|---|---|---|---|---|---|
| Identify *the* record / singularity | Art. 10(1)(b)(i) | (a) distinguish from copies | 1° unicité: only valid version, detect others | – | – |
| Exclusive control | Art. 11(1)(a) | (c) not more than one person at a time | 3° exclusive control | (c) possessor can establish possession | only one person controls at any time |
| Identify the controller | Art. 11(1)(b) | (d) controller can demonstrate control | 2° + 4° eIDAS-substantial identification | (a) define legitimate holder | identify issuer and transferee |
| Integrity | Art. 10(1)(b)(iii), 10(2) | (b) protect against unauthorised alteration | 5° integrity, full history, integrity report | (b) guarantee safety | complete and unaltered |
| Transfer deprives the transferor | Art. 11(2) | (e) | 3° | – | audit trail of transfers |
| Reliability evidence | Art. 12 factors | s.2(5) factors (unverified) | **Art. 3 independent certification < 5 yrs** | – | cybersecurity certifications (commentary) |
| Change of medium | Arts 17–18 | s.4 | Art. 4 | – | – |

### 4.2 Pattern A: central title registry (Bolero, ICE CargoDocs, KTNET, most "platform DB" systems)

- **How it works:** the operator keeps the authoritative ledger of who is holder, endorsee or pledgee for each eBL ID. Users instruct transfers through authenticated sessions, API calls or digital signatures, and the operator updates the registry [S79][S74].
- **Singularity:** one registry record per eBL ID. Copies (e.g. PDF visualisations) carry no rights.
- **Exclusive control:** the registry field "current holder" has exactly one value, and the operator enforces workflows (transfer, endorse, surrender, pledge).
- **Legal basis:** historically a **closed multilateral rulebook** (Bolero Rulebook, ICE DSUA) that recreates BL functions contractually through novation, attornment and estoppel. Increasingly also **statute** (Local Law eB/L under ETDA/MLETR) [S73][S79].
- **Pros:** mature, simple for banks, fast, private.
- **Cons:** operator is a trusted third party and a single point of failure; continuity and insolvency risk (Marco Polo / Contour show consortium platforms can disappear) [S96][S97]; closed-club problem without interoperability (inferred).
- **Public-sector variant:** a **state-run registry**, e.g. Saudi ZATCA's BL endorsement e-service for importer-to-importer or importer-to-agent transfers of goods ownership (since 10 Feb 2022, free) [S22]. Kuwait's DL 148/2025 now gives *electronic registers* created by competent authorities the effect of paper registration [S15]. That could underpin a Kuwaiti **national title registry** or a **national CTR** (inferred).

### 4.3 Pattern B: permissioned / consortium DLT (WaveBL, IQAX-on-GSBN, TradeLens, eTEU, BRITC, Secro, Contour and Marco Polo for finance)

- **How it works:** a ledger replicated among consortium nodes (Hyperledger Fabric for GSBN/TradeLens; Corda for Contour/Marco Polo; WaveBL proprietary). Transfers are signed transactions validated by consensus [S80][S87][S95][S96].
- **Singularity and control:** the ledger state names one controller per token/record. Keys and identity are managed by the operator or members.
- **Pros:** shared audit trail; a consortium can act as a neutral CTR (GSBN) [S85].
- **Cons:** governance and funding depend on the consortium; value over Pattern A is often marginal (lessons from TradeLens, Contour and Marco Polo) (inferred).

### 4.4 Pattern C: token on a public blockchain (CargoX, TradeTrust)

- **CargoX:** documents are encrypted (AES-256) and stored off-chain. Every action is a signed transaction on a public chain (Ethereum → Polygon) that anyone can verify through block explorers. **CargoX cannot access users' private keys** and cannot sign or transfer on a user's behalf. The audit log "serves as legally valid proof of title" [S98]. Legal wrapper: CargoX Special T&C (IG v1 Feb 2020, v2 May 2025) plus the DCSA Standard Annex v2 [S4].
- **TradeTrust** [S89]:
  - An **eBL is an NFT-like token** in a **Token Registry** (a Soulbound variant of ERC-721, transferable only to Title Escrow contracts).
  - At minting, the registry creates a **Title Escrow** as token owner, recording a **beneficiary** (economic owner / title) and a **holder** (possession), with a **nominee** mechanism for changing beneficiary.
  - Operations: `transferHolder`, `transferBeneficiary`, `nominate`, `transferOwners`, `rejectTransfer*`, `returnToIssuer`, `restore`, `burn` (surrender/accept). There is an optional encrypted 120-character "remark".
  - The document itself is an OpenAttestation file whose hash (Merkle root) is bound to the token ID (inferred from TradeTrust design).
- **Singularity:** a unique token ID per eBL in the issuer's registry contract. **Exclusive control:** whoever holds the private key controlling the holder/beneficiary address. **Integrity:** the document hash matches the token/registry. **Identification:** addresses mapped to verified identities, e.g. DNS-TXT / DID identity proofs in TradeTrust, or platform KYC (inferred).
- **Pros:** no single operator; the audit trail survives the provider (portability); natively interoperable wherever parties can reach the same chain; cheap to verify.
- **Cons:** enterprise key custody and recovery; public-chain dependency (fees, finality, forks, sanctions screening of addresses); confidentiality has to be engineered (hash-only on-chain); data-residency questions for GCC regulators (inferred). TradeTrust's contracts were unaudited per its repository [S89].

### 4.5 Pattern D: document-centric hash anchoring (Enigio trace:original)

- The **file itself** is the digital original and carries its own cryptographic chain of custody. Only hash references to the document's identity and amendments are registered on a ledger. Anyone holding a copy can check it against the ledger to see whether it is the current valid version and who is the rightful holder [S92].
- **Transfer** = sending the file to a digital address, with the ledger updated to record the new possessor. No system licence is needed by the recipient [S92].
- **Pros:** portability; works over email or any channel; bank-friendly. **Cons:** the "latest valid version" logic must be robust against forks; the ledger operator is still a trust anchor (inferred).

### 4.6 Hash-anchoring as a supporting technique (used by most platforms)

Almost all platforms anchor hashes (of documents and transfer events) on some ledger, and DCSA PINT uses a **SHA-256 JWS hash chain** of transfer entries [S57]. **Hash anchoring alone proves integrity and time, not exclusive control.** Control needs either an authoritative registry (A/B/E), a token (C), or a CTR (inferred from [S2] paras 83–85 and [S57]).

### 4.7 Interoperability approaches

1. **Bilateral integrations:** CargoX ↔ edoxOnline PoC (2022) [S55]. These do not scale.
2. **DCSA hub-and-spoke standards:** PINT 3.0 (technical, JWS hash-chained envelope), the **CTR** as "final arbiter" of which platform controls, and the **MSPIA + Standard Annex v2** as the legal layer. In production since May 2025; five platforms on Annex v2 since Jun 2026 [S52][S53][S57].
3. **Consortium ledger as CTR:** **GSBN** tracking control between ICE CargoDocs and IQAX, with an inter-platform liability agreement and IG-approved addenda (Jan 2025) [S85].
4. **Open protocol / shared rails:** TradeTrust, where any TradeTrust-enabled platform can hand over tokens on the same chain. The IMDA Readiness Programme requires "verified interoperability with another TradeTrust-enabled system" [S90].
5. **Network connectivity:** Swift-based bank connectivity for eBLs (WaveBL PoV) [S82].
6. **Change of medium as a last resort:** switch to paper (`SURRENDER_FOR_AMENDMENT` with reason `SWTP` in PINT) [S57].

**Legal interoperability problem.** Platforms' bylaws and governing laws differ, which is "friction" per DCSA [S55]. The Annex v2 is designed to work "even in jurisdictions" without ETR legislation [S53]. For a Kuwaiti platform, **Annex v2 is the practical bridge** until Kuwait enacts MLETR (inferred).

### 4.8 Design recommendations for Kuwait (inferred; for discussion)

- **Core:** a registry-grade control layer (Pattern A or E) with public or permissioned hash anchoring for audit (Pattern C/D technique). Alternatively, a TradeTrust-compatible token model if Kuwait is willing to rely on public chains. Either way, build to **ISO 5909 / DCSA eBL 3.0 data**, **PINT 3.0**, and **CTR** support.
- **Legal wrapper:** platform T&C with **selectable governing law** (English / ETDA, Singapore, Bahrain, ADGM, French) plus the **DCSA Standard Annex v2**. Seek IG listing (deemed approval) with an **independent audit** (e.g. ISO 27001 plus a France-style reliability certification) [S5][S33].
- **National layer:** once Kuwait's law is amended, a KGAC or MOCI-designated **electronic register / CTR** under DL 148/2025's electronic-register provision [S15]. Kuwait could also consider hosting a GCC CTR (Alawneh's GCC platform idea [S18]).
- **Identity:** LEI/vLEI plus Kuwaiti national eID (PACI Mobile ID) and commercial registry number. Map these to DCSA `identifyingCodes` (GLEIF/LEI, W3C/DID) [S57].
- **Finance:** eUCP 2.1 presentation flows; bank pledge and holder roles; anti-double-financing check against the CTR (DCSA: CTR prevents "double financing") [S53]. UAE Trade Connect / Haifin (13 participants, AED 120bn in 2023) is a precedent for invoice-duplication checking [S106].

---

## 5. Market data

### 5.1 eBL adoption rate (share of bills issued electronically)

| Date | Figure | Scope / source |
|---|---|---|
| 2020 | **0.1%** of container BLs | DCSA research cited by GTR [S75] |
| 2021 | **1.2%** (≈45m BLs/yr in total) | DCSA [S54] |
| mid-2024 | ~**5%** of container trade bills | GTR (Dutch bill article, 22 May 2025) [S35] |
| early 2025 | ~5.7% | search summary (primary source unclear; unverified) |
| Aug 2025 | **11%** | DCSA via Breakbulk / Master Mariners [S61] |
| Nov 2025 | **12.8%** "eBL usage on track towards 100% by 2030" | DCSA/FIT webinar deck [S55] |
| Q1 2026 | "approximately 11%" | essCert bulletin [S41]. **CONFLICT/STALE** vs DCSA's 12.8% |
| Bulk (iron ore) | >**25%** by 2024/25 | BIMCO 25x25 [S41] |

### 5.2 Firm-level and bank adoption (FIT Alliance / ICC survey, ~300 respondents, Dec 2024) [S62][S63]

- **49.2%** use eBLs in some form, up from 33% in 2022. **41.7%** use both formats (28% in 2022); **7.5%** use eBLs exclusively.
- **75%** of paper-only users plan to switch, up from 58%. Asia is at **60%+** adoption.
- **Banks: 21% have adopted eBLs; 28% plan to within 2 years.** Respondents often said their banks do not accept eBLs.
- Barriers: **43%** cite legal acceptance; **70%+** cite technology or platform problems.

### 5.3 Platform volumes (vendor-reported; not independently audited)

| Platform | Figure | Date | Source |
|---|---|---|---|
| IQAX | **1,000,000+ eBL transactions** (+250% in 18 months); 40,000+ customers; 100+ economies | 27 May 2026 | [S84] |
| GSBN | 14,000+ customers; **300,000+ eBLs issued and transferred** | 28 Aug 2024 | [S86] |
| WaveBL | "501,009 eBL issuances" (site counter); 130+ countries | undated | search summary [S80]. Earlier: 150,000+ in 2022 |
| CargoX | 160,000+ companies; **12 million trade documents** (all types, not only eBLs) since 2018 | 4 Jun 2026 | [S53] |
| ICE CargoDocs | 10,000+ companies; 60 banking groups; 83 economies (Electronic Title Documents) | accessed 2026 | [S74] |
| Komgo | 10,000+ corporate users; 60+ banks | 2025 | [S94] |
| Contour (closed) | 60–70 transactions/month | Nov 2023 | [S96] |

Economics: DCSA/McKinsey estimate **US$6.5bn** direct savings and **US$30–40bn** of additional trade from full eBL adoption [S54]. Low-quality market research (TBRC, via search) puts the "e-BL blockchain market" at US$0.43bn in 2025 and US$0.54bn in 2026; unverified, do not rely on it.

### 5.4 Pricing signals

- **Providers:**
  - **CargoX:** free eBL issuance and transfer until end-2026 [S98].
  - **WaveBL:** single payer covers the whole lifecycle; consumption-based annual credits [S80].
  - **TradeTrust:** open source, so only integration cost and gas (inferred).
  - ICE, Bolero, IQAX, edoxOnline, Secro, Enigio: **not public** (gap).
- **Carrier-side "paper penalties" that push eBL:**
  - **Hapag-Lloyd:** US$50 fee for manually processed (printed or couriered) BLs in the US and Canada from 1 Jan 2026, with WaveBL and IQAX recommended as alternatives [S108].
  - **Maersk:** global Transport Document Issuance Service fee (from 10 Mar 2025) when the BL is issued away from origin [S110].
  - **MSC:** US$50 per eBL for US exports (AJOT; date unverified) [S109].
  - **ONE:** US$30 BL courier fee (search).
- **Customs filings as a revenue analogue** (from the CargoX corpus): ACI fees in the US, Canada, Japan and Brazil range from US$15 to US$40, averaging about US$25 per filing. CargoX's Egypt ACI charge is US$150 per ACID plus US$3/doc capped at US$15. UAE MPCI overage is US$2 per filing (corpus: `help/…422528…`, `help/…712853…`, `site/…what-advance-cargo-information…`).

### 5.5 Middle East digital trade corridors and initiatives relevant to Kuwait

| Initiative | Date | Parties | Relevance | Source |
|---|---|---|---|---|
| **UAE–Kuwait Virtual Trade Corridor** MoU | 4 Apr 2022 | AD Ports Group / **Maqta Gateway (ATLP)**, **Kuwait General Administration of Customs**, ADDED | Pre-arrival data sharing, cross-validation, pre-clearance, fast lanes for perishables | [S101] |
| **Kuwait – GCC customs link (phase 1)** | 2 Jan 2026 | KGAC + GCC Customs Union Authority | Secure exchange of declaration data and supporting documents among all GCC states | [S102] |
| **Saudi–Kuwait land customs technical link** | reported 3 Aug 2026 | Saudi and Kuwaiti customs | Pre-arrival data before Al-Khafji / Al-Ruqai crossings; railway cooperation to finish by end-2026 | [S103] |
| **Dubai Customs – Kuwait Customs integration** | from Jan 2017 | Dubai Customs, Kuwait Customs | Risk-engine-based auto-clearance; **~70% of Kuwait port imports originate from Dubai** | [S104] (STALE, 2016/17) |
| **Abu Dhabi Customs – GSBN** | 30 Jan 2026 | AD Customs, GSBN | Uses eBL data from GSBN for customs clearance | [S88] |
| **CargoX – Abu Dhabi Customs – Shanghai E&P digital trade corridor** | 3 Dec 2025 (at CIIE) | CargoX, AD Customs (TradeChain uses CargoX tech), Shanghai E&P (Easipass) | China–UAE eDocument corridor | [S99] |
| **Singapore–ADGM MLETR pilot** | Nov 2021 | MAS, IMDA, FSRA-ADGM, DBS, Emirates NBD, StanChart | First MLETR-to-MLETR cross-border eBL/finance pilot (TradeTrust) | [S29] |
| **India–UAE Virtual Trade Corridor (MAITRI)** | announced Sep 2024; PoC scaling | India/UAE; Nhava Sheva, Deendayal, **Jebel Ali** | Paperless customs/logistics under CEPA; digital backbone for **IMEC** | [S105] |
| **UAE Trade Connect → Haifin** | live Apr 2021 | e&, Avanza, UAE Central Bank steering committee + 7 banks (FAB, ENBD, Mashreq …) | Blockchain invoice-duplication check; 13 participants; AED 120bn (2023) | [S106] |
| **Bahrain first ICE CargoDocs eBL import** | 23 Jul 2024 | Anglo American, Bahrain Steel, DBS, HSBC Bahrain | MLETR-country import with LC | [S76] |
| **Qatar MLETR taskforce** | Jul 2025 | ICC Qatar, Qatar Chamber | Draft law, stage 6 | [S23] |
| **Saudi ZATCA BL endorsement e-service** | 10 Feb 2022 | ZATCA (FASAH ecosystem) | State-run electronic transfer of cargo ownership at import | [S22] |
| **Egypt ACI (Nafeza)** and **UAE MPCI** via CargoX | 2021– / 2025– | Egyptian Customs / UAE | Mandatory pre-arrival filing of BL data: a government-driven volume anchor | corpus |
| Regional risk | Q1 2026 | – | Force-majeure declarations across Qatar, Iraq, UAE, **Kuwait**, Bahrain after Iranian strikes on infrastructure and shipping routes: a resilience argument for paperless documents | [S41 Q1-2026] |

---

## 6. Implications for a Kuwait CargoX-like platform (inferred synthesis)

1. **Legal roadmap.**
   - (a) Amend Law 20/2014 (as amended by DL 148/2025) or pass a stand-alone ETR law implementing **MLETR Arts 10–12, 16–19**.
   - (b) Amend Maritime Commercial Law 28/1980 Arts 176–177, which require a written BL in two originals.
   - (c) Issue France-style **implementing regulations**: unicité, exclusive control, eID assurance level, integrity report, and **independent certification every ≤5 years** [S33].
   - (d) Recognise foreign ETRs (MLETR Art. 19).
   - (e) Consider signing and ratifying the **NCD Convention** (signing 26 Oct 2026, Accra).
   - Qatar's July 2025 draft [S23] and Bahrain's 2018 law [S26] are the nearest GCC templates.
2. **Until then:** offer English/ETDA-law, Singapore-law or Bahrain-law e-bills (as Credore and ICE Local Law do [S4][S73]), and join the **DCSA Standard Annex v2** to reach IG-compatible, interoperable status [S53].
3. **IG approval** under the 2025 deemed-approval route needs "compliant e-bills only" plus reliability evidence (independent audit or certification, or industry standards). Plan ISO 27001, SOC 2 (inferred), and a formal MLETR/ETDA reliability audit [S5].
4. **Standards stack:** DCSA eBL 3.0 (SI/TD, Issuance, Surrender), **PINT 3.0**, CTR, BIMCO eBL v2.0 (bulk, especially oil and petrochemicals, key for Kuwait), FIATA eFBL (multimodal to Iraq and Saudi Arabia), WCO DM 4.3 (customs reuse), ISO 5909, LEI/vLEI, UN/CEFACT MMT RDM [S57][S58][S65][S66][S68][S70].
5. **Volume anchors:** as with CargoX in Egypt and the UAE, integrate with KGAC pre-arrival, the GCC customs link, the UAE–Kuwait corridor, KPA delivery orders, and KPC / petrochemical exporters' BLs (inferred).
6. **Competitive posture:** incumbents are already free or cheap and interoperable. Differentiation should come from **Kuwait-law certainty** (once enacted), **Arabic and government integration**, and **bank connectivity (eUCP 2.1)** with NBK, KFH and others (inferred).

---

## Open questions / gaps

1. **Kuwait DL 148/2025 full text:** does amended Art. 2 still keep exclusion (D), "any event that the law requires … in writing … or subject to a specific provision in another law"? Does it introduce any control or transferable-record concept? I could not obtain the official text (Kuwait Al-Youm) or the Tamimi full article (JS wall). Summaries: [S15][S16][S17].
2. **Kuwait Maritime Commercial Law 28/1980:** any amendment since 1980 affecting Arts 176–177? Is a Maritime Law revision planned?
3. **Kuwait's policy stance on MLETR:** any MOCI, CBK or KGAC statement? Its stage on the current ICC DSI tracker (the accessible version is STALE, c. 2022 [S48])?
4. **Saudi Commercial Maritime Law (2018/19):** does it contain an electronic BL article? Not verified; the Saudi–Egyptian comparative article was inaccessible (503).
5. **UAE onshore:** does Federal Decree-Law 46/2021 cover transferable records or exclude negotiable instruments? The DSAA says it "aligns with MLETR", but UNCITRAL lists only ADGM (**CONFLICT**). The primary text was not downloadable (TLS certificate expired on government.ae; uaelegislation.gov.ae blocked).
6. **Qatar:** status of the draft MLETR law after July 2025; the exact law number of the current e-commerce law.
7. **India:** does the Bills of Lading Act 2025 recognise eBLs? **CONFLICT** between DCSA [S55] and Fox Mandal [S39].
8. **DCSA CTR:** who operates the DCSA Control Tracking Registry, what its API is, and whether third parties (e.g. a Kuwaiti national registry) can operate a CTR.
9. **Pricing** for ICE CargoDocs, Bolero, IQAX, edoxOnline, Secro, Enigio and TradeGo is not public. Carrier eBL fee levels in GCC ports are unknown.
10. **Middle East presence** of Bolero, ICE, IQAX, edoxOnline, Secro and Enigio (offices, Gulf carriers such as Milaha, Asyad, KOTC and Kuwait's shipping companies, Gulf banks). Not researched in depth.
11. **eBL adoption in GCC ports** (share of eBLs at Shuwaikh, Shuaiba and Mubarak Al-Kabeer ports; Jebel Ali; King Abdulaziz): no data found.
12. **NCD Convention:** confirm the signing ceremony date and place (26 Oct 2026, Accra, per Ghana; "summer 2026" per Hill Dickinson) and list the signatories. Also the UNGA adoption date (15 vs 16 Dec 2025).
13. **UK ETDA s.1 list and s.2(5) reliability factors:** quoted from memory; verify against legislation.gov.uk.
14. **UCC 2022 amendments to §7-106**: details not verified.
15. **Kuwait LEI issuance / GLEIF LOU coverage**, and PACI Mobile ID's eIDAS-equivalent assurance level: not researched.
16. **Whether Kuwait participates in the WTO E-commerce JSI**, and any Kuwaiti digital economy agreements with MLETR clauses: not verified.
17. **Maqta ATLP metrics:** a search summary mentioned "AED 125 million digital revenues in Q1 2025" and "100+ entities", but I could not confirm the primary source, so these figures were excluded.
18. **Decree-Law No. 10 of 2026 (Kuwait digital commerce):** content not accessed (403).

---

## Sources

(Accessed 2026-09-30 unless noted. Dates are publication dates where known.)

- **[S1]** UNCITRAL, *Status: MLETR* (undated, "updated whenever informed"). https://uncitral.un.org/en/texts/ecommerce/modellaw/electronic_transferable_records/status
- **[S2]** UNCITRAL, *Model Law on Electronic Transferable Records with Explanatory Note* (UN, 2018; Model Law adopted 13 Jul 2017). https://uncitral.un.org/sites/uncitral.un.org/files/media-documents/uncitral/en/mletr_ebook_e.pdf
- **[S3]** UNCITRAL, *MLETR overview*. https://uncitral.un.org/en/texts/ecommerce/modellaw/electronic_transferable_records
- **[S4]** International Group of P&I Clubs, *IG Approved Electronic Bill of Lading Systems* (live list, accessed 2026-09-30). https://igpandi.org/article/ig-approved-electronic-bill-of-lading-systems
- **[S5]** IG P&I, *Electronic Bills of Lading: Notification of new process* (4 Feb 2025). https://igpandi.org/article/electronic-bills-of-lading-notification-of-new-process
- **[S6]** IG P&I, *Electronic Bills of Lading* (20 Sep 2023). https://www.igpandi.org/article/electronic-bills-of-lading/
- **[S7]** CargoX, *CargoX becomes the first public blockchain (Ethereum) BL provider approved by the IG* (20 Feb 2020). https://cargox.io/content-hub/cargox-becomes-first-public-blockchain-ethereum-bill-lading-provider-approved-international-group-pi-clubs
- **[S8]** GTR, *IGP&I approves TradeLens eBL system* (Mar 2021; effective 24 Mar 2021). https://www.gtreview.com/news/fintech/igpi-approves-tradelens-electronic-bill-of-lading-system-for-its-members/
- **[S9]** Standard Club circular, *essDOCS, Bolero, E-Title Authority* (23 Oct 2015). https://www.standard-club.com/fileadmin/uploads/standardclub/Documents/Import/publications/circulars/2015-standard-club-circulars/2941145-23-october-2015-standard-asia-circular-electronic-paperless-trading-systems-essdocs-bolero-e-title-authority-pte-ltd.pdf ; Skuld summary https://cms12.skuld.com/topics/cargo/e-trading/electronic-paperless-trading-systems-essdocs-bolero-and-e-title/
- **[S10]** London P&I Club, *Electronic paperless trading: … Global Share S.A. edoxOnline* (11 Jun 2019). https://www.londonpandi.com/insights-resources/electronic-paperless-trading-electronic-shipping-solutions-bolero-international-ltd-e-title-authority-pte-ltd-global-share-sa-edoxonline-platform-5569/ ; edoxOnline https://web.edoxonline.com/?p=1879
- **[S11]** West P&I, *Notice No. 2 2024-25: Enigio trace:original* (Apr 2024). https://www.westpandi.com/News-and-Resources/Notice-To-Members/2024-2025/No-2-2024-25-Electronic-(Paperless)-Trading-Enigio
- **[S12]** West P&I, *No. 15 2023/24: Approval of eTEU eBL Platform* (Dec 2023). https://westpandi.com/News-and-Resources/Notice-To-Members/2023-2024/No-15-2023-24-Electronic-(Paperless)-Trading-Appro
- **[S13]** London P&I, *Approval of the BRITC eBL system* (2 Apr 2024). https://www.londonpandi.com/insights-resources/electronic-paperless-trading-approval-of-the-britc-ebl-system-provided-by-britc-etrade-solution-co-ltd-5645/
- **[S14]** State of Kuwait, *Law No. 20 of 2014 Concerning Electronic Transactions* (English translation, KDIPA; uploaded Aug 2022). https://kdipa.gov.kw/wp-content/uploads/2022/08/%D9%82%D8%A7%D9%86%D9%88%D9%86-%D8%A7%D9%84%D9%85%D8%B9%D8%A7%D9%85%D9%84%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D9%84%D9%83%D8%AA%D8%B1%D9%88%D9%86%D9%8A%D8%A9-20-%D9%84%D8%B3%D9%86%D8%A9-2014-%D9%85%D8%AA%D8%B1%D8%AC%D9%85-%D8%A8%D8%A7%D9%84%D9%84%D8%BA%D8%A9-%D8%A7%D9%84%D8%A7%D9%86%D8%AC%D9%84%D9%8A%D8%B2%D9%8A%D8%A9.pdf
- **[S15]** Al-Jarida, *مرسومان بتعديل قانوني «المعاملات الإلكترونية» و«التوثيق»* (30 Sep 2025). https://www.aljarida.com/article/110608
- **[S16]** GLA & Company (Legal500), *Kuwait Enacts Decree-Law No. 148 of 2025 Amending the Electronic Transactions Law* (late 2025). https://www.legal500.com/firms/238128-gla-company/c-kuwait/news-and-developments/kuwait-enacts-decree-law-no-148-of-2025-amending-the-electronic-transactions-law
- **[S17]** Al Tamimi & Co. (Mondaq), *Updates To Kuwait's Electronic Transactions Law* (10 Nov 2025). https://webiis08.mondaq.com/contracts-and-commercial-law/1702722/updates-to-kuwaits-electronic-transactions-law ; original https://www.tamimi.com/news/updates-to-kuwaits-electronic-transactions-law/
- **[S18]** T. S. Alawneh, "The Application of UNCITRAL MLETR in Kuwait: A Comparative Study", *Journal of Law*, Kuwait University, Vol. 48 No. 2 (June 2024). https://journals.ku.edu.kw/jol/index.php/jol/article/download/3039/2869
- **[S19]** Hague Rules parties: Wikipedia *Hague Rules* (Kuwait accession 25 Jul 1969). https://en.wikipedia.org/wiki/Hague_Rules ; Mondaq *Demurrage payments in Kuwait* (Hague Rules applicable in Kuwait; date unverified). https://www.mondaq.com/marine-shipping/643646/demurrage-payments-in-kuwait
- **[S20]** Saudi Arabia, *Electronic Transactions Law*, Royal Decree M/18 (27 Mar 2007), MISA translation (uploaded Aug 2025). https://misa.gov.sa/app/uploads/2025/08/Electronic-Transactions-Law.pdf
- **[S21]** Chambers, *Shipping 2026: Saudi Arabia* (Daudpota International, 2026). https://gpg-pdf.chambers.com/shipping-2026/527/
- **[S22]** ZATCA, *Transfer of Goods Ownership (Endorsement of Bills of Lading)* e-service (released 10 Feb 2022). https://zatca.gov.sa/en/eServices/Pages/eServices_259.aspx
- **[S23]** The Peninsula (Qatar), *Qatar advances to Stage 6 in implementation of UNCITRAL MLETR* (8 Jul 2025). https://thepeninsulaqatar.com/article/08/07/2025/qatar-advances-to-stage-6-in-implementation-of-uncitral-model-law-on-mletr ; Gulf Times https://www.gulf-times.com/article/707118/qatar/qatar-advances-to-stage-6-in-implementation-of-uncitral-model-law-on-mletr
- **[S24]** Oman, *Royal Decree No. 39/2025 promulgating the Electronic Transactions Law* (9 Apr 2025; Official Gazette 1591, 13 Apr 2025). https://qanoon.om/p/2025/rd2025039/
- **[S25]** Decree.om blog, *New Electronic Transactions Law Issued* (21 Apr 2025). https://blog.decree.om/2025/new-electronic-transactions-law-issued/
- **[S26]** Bahrain EDB, *Bahrain … first nation to enact UNCITRAL MLETR* (2019). https://www.bahrainedb.com/latest-news/bahrain-creates-history-as-first-nation-to-enact-uncitral-model-law-on-electronic-transferable-records ; Law 55/2018 PDF https://www.mola.gov.bh/MediaManager/Media/Documents/Laws/L5518.pdf
- **[S27]** FONASBA, *Membership Survey Brazil: e-BoL responses* (16 Apr 2025), including the Dubai Shipping Agents Association response quoting UAE Maritime Law Art. 163. https://www.fonasba.com/wp-content/uploads/2025/07/FONASBA-BRAZIL-20250416_BoL-RESPONSES.pdf
- **[S28]** CMS, *UAE introduces new Maritime Law* (2024; in force 29 Mar 2024). https://cms.law/en/omn/legal-updates/uae-introduces-new-maritime-law-to-boost-shipping-industry
- **[S29]** GTR, *Singapore and Abu Dhabi pilot first MLETR-enabled trade transaction* (Nov 2021). https://www.gtreview.com/news/fintech/singapore-and-abu-dhabi-pilot-first-mletr-enabled-trade-transaction/ ; Linklaters (25 Nov 2021) https://www.linklaters.com/en/knowledge/publications/alerts-newsletters-and-guides/2021/november/25/worlds-first-digital-trade-financing-pilot
- **[S30]** UK, *Electronic Trade Documents Act 2023*, s.2 (in force 20 Sep 2023). https://www.legislation.gov.uk/ukpga/2023/38/section/2 ; contents https://www.legislation.gov.uk/ukpga/2023/38/contents/enacted
- **[S31]** Rajah & Tann, *ETA amended on 19 March 2021 to include ETRs* (Mar 2021). https://www.rahmatlim.com/sg/publication/articles/17909/electronic-transactions-act-amended-on-19-march-2021-to-include-electronic-transferable-records ; Allen & Gledhill, *ET (Amendment) Bill passed* (Feb 2021; Part IIA ss.16A–16S). https://www.allenandgledhill.com/sg/publication/articles/17725/electronic-transactions-amendment-bill-passed-to-provide-for-electronic-transferable-records-and-electronisation-of-negotiable-instruments-documents-of-title-and-bills-of-lading
- **[S32]** France, *Loi n° 2024-537 du 13 juin 2024* (Légifrance). https://www.legifrance.gouv.fr/loda/id/JORFTEXT000049707573 ; TFG, *France joins MLETR club* (Jun 2024). https://www.tradefinanceglobal.com/posts/france-joins-mletr-club-recognisingtitre-transferable-electronique
- **[S33]** France, *Décret n° 2025-811 du 12 août 2025 relatif à la définition de la méthode fiable…* (JORF 14 Aug 2025). https://www.icc-france.fr/wp-content/uploads/2025/08/Decret-2025-811.pdf ; ELI https://www.legifrance.gouv.fr/eli/decret/2025/8/12/2025-811/jo/texte
- **[S34]** Germany, *§516 HGB* (buzer.de). https://www.buzer.de/516_HGB.htm ; Bundestag Lobbyregister RV0001828 (5 Jan 2026). https://www.lobbyregister.bundestag.de/media/e2/05/677691/Lobbyregister-Regelungsvorhaben-Detailansicht-RV0001828-2026-01-05_14-26-11.pdf
- **[S35]** Netherlands: KVNR, *Per 1 juli treedt wet voor elektronisch cognossement in werking* (2026). https://kvnr.nl/nl/actueel/pdf/per-1-juli-treedt-wet-voor-elektronische-cognossement-in-werking ; Eerste Kamer dossier 36743 https://www.eerstekamer.nl/wetsvoorstel/36743_wet_invoering_elektronisch ; Staatsblad 2026, 140 https://zoek.officielebekendmakingen.nl/stb-2026-140.odt ; GTR, *Dutch government unveils MLETR-lite bill* (22 May 2025). https://www.gtreview.com/news/digital-trade/dutch-government-unveils-mletr-lite-digital-trade-bill/
- **[S36]** Global Law Experts, *China Maritime Code 2026 changes* (2026). https://globallawexperts.com/china-maritime-code-2026-changes/ ; Reed Smith, *China adopts new provisions on electronic documents effective 1 September 2026* (2026). https://www.reedsmith.com/articles/china-adopts-new-provisions-on-electronic-documents-effective-1-september-2026/ ; Rödl & Partner (17 Jul 2026). https://www.roedl.com/en/insights/china-drives-digital-transformation-forward-new-e%E2%80%91document-regulation/
- **[S37]** LOGI-TODAY (Japan), on the Japan Trade DX Association petition re Commercial Code eBL amendment (Sep 2026). https://www.logi-today.com/994065 ; City-Yuwa, *Summary of the Draft Outline for Amendments to the Commercial Code (Bills of Lading)* (2024). https://www.city-yuwa.com/global/en/publications/articles/16885/
- **[S38]** HKSAR Government press release, *Consultation on digitalisation of B2B trade documents* (29 Dec 2025). https://www.info.gov.hk/gia/general/202512/29/P2025122900233.htm ; LCQ7 (1 Apr 2026) https://www.info.gov.hk/gia/general/202604/01/P2026040100535.htm
- **[S39]** Fox Mandal, *Old waters, new law: Parliament clears Bills of Lading Bill 2025* (Jul 2025). https://foxmandal.in/News/old-waters-new-law-parliament-clears-bills-of-lading-bill-2025/
- **[S40]** Thompson Coburn, *Electronic Bills of Lading* (Aug 2024). https://www.thompsoncoburn.com/wp-content/uploads/2024/08/TSL-Article-Electronic-Bills-of-Lading.pdf ; e.g. Colorado UCC Art. 7 https://law.justia.com/codes/colorado/title-4/article-7/
- **[S41]** essCert, *Digital Trade Insights*: Q4 2025 https://www.esscert.com/press-room/digital-trade-insights-q4-2025 ; Q1 2026 https://www.esscert.com/press-room/digital-trade-insights-q1-2026 ; Q2 2026 https://www.esscert.com/press-room/digital-trade-insights-q2-2026
- **[S42]** UNCITRAL, *Transport of goods texts* and *UN Convention on Negotiable Cargo Documents* (res. 80/162, 15 Dec 2025). https://uncitral.un.org/en/texts/transportgoods ; https://uncitral.un.org/en/ncdconvention
- **[S43]** UNCITRAL, *Rotterdam Rules status* (accessed 2026-09-30). https://uncitral.un.org/en/texts/transportgoods/conventions/rotterdam_rules/status
- **[S44]** Hill Dickinson, *UN Convention on Negotiable Cargo Documents: focus and aims* (12 Feb 2026). https://www.hilldickinson.com/our-view/articles/un-convention-on-negotiable-cargo-documents-focus-and-aims/
- **[S45]** TT Club, *TT Talk: Adoption of the UN Convention on Negotiable Cargo Documents* (3 Mar 2026). https://www.ttclub.com/news-and-resources/news/article/tt-talk-adoption-of-the-united-nations-convention-on-negotiable-cargo-documents/
- **[S46]** Ghana Shippers' Authority, *Ghana to host signing of historic UN NCD Convention in 2026* (2026). https://shippers.org.gh/index.php/ghana-to-host-signing-of-historic-un-negotiable-cargo-documents-convention-in-2026-as-the-ghana-shippers-authority-participates-in-its-development/
- **[S47]** GTR, *ICC launches tracker to map digital cargo document treaty progress* (18 Jun 2026). https://www.gtreview.com/news/digital-trade/icc-launches-tracker-to-map-digital-cargo-document-treaty-progress/
- **[S48]** ICC DSI, *MLETR tracker* (undated PDF, c. 2022, STALE). https://www.dsi.iccwbo.org/_files/ugd/8e49a6_c49ba4c876854604b7ac5758529fc148.pdf ; ICC DSI, *MLETR's role in digitalizing trade* (Aug 2024). https://www.dsi.iccwbo.org/_files/ugd/8e49a6_7905693efea14b9284a575dcf6589e73.pdf
- **[S49]** TFG, *Released: eUCP Version 2.1 aligning with MLETR* (2023). https://www.tradefinanceglobal.com/posts/released-eucp-version-2-1-aligning-with-mletr ; ICC, *eURC Version 1.1* (effective 1 Jul 2023). https://iccwbo.org/news-publications/policies-reports/urc-522-icc-uniform-rules-for-collections-supplement-for-electronic-presentation-eurc-version-1-1/ ; ICC eUCP 2.0 PDF https://iccwbo.org/wp-content/uploads/sites/3/2022/03/823E_eUCP_FInal.pdf
- **[S50]** ICC, *URDTT Version 1.0* (1 Oct 2021). https://2go.iccwbo.org/uniform-rules-for-digital-trade-transactions-urdtt-version-1.html ; Mondaq summary (2021) https://www.mondaq.com/turkey/marketing/1121252/icc-publishes-uniform-rules-for-digital-trade-transactions
- **[S51]** G7, *Framework for G7 Collaboration on Electronic Transferable Records* (28 Apr 2021). https://g7.utoronto.ca/ict/2021-annex_4-framework-records.html
- **[S52]** DCSA, *eBL interoperability milestone* (15 May 2025). https://dcsa.org/newsroom/ebl-interoperability-milestone
- **[S53]** DCSA, *Five eBL Platforms Adopt DCSA Interoperability Annex* (4 Jun 2026). https://dcsa.org/newsroom/five-ebl-platforms-adopt-dcsa-interoperability-annex
- **[S54]** DCSA, *DCSA members commit to a fully standardised eBL by 2030* (15 Feb 2023). https://dcsa.org/newsroom/dcsas-member-carriers-commit-to-a-fully-standardised-electronic-bill-of-lading-by-2030
- **[S55]** DCSA / FIT Alliance, *Unlocking Digital Trade: eBL Interoperability for Container Shipping* (webinar deck, 27 Nov 2025). https://www.bimco.org/media/25ufac3s/dcsa_fit-alliance-webinar_nov-27-2025.pdf
- **[S56]** DCSA, *eBL platform interoperability* page (accessed 2026-09-30). https://dcsa.org/our-mission/ebl-interoperability-platform
- **[S57]** DCSA, *eBL Platform Interoperability API (PINT) 3.0.0* OpenAPI (Apache-2.0; accessed 2026-09-30). https://raw.githubusercontent.com/dcsaorg/DCSA-OpenAPI/master/pint/v3/EBL_PINT_v3.0.0.yaml
- **[S58]** DCSA, *eBL 3.0.0 (SI & TD)* and *eBL Issuance 3.0.0* OpenAPI. https://raw.githubusercontent.com/dcsaorg/DCSA-OpenAPI/master/ebl/v3/EBL_v3.0.0.yaml ; https://raw.githubusercontent.com/dcsaorg/DCSA-OpenAPI/master/ebl/v3/issuance/EBL_ISS_v3.0.0.yaml ; repo README https://raw.githubusercontent.com/dcsaorg/DCSA-OpenAPI/master/README.md
- **[S59]** DCSA, *Implementing eBL TD digital signatures* (guide v03). https://reference.dcsa.org/content/standards/guidelines/implementing-ebl-td-digital-signatures
- **[S60]** CargoX, *Interoperable eBL enters production* (15 May 2025). https://cargox.io/content-hub/interoperable-ebl-enters-production-a-milestone-for-the-industry
- **[S61]** Breakbulk News, *Shipping industry pushes toward eBLs as adoption reaches 11% in 2025* (2025). https://breakbulk.news/shipping-industry-pushes-toward-electronic-bills-of-lading-as-adoption-reaches-11-in-2025/
- **[S62]** GTR, *Half of firms eBL-ready but bank adoption lags, survey finds* (Dec 2024). https://www.gtreview.com/news/fintech/half-of-firms-ebl-ready-but-bank-adoption-lags-survey-finds/
- **[S63]** ICC, *Survey shows steady rise of global adoption of eBLs* (2024). https://iccwbo.org/news-publications/news/survey-shows-steady-rise-of-global-adoption-of-electronic-bills-of-lading/
- **[S64]** BIMCO, *Electronic Bills of Lading Clause 2014*. https://www.bimco.org/contractual-affairs/bimco-clauses/current-clauses/electronic-bills-of-lading-clause-2014/
- **[S65]** Maritime Gateway, *BIMCO updates eBL standard to support next stage of digital trade* (26 Sep 2026). https://www.maritimegateway.com/bimco-updates-ebl-standard-to-support-next-stage-of-digital-trade/
- **[S66]** FIATA, *FIATA Launches eFBL Guide* (1 Apr 2026). https://fiata.org/n/fiata-launches-efbl-guide-a-roadmap-to-digital-freight-forwarding-and-trusted-trade/ ; CargoX eFBL https://cargox.io/content-hub/cargox-powers-a-breakthrough-in-multimodal-transport-documentation-the-fiata-efbl
- **[S67]** AJOT, *FIATA launches paperless FBL solution* (2022). https://www.ajot.com/news/fiata-launches-paperless-fbl-solution-allowing-freight-forwarders-to-issue-secured-paperless-fbl-through-their-everyday-tms-and-alternative-software-tools ; GTR, *FIATA partners with Komgo on eFBL*. https://www.gtreview.com/news/digital-trade/fiata-partners-with-komgo-on-electronic-forwarders-bill-of-lading/
- **[S68]** WCO, *Data Model Version 4.2.0* (15 Jul 2025). https://www.wcoomd.org/en/media/newsroom/2025/july/world-customs-organization-releases-data-mode.aspx ; *WCO Data Model at 30 / Version 4.3.0* (15 Jul 2026). https://www.wcoomd.org/en/media/newsroom/2026/july/the-wco-data-model-at-30-wco-celebrates-three-decades-of-data-interoperability.aspx
- **[S69]** ICC, *DSI launches complete framework for supply chain digitalisation (KTDDE)* (24 Apr 2024). https://iccwbo.org/news-publications/news/icc-digital-standards-initiative-launches-complete-framework-for-supply-chain-digitalisation ; TFG KTDDE https://www.tradefinanceglobal.com/posts/final-ktdde-report-icc-dsis-18-month-journey-harmonise-trade-documents/ ; KTDDE BoL https://www.digitalizetrade.org/ktdde/trade-documents/BoL
- **[S70]** ISO, *ISO 5909 – Business processes and data interchange of eBL based on DLT* (project 84288; published Jan 2026 per search). https://committee.iso.org/es/sites/isoorg/contents/data/standard/08/42/84288.html
- **[S71]** UNECE, *Multimodal data exchange harmonization (MMT RDM)* (30 Sep 2021). https://www.carecprogram.org/uploads/4th_RTG_Meeting_Session4_UNECE_Multimodal_Data_Exchange_Harmonization_20210930_EN.pdf
- **[S72]** GLEIF, *GLEIF confirms TradeGo as Qualified vLEI Issuer* (9 Jul 2025). https://www.gleif.org/en/newsroom/press-releases/gleif-confirms-tradego-as-qualified-vlei-issuer-ushering-in-a-new-era-of-trusted-digital-trade ; Mondo Visione, *GLEIF and WaveBL…* (11 Jul 2024). https://mondovisione.com/media-and-resources/news/gleif-and-wavebl-take-trust-and-transparency-in-trade-shipping-to-the-next-level-2024711
- **[S73]** Hellenic Shipping News, *ICE Digital Trade announces IG P&I approval for Local Law eB/L solution* (10 Nov 2023). https://www.hellenicshippingnews.com/?p=1013667
- **[S74]** ICE, *Digital Trade* (accessed 2026-09-30). https://www.ice.com/digital-trade
- **[S75]** GTR, *Intercontinental Exchange buys essDocs* (13 Apr 2022). https://www.gtreview.com/news/digital-trade/intercontinental-exchange-buys-essdocs/
- **[S76]** Anglo American, *Anglo American and Bahrain Steel complete first ICE CargoDocs eBL transaction for imports* (23 Jul 2024). https://www.angloamerican.com/site-services/customer-news/anglo-american-and-bahrain-steel-complete-the-first-ice-cargodocs-ebl-transaction-for-imports
- **[S77]** GTR, *WiseTech buys Bolero* (1 Jul 2022). https://www.gtreview.com/?p=100267
- **[S78]** Hellenic Shipping News, *Evergreen Line eBLs reach more trade participants through WiseTech's Bolero Galileo* (2 Sep 2026). https://www.hellenicshippingnews.com/?p=1146329
- **[S79]** Bolero Rulebook (hosted by CargoWise). https://www.cargowise.com/media/k5hpl0m2/bolero-rulebook.pdf ; academic description (Bond Univ.) https://research.bond.edu.au/en/publications/lading-without-bills-how-good-is-bolero-bill-of-lading/
- **[S80]** WaveBL, *FAQ* (accessed 2026-09-30). https://wavebl.com/frequently-asked-questions/
- **[S81]** Container News, *WaveBL raises US$26 million* (6 Jun 2023). https://container-news.com/wavebl-raises-us26-million-in-latest-funding-round
- **[S82]** AJOT, *WaveBL completes network connectivity PoV with Swift, five global banks and MSC* (date unverified). https://www.ajot.com/news/wavebl-completes-a-groundbreaking-network-connectivity-proof-of-value-pov-with-swift-the-participation-of-five-global-banks-and-leading-ocean-carrier-ebl-issuer-msc
- **[S83]** MSC, *MSC introduces new eBL using WAVE BL's platform* (Apr 2021). https://www.msc.com/brb/press/press-releases/2021-april/msc-introduces-new-electronic-bill-of-lading?lang=de-de
- **[S84]** Startup Recipe, *IQAX surpasses one million eBLs* (27 May 2026). https://en.startuprecipe.co.kr/?p=27129 ; IQAX, *First to launch latest eBL from DCSA* (Jun 2025). https://www.iqax.com/en/newsroom/iqax-first-to-launch-latest-ebl-from-dcsa-en/ ; Hellenic Shipping News https://www.hellenicshippingnews.com/?p=1093835
- **[S85]** GTR, *GSBN teams up with eBL providers to develop interoperable solution* (19 Mar 2025). https://www.gtreview.com/news/digital-trade/gsbn-teams-up-with-ebl-providers-to-develop-interoperable-solution/ ; Hellenic Shipping News, *Banks embrace eBL interoperability … Thailand and China*. https://www.hellenicshippingnews.com/banks-embrace-ebl-interoperability-with-live-cross-platform-trade-finance-transaction-in-thailand-and-china/
- **[S86]** AJOT, *GSBN joins HKMA's Project Ensemble…* (28 Aug 2024). https://www.ajot.com/news/gsbn-joins-hkmas-project-ensemble-to-accelerate-electronic-bill-of-lading-tokenisation-and-bridge-multi-trillion-dollar-trade-finance-gap
- **[S87]** GTR, *GSBN gets the nod from IGP&I for its eBL system*. https://www.gtreview.com/news/fintech/gsbn-gets-the-nod-from-igpi-for-its-electronic-bill-of-lading-system/ ; GTR, *GSBN notches up first bulk eBL issuance*. https://www.gtreview.com/news/fintech/gsbn-notches-up-first-bulk-electronic-bill-of-lading-issuance-brings-in-new-member/
- **[S88]** Abu Dhabi Customs, *Abu Dhabi Customs and GSBN sign cooperation agreement* (30 Jan 2026; updated 3 Feb 2026). https://www.adcustoms.gov.ae/Media-Centre/News/Abu-Dhabi-Customs-and-GSBN-Sign-Cooperation-Agreement-to-Enhance-Digital-Customs-Clearance
- **[S89]** TradeTrust, *token-registry* (GitHub; accessed 2026-09-30). https://github.com/TradeTrust/token-registry
- **[S90]** Allen & Gledhill, *IMDA launches TradeTrust Readiness Programme…* (Feb 2026). https://www.allenandgledhill.com/sg/publication/articles/32362/imda-launches-tradetrust-readiness-programme-to-enhance-adoption-of-electronic-bills-of-lading ; Rajah & Tann https://www.rajahtannasia.com/?p=188594
- **[S91]** Digitalize Trade (ESCAP), *TradeTrust service profile*. https://www.digitalizetrade.org/services/tradetrust ; IMDA TradeTrust https://www.imda.gov.sg/how-we-can-help/digital-utilities/tradetrust
- **[S92]** Finastra, *Enigio trace:original factsheet* (May 2024). https://www.finastra.com/sites/default/files/file/2024-05/resource-enigio-traceoriginal-factsheet.pdf ; TFG, *Enigio patents (US, SG)*. https://www.tradefinanceglobal.com/posts/enigios-traceoriginal-technology-patented-in-usa-and-singapore/ ; GTR, *Enigio "digital envelope"*. https://www.gtreview.com/news/digital-trade/enigio-to-add-digital-envelope-product-to-traceoriginal-offering/
- **[S93]** Hellenic Shipping News, *Electronic (Paperless) Trading – Covantis eBL powered by Secro*. https://www.hellenicshippingnews.com/?p=1064074 ; Seedtable, *Secro Series A (May 2025)*. https://seedtable.com/companies/secro/funding-rounds/series-a-2025-05 ; Ledger Insights on Covantis https://www.ledgerinsights.com/cargill-backed-dlt-agribusiness-firm-covantis-prepares-to-launch-ebl/
- **[S94]** Komgo, *Komgo 2025: what's new* (2025). https://komgo.io/newsroom/komgo-2025-whats-new-and-what-you-need-to-know ; GTR, *Komgo buys GTC* (2022). https://www.gtreview.com/news/fintech/exclusive-komgo-buys-gtc/ ; GTR, *Komgo launches Global Trade Konnect*. https://www.gtreview.com/news/fintech/komgo-launches-global-trade-konnect-in-major-system-upgrade/
- **[S95]** SiliconANGLE, *IBM and Maersk pull plug on TradeLens* (30 Nov 2022). https://siliconangle.com/2022/11/30/ibm-maersk-pull-plug-blockchain-based-tradelens-shipping-platform/ ; ABI Research https://www.abiresearch.com/market-research/insight/7781608-ibm-and-maersks-tradelens-platform-discont
- **[S96]** GTR, *Exclusive: Contour to shut down as bank shareholders pull funding* (27 Oct 2023). https://www.gtreview.com/news/fintech/exclusive-contour-to-shut-down-as-bank-shareholders-pull-funding/ ; Ledger Insights (1 Nov 2023). https://www.ledgerinsights.com/contour-blockchain-trade-finance-network-shutter/
- **[S97]** TFG, *Marco Polo Network runs insolvent* (Feb 2023). https://www.tradefinanceglobal.com/posts/marco-polo-network-runs-insolvent/ ; GTR, *Marco Polo brings in liquidators*. https://www.gtreview.com/news/fintech/marco-polo-brings-in-liquidators-as-funds-run-dry/
- **[S98]** CargoX Help Center, *Security and tracking of eBL on the CargoX Platform* (13 Jul 2026; "FREE issuance and transfer of eBLs until the end of 2026"). https://cargox.help/en/articles/398362-security-and-tracking-of-ebl-on-the-cargox-platform (corpus copy: `corpus/help/cargox.help__en__articles__398362-…md`)
- **[S99]** CargoX, *CargoX, Abu Dhabi Customs and Shanghai E&P International sign MoU…* (3 Dec 2025). https://cargox.io/content-hub/cargox-abu-dhabi-customs-and-shanghai-ep-digital-trade-corridor
- **[S100]** CargoX, *HMM and CargoX partner to introduce electronic BL* (25 Jun 2024). https://cargox.io/content-hub/hmm-and-cargox-partner-to-introduce-electronic-bl
- **[S101]** Abu Dhabi Media Office, *New economic collaboration between UAE and Kuwait establishes virtual trade corridor* (4 Apr 2022). https://www.mediaoffice.abudhabi/en/economy/new-economic-collaboration-between-uae-and-kuwait-establishes-virtual-trade-corridor-to-enable-smoother-procedures-and-accelerate-trade/
- **[S102]** LexisNexis ME, *KWT: Government launches GCC customs-link system* (8 Jan 2026). https://www.lexis.ae/2026/01/08/kwt-government-launches-gcc-customs-link-system/
- **[S103]** Food Business MEA, *Saudi Arabia, Kuwait modernize cross-border logistics…* (3 Aug 2026). https://www.foodbusinessmea.com/?p=2162015
- **[S104]** Dubai Customs, *Dubai–Kuwait customs electronic integration* (2016/17; STALE). https://www.dubaicustoms.gov.ae/en/mobile/Pages/newsdetails.aspx?itemid=914
- **[S105]** Atlantic Council, *IMEC must be more than a trade route…* (2025). https://www.atlanticcouncil.org/blogs/new-atlanticist/imec-must-be-more-than-a-trade-route-digital-integration-should-be-a-priority/ ; IndBiz, *India-UAE deepen ties…* https://indbiz.gov.in/india-uae-deepen-ties-focus-on-energy-trade-connectivity/
- **[S106]** GTR, *UAE Trade Connect rebrands as Haifin* (2023/24). https://www.gtreview.com/news/mena/uae-trade-connect-rebrands-as-haifin-eyes-international-expansion/ ; Gulf News (Apr 2021). https://gulfnews.com/business/markets/uae-goes-live-with-trade-connect-a-blockchain-based-trade-finance-platform-to-counter-fraud-risks-1.1618817132293
- **[S107]** (reserved; Maqta ATLP metrics were not verified and are excluded)
- **[S108]** Hapag-Lloyd, *Important Update – Manual Print Release Fee for North American Exports* (Oct 2025). https://www.hapag-lloyd.com/en/services-information/offices-localinfo/local-news/2025/10/important-update---manual-print-release-fee-for-north-american-e.html
- **[S109]** AJOT, *MSC electronic bill of lading fee from US* (date unverified). https://ajot.com/news/msc-electronic-bill-of-lading-fee-from-us
- **[S110]** Maersk, *Transport Document Issuance Service (BLI/BLE)* (21 Mar 2025). https://www.maersk.com/news/articles/2025/03/21/transport-document-issuance-service-bli-ble
- **[S111]** TradeGo, *Company overview / timeline* (IG approval Jan 2023). https://tradego.com/aboutus/company-overview
- **[S112]** AJOT, *Secro wins approval from the International Group of P&I Clubs* (2022/23). https://www.ajot.com/news/secro-wins-approval-from-the-international-group-of-pi-clubs
- **[S113]** edoxOnline, *IG approves edoxOnline eBL system* (2019). https://web.edoxonline.com/?p=1879 ; *IG-approved eBL / interoperability addendum* (3 Apr 2025). https://web.edoxonline.com/index.php/2025/04/03/edoxonline-igpi-approved-ebl/
- **[S114]** IQAX, *IQAX launches IGP&I approved eBL; COSCO SHIPPING Lines and OOCL onboard* (2022). https://www.iqax.com/en/newsroom/iqax-launches-igpi-approved-ebl-cosco-shipping-lines-and-oocl-already-onboard-en/
- **[S115]** World Ports (IAPH), *IG approves trace:original as 12th eBL provider* (Apr 2024). https://www.worldports.org/?p=451204
- **[S116]** Qatar University QSpace record (Qatar e-commerce law does not apply to negotiable instruments). https://qspace.qu.edu.qa/handle/10576/24816?show=full
- **[S117]** UNCITRAL News, *Bahrain enacts the UNCITRAL Model Law on Electronic Transferable Records* (2018/19). https://uncitral.un.org/zh/news/bahrain-enacts-uncitral-model-law-electronic-transferable-records
- **[S118]** MEA Tech Watch, *Kuwait issues Decree Law No. 10/2026 to regulate digital commerce sector* (25 Feb 2026; page returned 403, title only). https://meatechwatch.com/2026/02/25/kuwait-issues-decree-law-no-10-2026-to-regulate-digital-commerce-sector/
- **[S119]** UNCITRAL webinar, A. von Ziegler, *Rotterdam Rules and electronic transport records* (presentation). https://uncitral.un.org/sites/uncitral.un.org/files/media-documents/uncitral/en/Webinardematerializationnegotiabletransportdocuments/presentations/alexander_von_ziegler.pdf
