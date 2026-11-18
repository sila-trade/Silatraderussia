# The Kuwaiti import declaration and MicroClear

What a declaration is in Kuwait, who makes it, what MicroClear gives back at each stage, and what that means for Sila's declaration sheet, its filing step and the agencies. Builds on note 14 (integration landscape) with KGAC's own guides read again on 11 Oct 2026.

## 1. The system

- **MicroClear** (ICS, Agility) is KGAC's customs system, run by GCS (Makhazen) under the 2005 build-operate-transfer contract to about Feb 2030 (note 14 [I1–I3]). Brokers work in it through the web portal `cs.kgac.gov.kw`; importers and organisations use **Kuwait Customs eServices** (`eservices.kgac.gov.kw`) for company registration and duty payment [I4].
- **No published API or field specification.** The declaration's screens are not public; machine channels exist only for shipping agents, ports, couriers and the GCC link (note 14 §1).
- **Law behind it.** GCC Common Customs Law Art. 47: every clearance needs "a detailed customs declaration, conforming to the forms approved within the framework of the GCC states", with everything needed to apply the law, levy duty and keep statistics. Art. 48: KGAC's director general sets the documents and the information it must carry. Art. 49: once registered it can't be changed, only corrected on written request before inspection. Art. 51: only the owner, its representative and competent authorities may see it.
- **Codes.** Kuwait moved from 8- to **12-digit tariff codes on 1 Jan 2025**; shipments with invalid codes are delayed (DHL regulatory update).

## 2. The lifecycle (KGAC "High level workflow for IMPORT", note 14 [I5]; eServices guide v2, 24 Apr 2018 [I4])

| Stage | Who | What happens | What MicroClear gives |
|---|---|---|---|
| Manifest, B/L, delivery order | Carrier's shipping agent (CSA lane) | Files the manifest (MRN), the bills of lading and the delivery order | MRN, B/L and DO in the system |
| Declaration | Licensed broker | Creates the import declaration against the B/L and DO → **attaches the documents** → **adds the invoice and its items** → **calculates duty** → **adds payment details** → submits | **Temporary declaration number** (رقم البيان الجمركي المؤقت) |
| Duty | Broker, then importer | Broker raises an e-payment request against the **temporary declaration number and the DO** (duty, unloading, storage, fines, deposits, certificates, forms). The importer approves or rejects it on eServices and pays the full amount by KNET; the broker's MicroClear inbox is told | Payment request number, receipt number, payment reference |
| Audit | Customs auditor | Reviews the declaration in its inbox, approves or rejects; status such as "Audited and in Red" | **Declaration number** (the final one) |
| Inspection and exit | Inspection | Inspects (by risk), approves | **Exit gate pass**, one per vehicle |
| Agency release | PAI, PAFN and the others | Releases in their own systems, keyed on the declaration: PAI's Tabeq platform asks for the **customs declaration number**, then pulls the exporter and every attachment from customs | The agency's release (Tabeq: temporary release after fees) |

**Land pre-clearance** (Customs Instruction 24/2026, 13 May 2026): importers or their representatives file the declaration in the automated system before the truck arrives; it is cancelled automatically if the goods don't arrive within 30 days (Kuwait Times/KUNA). Sea and air have no pre-arrival filing.

## 3. What the declaration carries

KGAC publishes no field list. Three sources agree on the content:

1. **KGAC's own workflow** gives the order the broker works in: header (procedure, post, importer, B/L and DO) → documents → invoice → invoice items → duty → payment.
2. **The GCC unified guide** (first points of entry) lists what goes with a commercial import's unified declaration: the detailed original invoice, the original certificate of origin, the DO and B/L for sea and air, the manifest for land, a packing list with HS codes for mixed goods, and the agencies' permits for restricted goods.
3. **A GCC declaration as filled in** (Bahrain's OFOQ guide, the international SAD layout most GCC systems follow):
   - **Header:** procedure (e.g. direct import), consignor/exporter, number of items and packages, declarant's reference, consignee (by its customs or tax code), the manifest reference, the person paying the duty, country of last dispatch, trading country, certificate of origin (yes/no), declarant, country of export, country of origin, means of transport (identity and nationality), containers, delivery terms and named place, invoice currency and total, exchange rate, transport mode at the border and inland, bank and payment terms, where the goods are held.
   - **Per item:** marks, number and kind of packages, container numbers, HS code, origin, procedure code, gross and net weight, supplementary quantity in the tariff's unit, the previous document (B/L from the manifest), value, valuation method, documents and licences, statistical value, duties calculated.
   - **Valuation:** invoice value, freight and insurance to the border, deductions, CIF.
   - **Attached documents:** code, name, reference, date, scanned copy.

Saudi FASAH's import declaration adds the parties' licence fields: broker licence type and number, the broker's representative, the importer's number and the broker–importer authorisation code.

## 4. What this means for Sila

| Finding | Sila now | Change |
|---|---|---|
| Submitting gives a **temporary** declaration number; the auditor's approval gives the declaration number | The filing step asks for "the declaration number in MicroClear" | Ask for the **temporary declaration number**, the one MicroClear shows on submission; the final number comes with customs' audit, in MicroClear |
| The broker works header → documents → invoice → items → duty → payment | Sheet grouped Declaration · Parties · Transport · Goods · Value · Certificates | Order the sheet the way the broker keys it: header (type, post, importer, B/L, DO or manifest), documents to attach, invoice, items, duty |
| Items carry packages and kind, marks, gross and net weight, supplementary quantity, valuation method | Items: description, HS, origin, packages, quantity, quantity in the tariff's unit (net weight for kg codes, packages for package codes, the invoiced count when the invoice counts in the tariff's unit), net, gross, value, rate, duty | Done: the packing list form takes each line's kind of packages (UN/ECE Rec 21 codes) and the shipping marks; Autofill reads both where the document prints them; the sheet, filing package and WCO dataset carry them |
| Duty is paid against the temporary number and the DO, approved by the importer on eServices | Not shown | After filing, tell the importer a payment request comes on Customs eServices (not on Sila) |
| Agencies release keyed on the declaration number (PAI Tabeq pulls the attachments from customs) | Agency desks see files before arrival | Once the broker records the number, show it to the agencies on the file, so their release can be looked up by it |
| 12-digit codes mandatory since 1 Jan 2025 | Sheet marks a code that isn't 12 digits | Stays; refuse to prepare a declaration with a short code |
| The consignee is named by its code in MicroClear, given when the importer registers with customs (eServices, then KGAC) | Importer's commercial registration and import licence | Done: a trading company gives its customs code when it registers on Sila (or later in its settings); the sheet shows it |
| Attached documents carry code, name, reference and date | Certificates and permits listed with number and date | Stays |
| Fields are KGAC's own and unpublished | The sheet is grouped as the GCC declaration | Confirm against one real MicroClear declaration (a broker's screen or printout) before claiming its order |

## Sources

- KGAC, *بوابة الخدمات الإلكترونية للجمارك – الدليل الاسترشادي* (eServices quick reference v2, 24 Apr 2018), archived 2025-04-04: pages 21–28 (e-payment). https://web.archive.org/web/20250404234059/https://www.kgac.gov.kw/Content/Files/Kuwait%20Customs%20eServices%20-%20Quick%20Reference%20V2.1-Arabic%20(002).pdf
- KGAC, "High Level work flow for IMPORT process", archived 2022-06-03 (summarised in note 14 [I5]). https://web.archive.org/web/20220603064659/https://www.customs.gov.kw/Content/Files/HighLevelWorkFlow.pdf
- GCC Common Customs Law and its Rules of Implementation (Jan 2003), Arts. 47–51 (English reference text).
- GCC, الدليل الموحد للإجراءات الجمركية بالمنافذ الأولى (unified guide, Arabic). https://www.adcustoms.gov.ae/-/media/Project/ADCustom/ADCustom/UnifiedGuide/GCC-Unifed-Guide-Ar.pdf
- Bahrain Customs, OFOQ help: البيان الجمركي (SAD fields). https://www.ofoq.gov.bh/help/AR/contents/sad.htm
- ZATCA FASAH help: إنشاء تفاصيل بيان جمركي استيراد. https://fasah.sa/help/dec/DEC_CB_WBIBGU_ar//Import_Declaration/Create_Declaration/Creating_Import_Declaration.htm
- PAI, Tabeq user guide: temporary release for imported goods. https://ksm.pai.gov.kw/Documents/Temporary_Release_NonVehicle.pdf
- Kuwait Times / KUNA, "Kuwait Customs launches pre-clearance system to speed up goods release" (13 May 2026). https://kuwaittimes.com/article/43588/kuwait/kuwait-customs-launches-pre-clearance-system-to-speed-up-goods-release/
- DHL Express, Customs regulatory updates, Middle East: "Kuwait – Imports: Change of Tariff Classification Structure" (effective 1 Jan 2025). https://mydhl.express.dhl/gl/en/help-and-support/customs-clearance-advice/customs-regulatory-updates/africa-middle-east.html
