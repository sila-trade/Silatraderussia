import type { Entered } from "@core/actions";
import { DOC, entryKind, packageKindOf, type EntryKind } from "@core/catalog";
import { HELD, HELD_LINE, readsOf } from "@core/doc-fields";
import type { FileReads } from "@core/form-reading";
import type { DocType, Line } from "@core/types";

// What a reader reads from a document: the same fields a sender types (web/src/components/sila/entry.tsx), each with
// how sure the reader is and the text it read it from. The model fills a tool whose schema is built here per kind;
// nothing outside these fields is asked for, and nothing is decided (research/21).

/** A field as read: its value, how sure the reader is (0 to 1), the page, and the words it read it from. */
export type ReadValue<T = unknown> = { value: T; confidence: number; page?: number; quote?: string };
export type ReadLine = Partial<Record<"desc" | "hs" | "qty" | "unit" | "unitPrice" | "value" | "netKg" | "grossKg" | "packages" | "kind" | "origin" | "batch" | "produced" | "expires" | "model" | "year", ReadValue>>;
export type Reading = Partial<Record<Scalar, ReadValue>> & { lines?: ReadLine[]; covers?: Partial<Record<"packages" | "netKg" | "batches" | "models", ReadValue>> };

type Scalar = "number" | "date" | "currency" | "incoterm" | "total" | "packages" | "grossKg" | "netKg" | "vessel" | "voyage" | "flight" | "plate" | "container" | "seal"
  | "pol" | "pod" | "consigneeName" | "producerName" | "issuingBody" | "validUntil" | "issuedIn" | "legalised" | "verifyRef" | "regs" | "produced" | "latestShipment" | "creditBy" | "freeUntil" | "premium" | "marks"
  | "creditRef" | "calls" | "cover" | "availableWith" | "availableBy" | "tenorDays" | "tenorFrom" | "transferable" | "rules" | "amendment" | "eta" | "bic" | "payBank" | "payBic" | "payAccount" | "effective" | "buyerName"
  | "presentationDays" | "tolerance" | "partials" | "consigneeAsked" | "customsOffice" | "originals" | "charterParty" | "inspectedAt" | "form" | "freight" | "onBoard" | "attached";
type Spec = { type: "string" | "number" | "boolean"; about: string; format?: string };

const F: Record<Scalar, Spec> = {
  number: { type: "string", about: "the document's own number or reference, exactly as printed" },
  date: { type: "string", format: "date", about: "the date the document was issued (YYYY-MM-DD)" },
  currency: { type: "string", about: "the ISO 4217 currency code of the amounts (USD, EUR, CNY…)" },
  incoterm: { type: "string", about: "the Incoterm and its place, as printed (e.g. FOB Ningbo)" },
  total: { type: "number", about: "the total amount the document states (an invoice's total, a credit's amount, on an amendment the credit's new amount and never the increase or decrease, a freight invoice's charges, an insurance certificate's sum insured)" },
  premium: { type: "number", about: "the insurance premium paid for the cover, when the document states it (not the insured amount)" },
  effective: { type: "string", format: "date", about: "on an insurance document: the date its cover takes effect, only when it states one apart from its own date (YYYY-MM-DD)" },
  packages: { type: "number", about: "the total number of packages" },
  grossKg: { type: "number", about: "the total gross weight in kilograms" },
  netKg: { type: "number", about: "the total net weight in kilograms" },
  vessel: { type: "string", about: "the vessel's name" },
  voyage: { type: "string", about: "the voyage number" },
  flight: { type: "string", about: "the flight number" },
  plate: { type: "string", about: "the truck's registration plate" },
  container: { type: "string", about: "the container numbers, comma separated, as printed" },
  seal: { type: "string", about: "the seal numbers on the containers, comma separated, as printed" },
  pol: { type: "string", about: "the port or place of loading (on an insurance document: the place the voyage it covers is from)" },
  pod: { type: "string", about: "the port or place of discharge (on an insurance document: the place the voyage it covers is to)" },
  consigneeName: { type: "string", about: "the consignee's name as printed, or 'TO ORDER' when the document is to order" },
  producerName: { type: "string", about: "the producer's or manufacturer's name as a certificate of origin prints it" },
  issuingBody: { type: "string", about: "who issued the document (the seller, the chamber, the carrier, the authority, the body or the bank), as printed" },
  validUntil: { type: "string", format: "date", about: "the date the document is valid until, or a credit's expiry (YYYY-MM-DD)" },
  form: { type: "string", about: "on a certificate of origin: its form as its title names it: \"agreement\" for a free trade agreement's own form (СТ-1, СТ-2, СТ-3, EAV, EAE, EAM), \"a\" for form A, \"declaration\" for a declaration of origin, \"general\" for a (non-preferential) certificate of origin" },
  issuedIn: { type: "string", about: "the ISO 3166 alpha-2 code of the country where the document was issued" },
  legalised: { type: "boolean", about: "whether the document bears the stamp and signature of the body that issued it (the chamber of commerce, or the authorised body for form A)" },
  verifyRef: { type: "string", about: "the reference to verify the certificate with its issuer" },
  regs: { type: "string", about: "the technical regulations the certificate is issued to, as printed (ТР ТС 004/2011, ТР ЕАЭС 037/2016)" },
  produced: { type: "string", format: "date", about: "the latest production date the certificate covers (YYYY-MM-DD)" },
  latestShipment: { type: "string", format: "date", about: "the latest date the credit allows the goods to ship (YYYY-MM-DD)" },
  creditBy: { type: "string", format: "date", about: "on a proforma paid by letter of credit: the date the buyer is to open the credit by, if it states one (YYYY-MM-DD)" },
  freeUntil: { type: "string", format: "date", about: "on a delivery order: the last day of the carrier's free time, if it states it as a date (YYYY-MM-DD)" },
  marks: { type: "string", about: "the shipping marks printed on the packages (marks and numbers), as printed" },
  creditRef: { type: "string", about: "the number of the documentary credit (letter of credit) the invoice is drawn under, as printed" },
  buyerName: { type: "string", about: "the buyer the invoice is made out to (sold to, bill to, Messrs.), its name only, as printed" },
  calls: { type: "string", about: "each document the credit calls for, as its documents-required clause lists them, separated by semicolons" },
  presentationDays: { type: "number", about: "on a letter of credit: the days after the date of shipment within which the documents must be presented (field 48 of an MT700, \"21 days after the date of shipment\"), only when it states it" },
  tolerance: { type: "number", about: "on a letter of credit: the tolerance on its amount in % either way (field 39A of an MT700, \"05/05\" is 5), only when it states one and it is the same both ways" },
  partials: { type: "string", about: "on a letter of credit: whether it allows partial shipments (field 43P of an MT700), as \"allowed\" or \"not allowed\", only when it states it" },
  consigneeAsked: { type: "string", about: "on a letter of credit: who its documents-required clause (field 46A of an MT700) asks the bill of lading or other transport document to be made out to, as \"order_issuing_bank\" (to the order of the issuing bank), \"issuing_bank\" (consigned to the issuing bank) or \"applicant\" (consigned to, or to the order of, the applicant) or \"order_shipper\" (to the order of the shipper, or simply to order, endorsed in blank or to a bank), only when it states one of these" },
  cover: { type: "number", about: "the insurance cover the credit calls for, in % of the CIF or CIP value (110 for \"110 % of the CIF value\"), only when it states it" },
  eta: { type: "string", format: "date", about: "the expected date of arrival the transport document states (YYYY-MM-DD), only when it prints one" },
  bic: { type: "string", about: "the bank's BIC (SWIFT code) a banking licence states, as printed" },
  availableWith: { type: "string", about: "the bank the credit is available with, as it names it (\"Any bank\" when it is freely available), without the manner (\"by negotiation\")" },
  availableBy: { type: "string", about: "on a letter of credit: how it is honoured, as field 41a of an MT700 says it: \"payment\" (BY PAYMENT), \"deferred\" (BY DEF PAYMENT), \"acceptance\" (BY ACCEPTANCE), \"negotiation\" (BY NEGOTIATION) or \"mixed\" (BY MIXED PYMT), only when it states it" },
  tenorDays: { type: "number", about: "on a letter of credit honoured by deferred payment or acceptance: the days after which it is paid (field 42C, \"90 DAYS AFTER BILL OF LADING DATE\", or field 42P), only when it states them; 0 for at sight" },
  tenorFrom: { type: "string", about: "on a letter of credit with a term (tenorDays): the day the days run from, as \"bl\" (the transport document's date), \"invoice\" (the invoice's date), \"presentation\" (the presentation of the documents) or \"sight\", only when it states it" },
  transferable: { type: "boolean", about: "on a letter of credit: true when field 40A says it is transferable" },
  rules: { type: "string", about: "the rules the credit is subject to, as field 40E states them: \"UCP LATEST VERSION\" or \"EUCP LATEST VERSION\"" },
  amendment: { type: "string", about: "on a credit as amended: the amendment's number (MT707 field 26E), only when it prints one" },
  payBank: { type: "string", about: "the seller's bank its bank details name (the beneficiary's bank), as printed" },
  payBic: { type: "string", about: "the SWIFT code (BIC) of the seller's bank, as printed" },
  payAccount: { type: "string", about: "the seller's account number or IBAN at that bank, as printed" },
  customsOffice: { type: "string", about: "on a transit declaration: the customs office of departure (port or border post) it was registered at, as printed" },
  freight: { type: "string", about: "on a bill of lading: whether the freight is prepaid, payable at destination, or payable as per the charter party, as \"prepaid\", \"collect\" or \"charter\", only when it states which" },
  originals: { type: "number", about: "on a bill of lading: the number of original bills issued (the full set), as its own box states it (\"3 (three)\", \"THREE\"), only when it prints one; never on a sea waybill" },
  inspectedAt: { type: "string", format: "date", about: "on an inspection report: the date the goods were inspected, as it states it (YYYY-MM-DD), only when it prints one" },
  onBoard: { type: "string", format: "date", about: "on a road consignment note (CMR): the date the carrier took the goods over, box 4's date after its place (YYYY-MM-DD), only when it prints one" },
  attached: { type: "string", about: "on a road consignment note (CMR): the documents attached, as box 5 lists them" },
  charterParty: { type: "string", format: "date", about: "on a bill of lading to be used with charter parties: the date of the charter party it is subject to, as it states it (\"charter party dated 2 November 2026\"), only when it prints one (YYYY-MM-DD)" },
};
/** What the rules reader looks for on each kind of document (reader/rules.ts), each read by some type of the kind: what
 *  any reader keeps of a type is its table's rows (web/src/lib/sila/doc-fields.ts readsOf, scalarsOf below), a type
 *  asking beyond its kind's being read where asked (reader-fields.test.ts holds the two together). */
export const SCALARS: Record<EntryKind, Scalar[]> = {
  invoice: ["number", "date", "currency", "incoterm", "total", "creditRef", "buyerName", "payBank", "payBic", "payAccount", "marks"],
  packing: ["number", "date", "packages", "grossKg", "netKg", "marks"],
  origin: ["number", "date", "form", "issuingBody", "issuedIn", "legalised", "producerName"],
  transport: ["number", "date", "vessel", "voyage", "flight", "plate", "container", "seal", "pol", "pod", "packages", "grossKg", "consigneeName", "issuingBody", "eta", "onBoard", "attached"],
  certificate: ["number", "date", "issuingBody", "validUntil", "verifyRef", "regs", "produced"],
  paper: ["number", "date", "issuingBody", "validUntil", "bic"],
  credit: ["number", "date", "issuingBody", "currency", "total", "latestShipment", "validUntil", "calls", "cover", "availableWith", "availableBy", "tenorDays", "tenorFrom", "transferable", "rules", "amendment", "presentationDays", "tolerance", "partials", "consigneeAsked"],
  charges: ["number", "date", "issuingBody", "currency", "total", "premium"],
};
/**
 * A type whose form asks less than its kind's: a proforma, the offer, only what is done on it before shipment (the goods,
 * how many, at what price, the terms, the seller's bank): its codes, origin, packages and weights are the commercial
 * invoice's (the owner, 31 October). Read nowhere else either, so nothing is kept unseen.
 */
export const ONLY: Partial<Record<DocType, { lines: (keyof ReadLine)[] }>> = {
  PROFORMA: { lines: ["desc", "qty", "unit", "unitPrice", "value"] },
};
/** The fields the reader reads of a type, and keeps: its table's rows (doc-fields.ts), each under the reader's own name. */
export const scalarsOf = (type: DocType, _kind?: EntryKind): Scalar[] => readsOf(type).filter((k): k is Scalar => k in F);
export const LINE_FIELDS: Record<"invoice" | "packing" | "origin", (keyof ReadLine)[]> = {
  // (a batch and its dates where the invoice gives them: food and perishable goods are identified by them, ТР ТС 022/2011
  // ст. 4, and the form asks them; manual run 5, M61)
  invoice: ["desc", "hs", "qty", "unit", "unitPrice", "value", "origin", "packages", "netKg", "grossKg", "batch", "produced", "expires", "model", "year"],
  packing: ["desc", "hs", "packages", "kind", "netKg", "grossKg", "batch", "produced", "expires", "model"],
  origin: ["desc", "hs", "origin"],
};
const LINE_SPEC: Record<keyof ReadLine, Spec> = {
  desc: { type: "string", about: "the goods' description" }, hs: { type: "string", about: "the HS code, digits only" }, qty: { type: "number", about: "the quantity" },
  unit: { type: "string", about: "the unit of quantity" }, unitPrice: { type: "number", about: "the price per unit" }, value: { type: "number", about: "the line's amount" },
  netKg: { type: "number", about: "net weight, kg" }, grossKg: { type: "number", about: "gross weight, kg" }, packages: { type: "number", about: "packages" },
  kind: { type: "string", about: "the kind of the line's packages as a UN/ECE Recommendation 21 code (CT cartons, BX boxes, CS cases, PX pallets, BG bags, SA sacks, DR drums, BA barrels, CR crates, BE bundles, RO rolls, TN tins, BO bottles, PK packages), only where the document says what they are" },
  origin: { type: "string", about: "the ISO 3166 alpha-2 country of origin" }, batch: { type: "string", about: "the batch or lot number" },
  model: { type: "string", about: "the model or type number the line names, without the description" },
  year: { type: "number", about: "a vehicle's year of manufacture as the line gives it (four digits), only for vehicles" },
  produced: { type: "string", format: "date", about: "the date the line's goods were produced (YYYY-MM-DD)" }, expires: { type: "string", format: "date", about: "the line's expiry or best-before date (YYYY-MM-DD)" },
};

const read = (s: Spec) => ({
  type: "object", additionalProperties: false, required: ["value", "confidence"],
  properties: {
    value: { type: s.type, description: s.about },
    confidence: { type: "number", minimum: 0, maximum: 1, description: "how sure you are that this is exactly what the document states: 1 certain; below 0.9 the sender should check it" },
    page: { type: "integer", minimum: 1 }, quote: { type: "string", maxLength: 160, description: "the words on the document you read it from" },
  },
});

/** The tool the model fills for a document type: only that type's fields, each with its confidence. */
export function toolFor(type: DocType) {
  const kind = entryKind(type);
  if (!kind) return null;
  const props: Record<string, unknown> = Object.fromEntries(scalarsOf(type, kind).map((k) => [k, read(F[k])]));
  if (kind === "invoice" || kind === "packing" || kind === "origin") {
    props.lines = { type: "array", maxItems: 200, description: "each goods line the document lists, in order", items: { type: "object", additionalProperties: false, properties: Object.fromEntries((ONLY[type]?.lines ?? LINE_FIELDS[kind]).map((k) => [k, read(LINE_SPEC[k])])) } };
  }
  if (kind === "certificate") props.covers = { type: "object", additionalProperties: false, properties: { packages: read(F.packages), netKg: read(F.netKg), batches: read({ type: "string", about: "the batch or lot numbers it covers, comma separated" }),
    models: read({ type: "string", about: "the model or type numbers it covers, comma separated" }) } };
  return {
    name: "record_fields",
    description: `Record what this ${readAs(type)} states. Leave out any field the document doesn't show.`,
    input_schema: { type: "object", additionalProperties: false, properties: props },
  };
}

/** What the reader is told it reads: the sea transport row holds a bill of lading or a sea waybill, as the file agreed. */
const readAs = (type: DocType) => (type === "BL" ? "transport document by sea (a bill of lading or a sea waybill)" : DOC[type].name.en);

export const instructions = (type: DocType) => [
  `This is a ${readAs(type)}. Read it and record what it states with the record_fields tool.`,
  "Record only what is printed or written on the document; never infer, compute or complete a value. Leave a field out when the document doesn't show it.",
  "Dates as YYYY-MM-DD. Numbers as plain numbers: no thousands separators, no units, a dot for decimals. HS codes as digits only. Countries as ISO 3166 alpha-2 codes.",
  "For each field give your confidence that it is exactly what the document states, the page, and the words you read it from.",
].join("\n");

// ---------------------------------------------------------------- comparing a reading with what the sender stated

const norm = (v: unknown) => String(v ?? "").toLowerCase().replace(/[\s,.;:/\\-]+/g, " ").trim();
const day = (v: unknown) => (typeof v === "string" && v.length >= 10 ? v.slice(0, 10) : "");
function same(k: string, a: unknown, b: unknown): boolean {
  if (typeof a === "number" || typeof b === "number") {
    const x = Number(a), y = Number(b);
    // what the document prints, to the cent: a reading that rounds differently is a correction
    return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) < 0.005;
  }
  if (typeof a === "boolean" || typeof b === "boolean") return !!a === !!b;
  // (a field the list declares a date: never a list of its own, which missed the cover's day and the charter party's)
  if (F[k as Scalar]?.format === "date") { const t = new Date(String(b)); return (!Number.isNaN(t.getTime()) && day(a) === t.toISOString().slice(0, 10)) || day(a) === day(b); }
  if (k === "hs") return String(a).replace(/\D/g, "") === String(b).replace(/\D/g, "");
  return norm(a) === norm(b);
}

/** The fields the checks compare across a file, as the reader read them sure (at or over the check bar): what the core
 * holds against what the sender stated (web/src/lib/sila/form-reading.ts readOtherwise; QA RD-02). */
export function sureReads(r: Reading, checkBelow: number): FileReads {
  const out: Record<string, unknown> = {};
  const sure = (v?: ReadValue) => (v && v.value !== "" && v.confidence >= checkBelow ? v.value : undefined);
  for (const [k, how] of Object.entries(HELD)) { const v = sure((r as Record<string, ReadValue | undefined>)[k]); if (v !== undefined) out[k] = how === "amount" ? Number(v) : String(v); }
  // (a goods line by its place, only the fields it read sure)
  const lines = (r.lines ?? []).map((l) => Object.fromEntries(Object.entries(HELD_LINE).flatMap(([k, how]) => { const v = sure(l[k as keyof typeof l] as ReadValue | undefined); return v === undefined ? [] : [[k, how === "amount" ? Number(v) : String(v)]]; })));
  if (lines.some((l) => Object.keys(l).length)) out.lines = lines;
  return out as FileReads;
}

export type Outcome = { agreed: number; total: number; fields: Record<string, "agreed" | "corrected" | "missed" | "extra"> };

/**
 * A reading against what the sender stated and signed: each field the sender stated is agreed (the reader read the same),
 * corrected (it read something else) or missed (it read nothing); a field the reader read that the sender left out is
 * extra (not counted). Lines are compared by position.
 */
export function compare(type: DocType, r: Reading, stated: Entered & { consigneeName?: string; producerName?: string }): Outcome {
  const kind = entryKind(type);
  const fields: Outcome["fields"] = {};
  // (a type with no table of its own, a contract or a transit declaration, is measured on the fields it is read for)
  if (!kind && !scalarsOf(type).length) return { agreed: 0, total: 0, fields };
  // only the fields the type's reader is asked for: anything else on the form isn't the reader's to get right
  const lineAsked = new Set<string>(kind === "invoice" || kind === "packing" || kind === "origin" ? ONLY[type]?.lines ?? LINE_FIELDS[kind] : []);
  const put = (k: string, read: ReadValue | undefined, s: unknown) => {
    const has = s !== undefined && s !== null && s !== "" && !(Array.isArray(s) && !s.length);
    if (!has) { if (read) fields[k] = "extra"; return; }
    fields[k] = !read ? "missed" : same(k.split(".").pop()!, read.value, s) ? "agreed" : "corrected";
  };
  // (only what its table reads: a packing list's totals are its lines' added up, never a field of its own)
  for (const k of scalarsOf(type)) {
    if (k === "consigneeName" || k === "producerName" || k === "calls") continue;
    put(k, r[k], (stated as Record<string, unknown>)[k]);
  }
  const lines = lineAsked.size ? stated.lines ?? [] : [];
  lines.forEach((l: Line, i) => {
    const rl = r.lines?.[i] ?? {};
    if (lineAsked.has("desc")) put(`lines.${i}.desc`, rl.desc, l.desc.en);
    for (const k of ["hs", "qty", "unitPrice", "value", "netKg", "grossKg", "packages", "kind"] as const) if (lineAsked.has(k) && l[k]) put(`lines.${i}.${k}`, rl[k], l[k]);
  });
  if (kind === "certificate" && stated.covers) {
    put("covers.packages", r.covers?.packages, stated.covers.packages);
    put("covers.netKg", r.covers?.netKg, stated.covers.netKg);
  }
  const counted = Object.values(fields).filter((x) => x !== "extra");
  return { agreed: counted.filter((x) => x === "agreed").length, total: counted.length, fields };
}

/** The documents a credit's documents-required clause lists, as Sila's document types (the ones a credit calls for), in
 * the singular or the plural a credit prints them in ("full set of clean on board bills of lading"). */
const CALLED: [RegExp, DocType][] = [
  // (the beneficiary's own statement a credit calls for, "Beneficiary's certificate certifying that…": simulated runs, 29
  // November, found it never read off the credit, though the walks' credits call for it)
  [/beneficiar(?:y'?s?|ies'?) certificate|certificate (?:of|from|issued by) (?:the )?beneficiary|beneficiary'?s? (?:signed )?statement/, "BENCERT"],
  [/\bcommercial invoice|\binvoice/, "INV"], [/packing list/, "PL"], [/weight (list|certificate|note)/, "WEIGHT"],
  [/certificates? of origin|origin certificate/, "COO"], [/sea ?way ?bill/, "SWB"], [/house air ?way ?bill/, "HAWB"], [/air ?way ?bill/, "AWB"],
  [/house bills? of lading/, "HBL"], [/bills? of lading|\bb\/l\b/, "BL"], [/\bcmr\b|road consignment note/, "CMR"], [/\bcim\b|rail consignment note/, "CIM"],
  [/insurance policy/, "INSPOL"], [/insurance certificate|certificates? of insurance|\binsurance\b/, "INSCERT"],
  [/phytosanitary/, "PHYTO"], [/veterinary/, "VET"], [/health certificate|sanitary certificate/, "HEALTH"], [/halal/, "HALAL"],
  [/fumigation/, "FUMIGATION"], [/certificates? of analysis|analysis certificate/, "COA"], [/inspection (certificate|report)/, "INSPECTION"],
  [/free sale/, "FREESALE"], [/certificates? of conformity|conformity certificate/, "COC"],
];
export function callsIn(text: string): DocType[] {
  const out: DocType[] = [];
  // (each document as the clause numbers it, or marks it "+", with or without a space after it as SWIFT prints it, or as
  // its own sentence: "Signed commercial invoice in 3 originals. Full set of clean on board ocean bills of lading …",
  // D437, run L1 on Test)
  for (const part of text.toLowerCase().split(/[;\n]+|\s(?=\d+\.\s)|\s\+\s?(?=\S)|\.\s+(?=[a-z])/)) {
    const hit = CALLED.find(([re]) => re.test(part));
    if (hit && !out.includes(hit[1])) out.push(hit[1]);
  }
  return out;
}

/**
 * The flight numbers a flight or routing box gives: "SZX–DOH QR 8711 / 2026-10-17, DOH–KWI QR 1076" is "QR 8711, QR
 * 1076" (a box printed with its letters spaced reads "D O H"). The text as read where it names none.
 */
export function flightsIn(s: string): string {
  const t = s.replace(/\b[A-Z](?: [A-Z]\b){2,}/g, (m) => m.replace(/ /g, ""));
  const found = [...t.matchAll(/\b([A-Z]{2}|[A-Z]\d|\d[A-Z])\s?(\d{1,4}[A-Z]?)\b/g)].map((m) => `${m[1]} ${m[2]}`);
  return found.length ? [...new Set(found)].join(", ") : s.trim();
}

/** What a reading prefills on the form: the values only (the sender confirms each), and which ones to check. */
export function prefill(r: Reading, threshold: number): { entered: Entered & { consigneeName?: string; producerName?: string }; doubt: string[] } {
  const entered: Record<string, unknown> = {}, doubt: string[] = [];
  for (const [k, v] of Object.entries(r)) {
    if (k === "lines" || k === "covers" || !v) continue;
    const rv = v as ReadValue;
    // the documents a credit calls for, as the form ticks them
    if (k === "calls") { const c = callsIn(String(rv.value)); if (c.length) { entered.calls = c; if (rv.confidence < threshold) doubt.push(k); } continue; }
    entered[k] = typeof rv.value === "string" && F[k as Scalar]?.format === "date" ? rv.value.slice(0, 10)
      : k === "flight" && typeof rv.value === "string" ? flightsIn(rv.value) : rv.value;
    if (rv.confidence < threshold) doubt.push(k);
  }
  if (r.lines?.length) entered.lines = r.lines.map((l, i) => {
    const line: Record<string, unknown> = { desc: { en: String(l.desc?.value ?? ""), ar: "" }, hs: String(l.hs?.value ?? "").replace(/\D/g, ""), qty: Number(l.qty?.value ?? 0), unit: String(l.unit?.value ?? "pcs"),
      unitPrice: Number(l.unitPrice?.value ?? 0), value: Number(l.value?.value ?? 0), netKg: Number(l.netKg?.value ?? 0), grossKg: Number(l.grossKg?.value ?? 0), packages: Number(l.packages?.value ?? 0), origin: String(l.origin?.value ?? "") };
    if (l.batch?.value) line.batch = String(l.batch.value);
    if (l.model?.value) line.model = String(l.model.value);
    if (l.year?.value && /^(19|20)\d\d$/.test(String(l.year.value))) line.year = Number(l.year.value);
    const kind = l.kind?.value ? packageKindOf(String(l.kind.value)) : undefined;
    if (kind) line.kind = kind;
    for (const k of ["produced", "expires"] as const) if (l[k]?.value) line[k] = String(l[k]!.value).slice(0, 10);
    for (const [k, v] of Object.entries(l)) if (v && v.confidence < threshold) doubt.push(`lines.${i}.${k}`);
    return line;
  });
  if (r.covers) {
    const c = r.covers;
    entered.covers = { ...(c.packages ? { packages: Number(c.packages.value) } : {}), ...(c.netKg ? { netKg: Number(c.netKg.value) } : {}), ...(c.batches ? { batches: String(c.batches.value).split(/[,;]+/).map((x) => x.trim()).filter(Boolean) } : {}),
      ...(c.models ? { models: String(c.models.value).split(/[,;]+/).map((x) => x.trim()).filter(Boolean) } : {}) };
    for (const [k, v] of Object.entries(c)) if (v && v.confidence < threshold) doubt.push(`covers.${k}`);
  }
  return { entered: entered as Entered, doubt };
}
