# Import into Russia in practice: the ground truth the A–Z audit judges against

Dated **2 January 2027**. `TRADE-FLOWS.md` gives the order of an import under the law (S1–S21, the payment terms, the
routing of each document). This document adds how the trade actually works today: who does each step, which
documents change hands, what the banks, lines, terminals and customs ask for, and the cases that happen often. It ends
with the expected walk for each set-up row of the audit (`audit/AUDIT-PROMPT-A-Z.md`, rows 1 to 24).

How to read it:
- **Law** means an act in force (named, with its article); **practice** means what terminals, lines, banks and
  brokers publish about their own work (named, with its date). Practice is never the law. A card that rests on a
  practice line says so.
- A fact marked **(Sila ✓)** was checked in the rules core on 2 January 2027 and Sila has it. One marked **(Sila ?)**
  is for the audit to check. One marked **(gap)** is something practice needs that Sila doesn't have, found before the
  audit.
- The sources are at the end (§11), each with its date. A source older than 2024 was checked against a newer one.

What this document cannot give: filed ДТ from real shipments and a customs representative's review of the walks in §9.
Both would make it stronger (§12).

## 1. Who does what

| Party | What it does in an import | Basis |
|---|---|---|
| Importer (the declarant) | The contract, the currency-control record (УНК) and payment; the declarant's documents; signs through its head or an employee's МЧД | ТК ЕАЭС ст. 83; 173-ФЗ; 63-ФЗ |
| Customs representative (the broker) | Files the ДТ in its own software in its own name under its contract with the declarant, and pays the duties if agreed; is jointly liable with the declarant | ТК ЕАЭС ст. 405; 289-ФЗ ст. 60–64 |
| Forwarder, consolidator | Books the carriage, builds a groupage load, issues house documents; files the declaration only where it is also the customs representative | Practice (redico 2026; ATF 2026) |
| Carrier | Notifies arrival, gives the ДО-1's data, delivers under seal; for road, files the preliminary information | ТК ЕАЭС ст. 87–89 |
| СВХ (temporary storage) owner | Holds the goods up to 4 months; issues the ДО-1 report; releases on customs' electronic notice | ТК ЕАЭС ст. 98–102; Приказ ФТС № 444 |
| Line or its agent (sea) | Arrival notice, the local charges, the release order (релиз-ордер) to the terminal | Practice (terminals, 2026) |
| Terminal or airport cargo operator | Releases the container or cargo once customs and the line have released it | Practice (Москва Карго, ПКТ) |
| Customs | Registers, checks, releases; the declaration centre (ЦЭД) takes the ДТ, the post of actual control (ТПФК) has the goods | ТК ЕАЭС ст. 111, 119; Приказ Минфина № 45н (ред. 19н) |
| The bodies (Россельхознадзор, Роспотребнадзор, Росаккредитация and the rest) | Their own documents and checks, in their own systems (ФГИС «Меркурий», «Аргус», the register of conformity documents) | Решение Коллегии ЕЭК № 30; ТР ТС |
| Importer's bank | Keeps the УНК and the ведомость банковского контроля, accepts the СПД, pays or issues the credit | 181-И |
| Payment agent | Pays the supplier for the importer under an agency contract, where a direct transfer doesn't go through | ГК РФ гл. 52; 181-И п. 2.1.7 |

## 2. Before the first shipment

- **The contract and the УНК.** An import contract of **3 million roubles or more** (at the Bank of Russia's rate on
  the contract's day) is put on record at the importer's bank, which gives it a unique number (УНК). It is done by the
  first payment, or, for a contract with no amount, by the ДТ that takes it to 3 million (181-И пп. 5.7.1, 5.7.4). The
  bank registers it by the next working day. (Sila ✓: `check.unk.running`.)
- **The payer named before payment.** Since **4 July 2026** (Указание Банка России № 7333-У) the ведомость банковского
  контроля has a section I(1) for third parties: whoever pays the supplier in the importer's place (a payment agent, a
  company of the group, a bank in a third country) is reported to the bank **before the payment**, with the documents
  on which it acts (the agency contract, the instruction). A payment whose payer isn't disclosed the bank may refuse.
  (gap: Sila records the agent's payment as not fraud and asks no MT103 (TF-01); it doesn't say that the agent is
  reported to the bank before paying. A said step, never a held one.)
- **The signatures.** An employee signing with a personal КЭП signs under a machine-readable power of attorney (МЧД):
  FTS_10001 for declaring, FTS_10002 for other documents, issued by the company's head. The customs representative
  signs its own ДТ under its own signature and contract. (Sila ✓: the guide's power-of-attorney row, the register
  check.)
- **Registration with customs' personal account** and the electronic archive (ЭАДД): the declarant, or the broker for
  it, places each document once; customs gives it an identifying number that the ДТ then cites; the same document
  serves again at any post (Приказ Минфина № 150н п. 2; FTS memo). In general the ДТ is filed **without** the
  documents; customs asks for them when it checks (ТК ЕАЭС ст. 109 п. 7, ст. 325).

## 3. The spine, as practice runs it

1. **Order and proforma or specification; payment or security** (§5). An advance must be followed by the goods or the
   money returned (173-ФЗ ст. 19).
2. **Shipping.** The supplier ships under its export declaration. The transport document by mode (§4).
3. **Preliminary information (ПИ)** to the Union's customs by the carrier, or another party for it: road under
   Решение Коллегии ЕЭК № 56 of 17.04.2018; rail under **№ 57 of 17.04.2018** (at least **2 hours** before the arrival
   notice); sea under **№ 51 of 10.04.2018** (at least **6 hours** before the arrival notice at the first Union port, and
   the main data **24 hours** before the call); air under № 62 of 24.04.2018. Sila carries none of it (the carrier's
   filing). (gap, library only: Sila's library holds 56 and 62 but not 51 and 57; TRADE-FLOWS §9 cites only road and
   air.)
4. **Arrival.** The carrier notifies customs (road: within 1 hour of arriving), gives the ДО-1's data (the consignor,
   consignee, packages, marks, six-digit codes, containers), and places the goods in temporary storage within 3 hours
   of customs' working time, or takes them under customs transit to a post inland (ТК ЕАЭС ст. 88, 89). The СВХ's
   report ДО-1 is what the ДТ's boxes 29 and 30 come from (Sila ✓: `declaration.fixStorageReport`).
5. **The ДТ.** Filed electronically. Since **7 May 2026** (Приказ Минфина № 19н, amending 45н) declarations are
   dispatched among the declaration centres by their load; the broker doesn't choose the ЦЭД, and the goods stay at
   the post of actual control and its СВХ. FTS 2025: 3.88 million electronic ДТ, 98.9 % registered at a ЦЭД;
   registration automatic for 86 % of imports, release automatic for 22 %; an import of goods without risk averages
   51 minutes; 92 % released within 4 hours. (Sila ✓: `catalog.ts` POSTS, "which centre registers a declaration
   customs' system decides at registration".) The customs value is taken at the Bank of Russia's rate **on the day the
   ДТ is registered** (ТК ЕАЭС ст. 38 п. 8; 289-ФЗ); what was already paid in roubles before registration goes in at
   the amount paid (Минфин, письмо от 12.02.2025 № 27-01-21/12637). (Sila ✓: the rate is an estimate until the
   registration day, `filing.rateEstimate`; Sila ? for the rouble amount paid before registration.)
6. **The ДТС.** Filled only in the cases of Решение Коллегии ЕЭК № 160 (ред. № 37 от 08.04.2025) п. 1: duties paid and
   the parties related with the value by method 1; licence payments; additions put on the highest-rate item; deferred
   value; a change to the value after release (other than a technical error); customs' request under ст. 325 п. 4; the
   declarant's own choice. An ordinary purchase between unrelated parties is declared **without** a ДТС. (Sila ?: the
   broker's sheet shows the ДТС-1's boxes on every file valued by method 1; the audit checks that no screen says it
   must be filed.)
7. **Registration (1 hour), release (within 4 hours of registration)**, longer if customs asks for documents or
   inspects (ТК ЕАЭС ст. 119).
8. **Release from the warehouse.** The СВХ gives the goods out on customs' electronic notice of release (Приказ ФТС
   № 444 пп. 12, 13). At sea, also on the line's release order (§4).
9. **After release.** The СПД to the bank within 15 working days after the month of the ДТ (181-И); marked goods put
   into circulation in «Честный знак» («Импорт с ФТС»); a veterinary document closed in «Меркурий» within 24 hours of
   delivery (Sila ✓: `vet-mercury`).

## 4. By mode

### Road
- **Türkiye to Russia** goes under a **TIR carnet** (Türkiye, Georgia and Russia are parties to the TIR Convention;
  Russia isn't a party to the common transit convention, so a T1 stops at Georgia). The guarantee associations are
  TOBB in Türkiye and АСМАП in Russia. The routes: **Верхний Ларс** through Georgia (cheapest, closed in bad weather;
  in practice Georgia lets through only goods of **Turkish origin**, so a good Turkish certificate of origin matters);
  through Georgia and Azerbaijan to **Яраг-Казмаляр**; Iran and Azerbaijan; Ro-Ro Samsun to Кавказ (practice, trans.ru
  2025; Волтим 2026). The Russia–Türkiye road agreement in force since **19 December 2025**: permits exchanged every year,
  issued in Russia by АСМАП.
- **A TIR carnet enters Russia only at the crossings the Ministry of Finance lists** (Приказ Минфина № 73н of
  11.06.2025, in force 27.09.2025; Кани-Курган and Краскино added). (Sila ?: whether a road file under a TIR carnet
  can name a crossing off that list.)
- **Groupage.** One CMR for each consignor–consignee pair (one carriage contract each), even when they share a trailer;
  several invoices of one sender to one buyer go on one CMR (box 5). The truck travels under one TIR carnet or one
  transit to the inland post; **each consignee files its own ДТ** with its own contract, invoice, code, value and
  conformity documents, and a missing document of one consignee holds the whole truck (redico 2026; logilinkup 2026;
  Волтим 2026). (Sila ✓: one truck for several buyers, QA7.)
- **The CMR is on paper.** Russia joined the e-CMR protocol in 2018, but e-CMR runs only as an EAEU pilot (first
  Russia–Kazakhstan run 15 October 2026; ГИС ЭПД to take it in 2028). Since **1 September 2026** the domestic
  transport documents (ЭТрН) are electronic; a CMR isn't sent to ГИС ЭПД; a truck that goes on to the buyer's
  warehouse under the same CMR stays one international carriage, and one reloaded onto another carrier in Russia goes
  on under an ЭТрН (Минтранс, 2026).
- **China by road**: Пограничный, Краскино, Полтавка, Забайкальск, Кяхта, Кани-Курган; a TIR carnet, a T1 or a
  Russian transit (ATF 2026).

### Rail
- **China through Забайкальск** (gauge change 1435 to 1520 mm, customs transit to an inland terminal) and
  **Пограничный/Гродеково**; Mongolia at **Наушки**. Containers from China through the rail crossings to the Far East
  ports go under the technological scheme of Приказ Минтранса № 116 of 08.04.2024.
- **Through Kazakhstan** (Достык, Алтынколь): the goods enter the Union in Kazakhstan and go on under customs transit
  to clearance at the destination station in Russia. Goods released in Kazakhstan at its reduced WTO rate are released
  conditionally and may not go on to Russia. Since late September 2025 Kazakhstan inspects China cargo at Достык and
  Алтынколь; flows moved to Забайкальск and Наушки (practice, 2025–2026).
- The СМГС waybill; the wagon and container numbers; the ПИ under № 57/2018 (§3).

### Sea
- **The ports**: Saint Petersburg (Большой порт, the Baltic declaration centre), Новороссийск, Владивосток, Восточный,
  Находка. From the Far East a container is either **declared at the port** (longer at the port, inspection there) or
  taken **under customs transit by rail** to an inland post near the buyer (security for the duties, a carrier or
  forwarder with the status needed) (Avalog, VBGO 2026). (Sila ✓: the sea file declared at the port or inland, G1.)
- **The ДО-1** at the port's СВХ; without it customs doesn't take the declaration.
- **The line's release.** After the arrival notice the importer or its forwarder pays the line's local charges and
  gets the **release order (релиз-ордер)** from the line or its agent to the terminal, electronic and signed (the
  terminals' own services at ПКТ, УЛКТ, НУТЭП); a terminal may ask for the **nomination** of who collects, by ИНН. Then
  the holds (customs, the line's financial block) are removed and the terminal lets the container out. Free time and
  demurrage are the line's. A **telex release** is practice, not КТМ РФ: the bill surrendered at origin. This settles
  TRADE-FLOWS §10 point 3.
- **Bulk** on a chartered vessel: a charter party bill, the weight or draught survey.

### Air
- **Since 30 June 2026** the old Aviation declaration centre of Шереметьево customs (**10005030**) is annulled: it was
  transferred to the Central postal customs as the Postal customs post (ЦЭД), **10014140**, for postal items, express
  goods of individuals and e-commerce (Приказ ФТС № 251 of 25.03.2026). Commercial air cargo at Шереметьево,
  Домодедово and Внуково is declared through the ЦЭД dispatch; the posts of actual control are **10005020**
  (Шереметьево, cargo), **10002010** (Домодедово), **10001020** (Внуково). (Sila ✓: the airports' posts are these codes;
  10005030 stays only in the classifier's list of bodies, `customs-bodies.ts`; Sila ? that no screen names it as the
  air declaration centre.)
- **Consolidation**: one house air waybill (HAWB) for each consignee under the master (MAWB); the СВХ (Москва Карго,
  Шереметьево-Карго, Домодедово Карго, Внуково-Карго) deconsolidates on an application giving the house bills, before or
  after the flight by the terminal's rules; each consignee declares its own goods.
- **Release** on customs' electronic notice to the СВХ (Приказ ФТС № 444), then the original air waybill and the
  cargo at the terminal's window. No delivery order by air (Sila ✓: P1).

## 5. Money

- **Channels, 2026.** Most importers pay through several channels: a direct transfer where the supplier's bank takes
  it (yuan to China through the banks that can; lira, rouble or dollar to Türkiye, where Turkish banks often refuse or
  delay payments tied to Russia, with losses of 7 to 15 % reported on cross rates and fees), or a **payment agent**
  (about 72 % of importers use one). The agent's documents: the agency contract, the instruction, the agent's report
  and the confirmation of payment (Kommersant 2025; Leveranse, NoWall, Финикс 2026).
- **Currency control** (181-И as amended by 7333-У): the УНК (§2); the payer reported before payment (§2); the СПД
  within 15 working days after the month of the ДТ; an agency contract with a foreign agent is put on record only if
  the agent's fee reaches 3 million (Bank of Russia, October 2025); a Russian agent needs none.
- **Letters of credit.** Yuan credits go through the banks with correspondent reach in China (ВТБ Шанхай, Газпромбанк,
  Альфа, РСХБ, ПСБ, Банк Санкт-Петербург, ССВ Москва); some large banks can't open one to China. A common variant is a
  **rouble covered credit in favour of the Russian payment agent**, paid against the agent's confirmation of payment
  and its report: a domestic credit under ГК РФ ст. 867–873 (documents checked by their appearance, ст. 871), not a
  UCP 600 credit to the supplier. Document examination: up to 7 banking days at one bank (Альфа). (Sila ?: whether a
  credit file can name the agent as beneficiary; Sila treats the credit as a UCP 600 credit to the supplier.)
- **Collections** under URC 522 (Газпромбанк, among others): D/P, D/A; the banks only present the documents.
- **Chinese banks** ask the supplier for the contract, invoice, declaration, origin, transport proof and photos before
  crediting a payment from Russia.
- **Sanctions**: the EU's 21st package (23 July 2026) froze the assets of 94 banks; a match is a flag, the bank
  decides (the owner's rule).

## 6. Origin and preferences

- **Form A** (developing and least developed countries): still the certificate under Решение Совета ЕЭК № 60 (ред.
  № 49 of 14.05.2024); a copy is accepted at declaration, the original kept; a consignment up to 5,000 euros may go on
  a declaration of origin on the invoice; valid 12 months. China, India, Türkiye, Vietnam and the UAE aren't on the
  beneficiaries' lists, so a form A from them lowers nothing (importflow 2026; EEC).
- **Free trade agreements**: Vietnam (EAV), Serbia (СТ-2), the CIS (СТ-1), Iran (СТ-3, full agreement from 15.05.2025;
  a declaration of origin up to 5,000 euros, none up to 200 euros), the UAE (EAE), Mongolia (EAM, interim from
  22.07.2026). Copies of certificates accepted at declaration until 2030 (Решение Совета ЕЭК № 85 of 19.05.2022,
  extended November 2025). (Sila ✓: `regulation/fta.ts`, the Iran, Mongolia and UAE rules.)
- **Türkiye**: no preference (full ЕТТ rates); A.TR and EUR.1 are for the EU and give nothing in Russia; the
  non-preferential certificate of the Turkish chamber proves the origin where a measure needs it (Решение Совета ЕЭК
  № 49 of 13.07.2018, ред. № 11 of 13.02.2026).
- **Unfriendly states' goods**: the national rates of ПП № 2240 and its kin (Sila ✓: `national-rates.ts`).

## 7. Bans, permits and marking

- **Marking**: the codes go on the goods **before release for home use** (at the factory, a consolidation warehouse
  abroad, or a customs warehouse in Russia), are declared in box 31 item 13 of the ДТ where required, and without them
  there is no release; after release the goods are put into circulation («Импорт с ФТС»). T-shirts 6109 and household
  linen 6302 are on the list (ПП № 1956 p. 42 and its annex) (Sila ✓: `regulation/marking.ts` items 61 and 71). Dated
  transitions (toys, radio-electronics, the fourth wave of light industry: goods bought by 28.02.2026 and released from
  01.03.2026 to be marked by 30.06.2026) have passed.
- **Trademarks and parallel import**: goods bearing a trademark come in with the rightholder's consent, or, without it,
  only if they are of the groups on the Ministry of Industry and Trade's list (ПП № 506; Приказ № 2701, ed. in force
  27.05.2026: many computer and storage brands removed, phones kept). Customs suspends the release of goods whose mark
  is on its register of intellectual property for 10 working days, extendable by 10 (ТК ЕАЭС ст. 124). (Sila ✓: the
  rule `trademark`, a condition on a branded invoice, never a bar.)
- **Veterinary and phytosanitary** goods: the exporter on Россельхознадзор's register (ФГИС «Цербер»), the certificate,
  «Меркурий» after delivery (Sila ✓: the rules of `requirements.ts`).
- **Conformity**: the certificate or declaration in the register of Росаккредитация for the product's regulation and
  row (Sila ✓: P2).
- **Указ № 261 of 20.04.2026** (ред. № 362): a temporary way to declare goods arriving **from EAEU member states**
  without their Union status or marking, until 31 August 2026. It has lapsed and never covered goods from third
  countries, which is all Sila handles.

## 8. What changes often, and where to check

The rates (ЕТТ and national), the lists (marking, parallel import, sanctions), the credit's banks, the TIR crossings and
the routes through Georgia change within months. The audit checks each against the source in force on the step's day
and names it.

## 9. The expected walk for each audit row

Written from §1–§8 and `TRADE-FLOWS.md`, not from Sila. For each row: the steps in order, who acts, the documents, and
the points practice adds. The audit compares Sila's walk with this one.

| # | Expected walk (who acts: what) | Points practice adds |
|---|---|---|
| 1 | Importer: contract, УНК if ≥3 mn ₽; supplier: invoice, packing list; supplier's forwarder or the line: sea waybill (no original, release to the named consignee); line: arrival notice, local charges, release order; СВХ: ДО-1; broker: ДТ; terminal: out. Open account: payment after delivery, СПД. | The corrected invoice line replaces the first before the ДТ; FOB: the importer books the sea leg, the freight to Saint Petersburg goes into the value. |
| 2 | Importer: advance (УНК first if ≥3 mn ₽); supplier: invoice, packing list; forwarder: HAWB; broker: ДТ with the Роскомнадзор registration or the ФСБ notification and the conformity document under ТР ЕАЭС 037 / ТР ТС 020; СВХ: out on customs' notice. | Air ЦЭД dispatch; the airport post of actual control; an advance followed by import within the contract's term. |
| 3 | Importer: D/P through its bank (the remitting bank presents, the collecting bank releases the documents on payment); carrier: CMR, TIR carnet, ПИ; broker: ДТ at the inland post or the border post; marking codes on the towels before release. | CPT: the seller pays the carriage to the named place; a corrected CMR package count goes to the broker before the ДТ; Верхний Ларс takes Turkish-origin goods. |
| 4 | Supplier: EAV certificate; banks: D/A (acceptance, then payment at maturity); unpaid: the collecting bank tells the remitting bank, holds the documents, returns them, protests if instructed (URC 522 art. 24, 26); broker: ДТ with the EAV (a copy accepted). | Pepper under Россельхознадзор's phytosanitary control; the preference only with the EAV; the bank doesn't judge the goods. |
| 5 | Importer's bank: the credit (УНК first); supplier: documents to its bank, then the issuing bank examines (UCP 600 art. 14, five banking days), refuses, the corrected set presented again; carrier: СМГС, ПИ 2 h ahead; Забайкальск: gauge change; transit or border clearance. | A yuan credit only through a bank with reach in China; DAP: the seller delivers, the buyer clears. |
| 6 | Importer's forwarder books; exporter on Россельхознадзор's register; the veterinary certificate; ДТ at the port; «Меркурий» closed within 24 hours of delivery. | Frozen goods at a cold СВХ; the vet check at the border post. |
| 7 | Broker for its client; СТ-2 and the Serbian preference; phytosanitary certificate; D/P through the banks; CMR, TIR. | Serbian raspberries through Georgia: origin matters at Верхний Ларс. |
| 8 | Importer books the line (FOB); advance short of the proforma (the balance owed); ОТТС for the make, the recycling fee paid before release (the payer works it out, customs checks); telex release at origin, then the line's release order. | Cars from the Far East ports; the utilisation fee and the ОТТС checked at the ДТ. |
| 9 | Broker alone for a client off Sila; the medical devices' registration certificate (Росздравнадзор); EXW: the buyer arranges export and carriage; a six-digit code refused (the ДТ needs ten). | EXW from abroad: the buyer becomes the exporter's agent in practice; the value includes all carriage to the Union's border. |
| 10 | Credit financed by an import loan (trust receipt); shipped late, the discrepancy waived by the applicant; excise stamps and the federal marking; minimum duty per litre. | Alcohol: the licence and the excise stamps before import; EGAIS. |
| 11 | Credit amended (the beneficiary's acceptance needed, UCP 600 art. 10); eBL greyed, paper bill; CIF insurance at 110 %. | Hazelnuts under phytosanitary control; Новороссийск's ЦЭД. |
| 12 | Bulk opened by the importer; charter party bill; draught survey or weight certificate; CFR. | A charter party bill under a credit needs the credit to allow it (UCP 600 art. 22). |
| 13 | D/A; СМГС; customs transit to the Moscow stations; a reused invoice number flagged. | Transit's security; the destination post's ЦЭД. |
| 14 | Broker for its client; advance, insured (CIP, the insurance document); ТР ТС 018/2011 certificate expired: no release until a valid one. | Кани-Курган is on the TIR list (73н). |
| 15 | Form A from the developing country, a copy accepted; HAWB under the importer's forwarder; tea under ТР ТС 021/022. | Form A only from a listed beneficiary. |
| 16 | DDP: the seller clears and pays the duties, so the seller (or its Russian representative) is the declarant; an invoice stating DAP is a mismatch. | DDP into Russia needs the seller to act through a Russian declarant. |
| 17 | D/P; CMR and the transit declaration; at the inland post the vehicle's documents; a handover on the way (перецепка) recorded. | The transit ends at the inland post; a change of tractor unit keeps the seals. |
| 18 | Credit; a multimodal bill (opener's choice); a second drawing under the same credit. | Sea then rail transit to Moscow. |
| 20 | Products chosen: cosmetics (ТР ТС 009/2011 declaration) and rapid tests (a medical device: registration certificate); samples of no commercial value. | Samples still declared; the value is what such goods would cost. |
| 21 | Broker alone for a client off Sila on a credit; the anti-dumping duty and the origin certificate where the measure covers the line. | Jebel Ali: the UAE's EAE only for goods of UAE origin; polyethylene of another origin pays the measure. |
| 22 | Every change of §9 rows: the file opened after shipment or arrival, cancelled, deleted at opening, declined by the supplier, two suppliers, clearance left to another, parts, a duty basis, the broker late, changed or declining, sending by hand, sharing off, corrected mode, origin, terms or codes. | Each is judged by what the law and practice above say of that case. |
| 23 | Groupage truck: one CMR per consignee, one TIR carnet, ПИ by the carrier, transit to the inland post; the broker opens one file per consignee and uploads every document marked as received outside Sila; each consignee's own ДТ; a missing document holds the truck. | The CMR's post corrected (box 13); the household and railway questions on the controller and the pump; Верхний Ларс and Turkish origin. |
| 24 | One truck, FCA; the file opened after the goods left; the broker uploads the set and goes to the declaration sheet. | Timed: the practice target is what a broker spends checking a set by hand (the audit records minutes and clicks). |

## 10. Go or no-go for industrial shipments

The audit's verdict is **ready** when every one of these holds on the hosted sandbox:
1. **Every row of §9 walks to the end** («Выпущено» and the file closed) with the parties §9 names acting, and none
   acting in another body's place (the owner's rule).
2. **No wrong sum**: the customs value, the duties (ЕТТ, national, anti-dumping, excise, VAT 22 % or 10 %), the fees and
   the recycling fee are right to the kopeck against the act in force on the registration day, or said to be an
   estimate until that day.
3. **No wrong requirement**: each document asked is asked by a rule in force for that good, route and party, and none
   that practice needs (§2–§7) is missing, or it is a named gap.
4. **No wrong name**: every act, body, post and document carries its name in force (the 30 June 2026 air ЦЭД, the 19н
   dispatch, the 73н crossings).
5. **The declaration sheet is complete**: every box the broker needs is filled from confirmed fields or named as the
   broker's.
6. **The broker's time**: row 24 from opening to the sheet in minutes, with every wait named.
7. **Security and personal data**: no party sees another's file, no e-mail to the wrong party, 152-ФЗ consent in place.

A finding of the first two kinds is a **no-go** until fixed. A gap is a no-go only where practice can't work around it
(no practice step is held in Sila by design).

## 11. Sources (checked 2 January 2027)

Law: ТК ЕАЭС ст. 38, 83, 87–89, 98–102, 105, 108, 109, 111, 119, 124, 142, 325, 405; 289-ФЗ; 173-ФЗ ст. 19; Инструкция
Банка России 181-И (ред. 31.03.2026) and Указание № 7333-У (in force 04.07.2026); Решения Коллегии ЕЭК № 51 (10.04.2018),
56, 57 (17.04.2018), 62 (24.04.2018), 160 (16.10.2018, ред. 08.04.2025 № 37), 257 КТС; Решения Совета ЕЭК № 49
(13.07.2018, ред. 13.02.2026 № 11), № 60 (14.06.2018, ред. 14.05.2024 № 49), № 85 (19.05.2022, extended 2025); Приказы
Минфина № 45н (ред. 19н, 07.05.2026), № 73н (11.06.2025), № 150н (20.09.2019); Приказ ФТС № 444 (14.03.2019), № 251
(25.03.2026); Приказ Минтранса № 116 (08.04.2024); 140-ФЗ (07.06.2025) and ПП № 469 (27.04.2026) on ЭПД; ПП № 506,
Приказ Минпромторга № 2701; ПП № 1956; Указ № 261 (20.04.2026, ред. 30.05.2026 № 362), kremlin.ru; Минфин letter
12.02.2025 № 27-01-21/12637.

Practice (dated): FTS 2025 annual report; Москва Карго «Получить груз»; Домодедово Карго (СБ Карго, 24.12.2026);
antexved.ru on the air ЦЭД (08.12.2026); Смарт-Экспресс on deconsolidation (28.07.2026); Avalog (19.12.2026) and VBGO
(20.10.2026) on Vladivostok; ATF Vladivostok (road LTL, sea FCL); redico.ru on groupage; Logi Link Up on CMR for
groupage (20.07.2026); Волтим Global on Türkiye road (2026); trans.ru on the Türkiye routes (10.09.2025); Минтранс on
ЭПД and CMR (2026); Контур on ЭТрН and e-CMR (14.11.2026, 28.12.2026); Совет Федерации round table (24.12.2026); Garant,
1C ИТС, UniCredit (30.06.2026) and Банк «Левобережный» (10.07.2026) on 7333-У; Kommersant (28.01.2025) and Леверанс,
NoWall, Финикс, FlowPay, tnved-spravochnik (2026) on paying Türkiye; importflow.ru on documents, the ДТС and
certificates of origin (October 2026); kugno.ru on form A (07.03.2026).

## 12. What would make it stronger

- **Filed ДТ from real shipments** (with their ДО-1, ДТС where filed, the bank's ведомость and the line's release order)
  for each mode: the walks in §9 checked against what was actually filed.
- **A customs representative's review** of §9: one working broker reads each walk and marks what is wrong or missing.
- **A bank's currency-control officer** on §5: the agent, the credit to the agent, section I(1).
