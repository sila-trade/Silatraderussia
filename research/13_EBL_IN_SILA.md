# 13 — Issuing bills of lading in Sila

Written 2026-10-02. Decision: Sila issues electronic bills of lading itself, the way CargoX does, instead of tracking eBLs that live on other platforms. This note says how CargoX does it, how Sila does it in the MVP, and what production needs on top.

---

## 1. How CargoX does it (research/01 §7, §13, §15)

- **The issuer is always the carrier side.** A shipping line, its agent, or a forwarder for a house bill has a verified CargoX company account and issues on CargoX. CargoX never writes a bill on its own.
- **Three ways in.**
  1. The line's own system sends the bill's data through the industry issuance standard (DCSA). HMM and Yang Ming work this way.
  2. **Document Creator**, a step-by-step form: general → parties → transport → containers → goods → charges. It offers templates (DCSA 2.1 and 3.0, BIMCO, house bill, PDF-eBL), a live PDF preview with the carrier's logo, autosave, and "send the draft to the shipper for review".
  3. **PDF eBL**: the issuer uploads its own PDF and CargoX wraps it as the electronic original.
- **After issue.**
  - One holder at a time. The holder endorses and transfers it to the next holder.
  - The holder surrenders it for delivery. Alternatively it can surrender it for telex release, ask for an amendment (the old one is voided and a new version issued), or switch to paper.
  - Title and possession are tracked separately.
- **What makes it accepted.**
  - A rulebook every user signs (English law).
  - P&I club approval.
  - ISO 27001 certification and penetration tests.
  - An MLETR verification statement.
  - The blockchain is their technical choice, not a requirement: Bolero and ICE CargoDocs run registers.

## 2. How Sila does it (the MVP blueprint)

**Who issues.** The party that owes the bill of lading on the file:
- the **forwarder** for a house bill, when one is booked;
- otherwise the **shipping line**: the supplier names the line, and Sila sends the line's documentation desk its own link.

Issuers work from their link, like every other outside party.

**Two ways in, both on the issuer's link.**
1. **Fill in Sila's bill of lading form.** It comes pre-filled from the file:
   - shipper and consignee;
   - ports and the on-board date;
   - goods, packages and weights from the invoice and packing list;
   - freight prepaid or collect, from the Incoterm.

   The issuer adds the vessel, voyage, containers and seals, then checks a live preview.
2. **Upload its own PDF.** Sila reads it into the same form; the issuer confirms it.

A system-to-system connection (the DCSA issuance standard) comes later, for lines and large forwarders.

**The shipper checks the draft.** The draft goes to the supplier's link. The supplier approves it or asks for a change with a note, and the issuer edits and sends it back. This replaces the e-mail back-and-forth over draft bills.

**Three ways to issue**, suggested from how the goods are paid:

| Payment | Suggested | Why |
|---|---|---|
| Paid in advance | **Sea waybill** | Nobody needs to hold title; the agent releases to the named consignee with no originals |
| Open account | **eBL to order** | The supplier holds title until paid, then transfers it in seconds |
| Cash against documents, letter of credit | **Paper through the banks** | Banks must hold title until payment; electronic presentation comes when banks join (stage 3) |

The issuer can always choose otherwise. Paper means Sila prints the bill for the issuer to sign and courier, and the file tracks the originals as today.

**Hand-overs** (eBL to order):
1. The issuer signs and the eBL is issued to the shipper.
2. The shipper transfers it to the buyer once paid, with an endorsement.
3. The buyer surrenders it to the line's agent in Russia once the agent's charges are paid.
4. The agent issues the delivery order into the file.

At any point, the holder can ask for an amendment (the issuer amends and reissues as a new version, and the old one is void) or switch it to paper (the line prints the originals).

**Who must be verified.** The issuer and every holder must be a verified company and must accept Sila's eBL terms once, because the law has to know exactly who holds title. Outside parties stay on their links; they verify once, at no charge. Until a company is verified, it can still issue or receive a sea waybill or a paper bill.

## 3. What production needs on top

- **Legal.**
  - Sila's eBL terms (a rulebook every user accepts). Title-carrying eBLs are governed by English law (Electronic Trade Documents Act 2023), because the Merchant Shipping Code (КТМ РФ ст. 142–148) still assumes paper for the bill and its endorsement.
  - Sea waybills and delivery orders under Russian law: electronic documents with legal effect under 63-ФЗ.
  - A switch-to-paper fallback.
  - Push for an MLETR-type decree-law, with Sila as the designated register.
- **Signatures.** A qualified electronic signature (63-ФЗ) for Russian signatories; for foreign parties, the platform's signature tied to the verified company. Sila must not issue qualified certificates without accreditation as a certification centre (63-ФЗ ст. 16).
- **Approval.** An independent audit, then P&I "deemed approval": since February 2025 that is available for eBLs governed by an MLETR-type law such as English law. Then ISO 27001.
- **Interoperability (stage 2).** DCSA PINT 3.0 with the Control Tracking Registry and the DCSA Standard Annex v2, so an eBL issued on CargoX, WaveBL, edoxOnline and the like can move into Sila and back.
- **Banks (stage 3).** Electronic presentation under letters of credit and cash against documents.

## 4. What the demo shows

- On the issuer's link: the form or an upload, the draft check, and issue as an eBL, a sea waybill or paper, with a signature.
- On the supplier's link: checking the draft, then transferring the eBL to the buyer.
- On the importer's file: who holds the bill at each moment, surrender to the agent, an amendment request, switch to paper.
- The public eBL page explains the same flow in plain steps.
