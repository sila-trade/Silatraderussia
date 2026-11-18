import type { Doc, Org, Shipment, State } from "@core/types";
import { POSTS } from "@core/catalog";
import { check, type Problem } from "./schema";
import { HOME } from "@core/home";
import { draftBill, eblHolderOf, isSilaBill } from "@core/bills";

// A bill of lading issued in Sila as a DCSA 3.0 transport document. Only what the bill and the companies' records
// hold goes in; anything DCSA requires that isn't there comes back as a problem in plain words (a missing booking
// reference, an address), never filled with a guess. The result is checked against DCSA's own schema.

export type IdentifyingCode = { codeListProvider: string; partyCode: string; codeListName?: string };
export type TD = Record<string, unknown>;

/** How Sila names its own companies to other platforms: under its DCSA platform code once registered, mutually
 * defined (ZZZ) until then. */
export const silaCodes = (org: Org, platform?: string): IdentifyingCode[] =>
  [platform ? { codeListProvider: platform, partyCode: org.id } : { codeListProvider: "ZZZ", partyCode: org.id, codeListName: "SILA" }];

const day = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: HOME.timeZone });
const clip = (s: string, n: number) => s.trim().slice(0, n).trim();
/** DCSA carries a description and the marks as lines of at most 35 characters (150 at most): the text broken at
 * spaces, a word longer than a line cut into pieces. */
export function lines(text: string, width = 35, most = 150): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    let line = "";
    for (let word of para.trim().split(/\s+/).filter(Boolean)) {
      while (word.length > width) { if (line) { out.push(line); line = ""; } out.push(word.slice(0, width)); word = word.slice(width); }
      if (!word) continue;
      if (line && line.length + 1 + word.length > width) { out.push(line); line = ""; }
      line = line ? `${line} ${word}` : word;
    }
    if (line) out.push(line);
  }
  return out.slice(0, most);
}

export function transportDocument(st: State, s: Shipment, doc: Doc, platform?: string): { td: TD; problems: Problem[] } {
  const bl = draftBill(s);
  const missing: Problem[] = [];
  const need = (ok: unknown, what: string) => { if (!ok) missing.push({ path: "sila", message: what }); };
  if (!bl || !isSilaBill(s, doc.id)) return { td: {}, problems: [{ path: "sila", message: "this document isn't a bill of lading issued in Sila" }] };
  const issuer = st.orgs[bl.issuer], shipper = st.orgs[bl.shipper], consignee = st.orgs[bl.consignee], notify = st.orgs[bl.notify];
  const person = st.people[doc.person];
  need(issuer?.carrier?.code, "the issuer's carrier code");
  need(issuer?.address?.street, "the issuer's street address");
  need(bl.booking?.trim(), "the booking reference");
  need(bl.terms?.trim(), "the terms and conditions");
  need(bl.vessel.trim(), "the vessel");
  need(bl.voyage.trim(), "the voyage number");
  need(person?.email, "the issuing person's e-mail");
  const address = (o?: Org) => (o?.address?.street ? { street: clip(o.address.street, 70), city: clip(o.city.en || o.country, 35), countryCode: o.country, ...(o.address.postCode ? { postCode: clip(o.address.postCode, 10) } : {}) } : undefined);
  const party = (o: Org | undefined, codes: boolean) => o ? {
    partyName: clip(o.name.en, 70),
    ...(address(o) ? { address: address(o) } : {}),
    ...(codes ? { identifyingCodes: silaCodes(o, platform) } : {}),
  } : undefined;
  const one = bl.containers.length === 1 ? bl.containers[0].no : undefined;
  bl.goods.forEach((g, i) => need(g.container ?? one, `which container goods line ${i + 1} is in`));
  need(bl.containers.length, "the container numbers (cargo in a shared container needs the consolidator's container)");
  const post = POSTS[bl.pod];
  const kind = doc.type === "SWB" ? "SWB" : "BOL";
  const holder = eblHolderOf(doc), holderEndorsed = holder && bl.toOrder && holder !== bl.shipper ? st.orgs[holder] : undefined;

  const td: TD = {
    transportDocumentReference: clip(bl.number, 20),
    transportDocumentStatus: "ISSUED",
    transportDocumentTypeCode: kind,
    isShippedOnBoardType: !!bl.onBoard,
    ...(bl.onBoard ? { shippedOnBoardDate: day(bl.onBoard) } : {}),
    freightPaymentTermCode: bl.freight === "prepaid" ? "PRE" : "COL",
    isElectronic: doc.type === "EBL",
    isToOrder: bl.toOrder,
    issueDate: day(doc.at),
    placeOfIssue: { locationName: clip(issuer?.city.en.split(",")[0] || issuer?.country || "", 100), countryCode: issuer?.country ?? "" },
    invoicePayableAt: bl.freight === "collect" && post?.locode ? { UNLocationCode: post.locode } : { freeText: clip(bl.freight === "collect" ? (post?.name.en ?? bl.pod) : bl.pol, 35) },
    termsAndConditions: bl.terms ?? "",
    receiptTypeAtOrigin: bl.receipt ?? "CY",
    deliveryTypeAtDestination: bl.delivery ?? "CY",
    cargoMovementTypeAtOrigin: bl.containers.length ? "FCL" : "LCL",
    cargoMovementTypeAtDestination: bl.containers.length ? "FCL" : "LCL",
    carrierCode: issuer?.carrier?.code ?? "",
    carrierCodeListProvider: issuer?.carrier?.provider ?? "SMDG",
    partyContactDetails: [{ name: clip(person?.name.en ?? "", 35), ...(person?.email ? { email: person.email } : {}) }],
    documentParties: {
      shipper: party(shipper, true),
      ...(consignee ? { consignee: party(consignee, true) } : {}),
      ...(holderEndorsed ? { endorsee: party(holderEndorsed, true) } : {}),
      issuingParty: party(issuer, false),
      ...(notify ? { notifyParties: [party(notify, false)] } : {}),
    },
    transports: {
      ...(s.etd ? { plannedDepartureDate: day(s.etd) } : {}), ...(s.eta ? { plannedArrivalDate: day(s.eta) } : {}),
      portOfLoading: bl.polCode ? { UNLocationCode: bl.polCode } : { locationName: clip(bl.pol, 100) },
      portOfDischarge: post?.locode ? { UNLocationCode: post.locode } : { locationName: clip(post?.name.en ?? bl.pod, 100) },
      vesselVoyages: [{ vesselName: clip(bl.vessel, 50), carrierExportVoyageNumber: clip(bl.voyage, 50) }],
    },
    consignmentItems: bl.goods.map((g) => ({
      carrierBookingReference: clip(bl.booking ?? "", 35),
      descriptionOfGoods: lines(g.desc),
      HSCodes: g.hs ? [g.hs.slice(0, 6)] : [],
      ...(bl.marks.trim() ? { shippingMarks: lines(bl.marks) } : {}),
      cargoItems: [{
        equipmentReference: g.container ?? one ?? "",
        cargoGrossWeight: { value: g.grossKg, unit: "KGM" },
        ...(g.cbm > 0 ? { cargoGrossVolume: { value: g.cbm, unit: "MTQ" } } : {}),
        outerPackaging: { numberOfPackages: g.packages, description: clip(g.kind, 100) },
      }],
    })),
    utilizedTransportEquipments: bl.containers.map((c) => ({ equipment: { equipmentReference: c.no }, isShipperOwned: false, seals: c.seal ? [{ number: c.seal }] : [] })),
  };
  return { td, problems: [...missing, ...(missing.length ? [] : check("pint", "TransportDocument", td))] };
}
