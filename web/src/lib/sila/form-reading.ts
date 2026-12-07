import { type Bi, listBi, ruOf } from "../i18n";
import type { Entered } from "./actions";
import { carriedOn, docFields, formKey, laidOver, postIn } from "./doc-fields";
import { printedParty } from "./parties";
import { fragment, msg, renderBi } from "./msg";
import type { PageBlock } from "./page";
import { rowDoc } from "./rows";
import type { Doc, DocType, Line, Org, Shipment, State } from "./types";

/** A company the form can name, as the file holds it: its names in both languages and its numbers. */
export type FormParty = Pick<Org, "id" | "name" | "short" | "ids">;

// What Sila's reader read from an uploaded file, laid over the sender's form (server: reader/reader.ts; the request is
// live/reader.ts readForForm). A decision on the reading, so in the rules core: the screens only show its result.

export type ReadForForm = { mode: "off" | "shadow" | "prefill"; entered?: Entered & { consigneeName?: string; producerName?: string }; doubt?: string[]; unreadable?: boolean;
  /** the OCR stopped before it finished reading the file: to try again later (QA RD-13) */
  unfinished?: boolean;
  /** Sila is still reading the file (a scan, on a small server): the form asks again (QA RD-10) */
  pending?: boolean;
  /** a file longer than Sila reads: the pages it read, of how many (QA RD-08) */
  pages?: { read: number; of: number };
  /** a PDF that holds several documents: the pages of each, by the title it begins with (QA RD-08) */
  split?: { from: number; to: number; type?: DocType }[];
  /** the document's own title, where Sila read one (server reader/rules.ts titleOf) */
  title?: DocType;
  /** the type the form is for: what its form asks decides how a value lands on it (a maker as a party or as printed) */
  type?: DocType };

/** "To order" (or to the shipper's order, «по приказу отправителя»): a bill to the shipper's own order, endorsed on */
const toOrder = (name: string) => /^(?:to (the )?order( of (the )?shipper)?|по приказу(?: (?:грузо)?отправителя)?)[.\s]*$/i.test(name.trim());

/**
 * The form's starting point with what the reader read laid over it: the reader's value wherever it read one, its goods
 * lines in place of the file's, and the consignee and producer it named matched to a party on the file (parties.ts
 * printedParty: by its number, or by any of its names in English or Russian), or marked to check.
 */
export function withReading(start: Entered, r: ReadForForm, parties: FormParty[], shipper?: string): { entered: Entered; doubt: string[] } | null {
  if (r.mode !== "prefill" || !r.entered) return null;
  const { consigneeName, producerName, lines, ...read } = r.entered;
  const doubt = [...(r.doubt ?? [])];
  // only what the document's table reads lands on the form, each as its row puts it (doc-fields.ts): what the form has
  // no field for (a packing list's totals, its lines' own; an invoice's issuer, the seller on the file) stays off it
  const rows = r.type ? docFields(r.type) : [], on = r.type ? new Set(laidOver(r.type)) : undefined;
  let entered: Entered = { ...start };
  for (const [read_, v] of Object.entries(read)) {
    // (under the name the form keeps it by: a declaration's customs office is who issued it, an inspection report's
    // issuer its inspection body)
    const k = r.type ? formKey(r.type, read_) : read_;
    if (v === undefined || v === "" || (on && !on.has(k))) continue;
    const row = rows.find((x) => x.key === k);
    // (by road a place of arrival is one of the border posts, or it stays as the form had it, the file's own: a CMR's place
    // of delivery inland is no post; manual run 07)
    if (row?.widget === "post" && r.type && carriedOn(r.type) === "land" && !postIn("land", typeof v === "string" ? v : undefined, typeof read.podCode === "string" ? read.podCode : undefined)) continue;
    entered = { ...entered, ...(row?.put && typeof v === "string" ? row.put(v, entered) : { [k]: v }) };
  }
  // a place read anew sheds the code the form held for the place before it, so Sila's list names it again (a corrected
  // version: "Shekou, China" read over "Shekou Port" kept CNSHK and showed as a change of place; manual run 8, M124)
  for (const [k, c] of [["pol", "polCode"], ["pod", "podCode"]] as const) if (read[k] && read[k] !== start[k] && !read[c]) delete entered[c];
  // what the document doesn't state (a packing list's HS codes, say) stays as the file holds it for that line
  const stated = (l: Line) => Object.fromEntries(Object.entries(l).filter(([, v]) => v !== undefined && v !== "" && v !== 0)) as Partial<Line>;
  // a line the file doesn't have yet (the document lists more goods) starts empty, as a line the sender adds does
  const blank = { hs: "", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 0, grossKg: 0, packages: 0, origin: "" };
  if (lines?.length) entered.lines = lines.map((l: Line, i) => ({ ...blank, ...(start.lines?.[i] ?? {}), ...stated(l), desc: { en: l.desc.en, ru: ruOf(l.desc) }, origin: l.origin || start.lines?.[i]?.origin || "" }) as Line);
  // a field the form starts on a value of its own (a certificate of origin's form: the general certificate) that the reader
  // couldn't read: marked for the sender to confirm, never taken as read (manual run 07: an agreement's СТ-2 stayed
  // "general", and so did a general one only by that default)
  for (const row of rows) if (row.read && row.widget === "choice" && read[row.read as keyof typeof read] === undefined && !doubt.includes(row.key)) doubt.push(row.key);
  // (a bill "to the order of" a bank names that bank; a Russian consignee named in Russian is the importer, «Горизонт
  // Трейд» for Gorizont Trade LLC: matched by English letters only, it was left for the sender to pick on every Russian
  // carrier's consignment note, 29 November)
  const party = (name: string) => printedParty(parties, name);
  // "to order" (or to the shipper's order, «по приказу отправителя») is a bill to the shipper's own order, endorsed on
  if (consigneeName && shipper && toOrder(consigneeName)) entered.consignee = shipper;
  else if (consigneeName) {
    // (a name that is no company on the file is someone else's, as printed: for the sender to confirm)
    const hit = party(consigneeName);
    entered.consignee = hit?.id ?? "";
    if (!hit) doubt.push("consignee");
  }
  // the maker, as the type's form asks it (doc-fields.ts): a certificate of origin's producer is a company on
  // the file where it names one (the supplier, when it made the goods); an invoice gives its maker's name as printed, the
  // supplier's own included (manual run 5, M67: the invoice's maker, the supplier, was taken for a party and dropped)
  if (producerName) {
    const asParty = rows.some((x) => x.widget === "producer");
    const hit = asParty ? party(producerName) : undefined;
    if (hit) entered.producer = hit.id;
    // a producer that isn't a party on the file: its name as the certificate prints it, for the sender to confirm
    else { entered.producerName = producerName; if (asParty) doubt.push("producerName"); }
  }
  return { entered, doubt };
}

/** The fields Sila's checks compare across a file's documents, as its reader read them sure off a document's file. */
export type FileReads = { consigneeName?: string; number?: string; packages?: number; grossKg?: number; plate?: string; container?: string };

/**
 * What a document's file reads, sure, otherwise than its sender stated, of the fields the checks compare across the file
 * (QA RD-02: a real CMR naming another consignee passed the consignee check, on the importer the form named). The owner:
 * the checks stay on what the sender confirmed; a sure reading it stated otherwise is shown as a signal. A consignee
 * reads otherwise where its name is another company on the file, or none on it while the form names one of them.
 */
export function readOtherwise(st: Pick<State, "orgs">, d: Doc, reads: FileReads): NonNullable<Doc["fileReads"]> {
  const out: NonNullable<Doc["fileReads"]> = [];
  // (a plate's Cyrillic letters are the Latin ones they look like: А123ВС is A123BC)
  const plain = (v: unknown) => String(v ?? "").toUpperCase().replace(/[АВЕКМНОРСТУХ]/g, (c) => "ABEKMHOPCTYX"["АВЕКМНОРСТУХ".indexOf(c)]).replace(/[^\p{L}\d]/gu, "");
  for (const k of ["number", "plate", "container"] as const) if (reads[k] && d[k] && plain(reads[k]) !== plain(d[k])) out.push({ field: k, read: reads[k]! });
  for (const k of ["packages", "grossKg"] as const) if (reads[k] !== undefined && d[k] && Math.abs(reads[k]! - d[k]!) >= 0.005) out.push({ field: k, read: String(reads[k]) });
  // (a bill "to order" names no consignee to hold against the form's: withReading puts the shipper there)
  if (reads.consigneeName && d.consignee && !toOrder(reads.consigneeName) && printedParty(Object.values(st.orgs), reads.consigneeName)?.id !== d.consignee) out.push({ field: "consigneeName", read: reads.consigneeName });
  return out;
}

/** the fields of a document Sila's reader holds against what its sender stated (readOtherwise) */
const READ_FIELD: Record<NonNullable<Doc["fileReads"]>[number]["field"], Bi> = {
  consigneeName: { en: "the consignee", ru: "получатель" }, number: { en: "the number", ru: "номер" }, packages: { en: "the packages", ru: "количество мест" },
  grossKg: { en: "the gross weight, kg", ru: "вес брутто, кг" }, plate: { en: "the vehicle", ru: "номер транспортного средства" }, container: { en: "the container", ru: "контейнер" },
};
/** what a document's file reads otherwise than its sender stated, field by field: "the consignee X, the packages 31" */
export const readOtherwiseWords = (d: Doc): Bi => listBi((d.fileReads ?? []).map((x) => fragment(msg("act.sendDocs.2", { n: { text: READ_FIELD[x.field] }, no: { code: x.read } }))));

/** The documents on a file whose files read otherwise than their senders stated, for the broker's page (own-page.ts):
 * what customs sees as a signal (signals.ts), the broker sees on the file's documents. */
export function readOtherwiseBlock(st: Pick<State, "docs">, s: Shipment): PageBlock {
  const rows = s.checklist.flatMap((i) => { const d = rowDoc(st, i); return d?.fileReads?.length ? [{ heading: i.label, more: [readOtherwiseWords(d)] }] : []; });
  return { id: "documents whose files read otherwise", shown: rows.length > 0, title: rows.length ? renderBi(msg("formReading.otherwiseTitle")) : undefined, rows };
}
