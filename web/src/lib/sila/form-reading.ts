import { type Bi, listBi, ruOf } from "../i18n";
import type { Entered } from "./actions";
import { carriedOn, docFields, formKey, HELD, HELD_LINE, laidOver, postIn, type HeldField, type HeldLineField } from "./doc-fields";
import { samePlace } from "./engine";
import { incotermOf } from "./incoterms";
import { printedParty } from "./parties";
import { latinLookalike } from "./engine";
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
export type FileReads = { [K in HeldField]?: (typeof HELD)[K] extends "amount" ? number : string } & { lines?: { [K in HeldLineField]?: (typeof HELD_LINE)[K] extends "amount" ? number : string }[] };

/**
 * What a document's file reads, sure, otherwise than its sender stated, of the fields the checks compare across the file
 * (QA RD-02: a real CMR naming another consignee passed the consignee check, on the importer the form named). The owner:
 * the checks stay on what the sender confirmed; a sure reading it stated otherwise is shown as a signal. A consignee
 * reads otherwise where its name is another company on the file, or none on it while the form names one of them.
 */
export function readOtherwise(st: Pick<State, "orgs">, d: Doc, reads: FileReads): NonNullable<Doc["fileReads"]> {
  const out: NonNullable<Doc["fileReads"]> = [];
  // (a plate's Cyrillic letters are the Latin ones they look like: А123ВС is A123BC)
  const plain = (v: unknown) => latinLookalike(String(v ?? "")).replace(/[^\p{L}\d]/gu, "");
  const amount = (a: unknown, b: unknown) => Math.abs(Number(a) - Number(b)) >= 0.005;
  const held = d as unknown as Record<string, unknown>;
  for (const [k, how] of Object.entries(HELD) as [HeldField, (typeof HELD)[HeldField]][]) {
    const read = reads[k], said = held[k];
    if (read === undefined || read === "" || !said || how === "party") continue;
    // (a day by its date: the document's day is kept as its day at nine in the morning)
    const apart = how === "ref" ? plain(read) !== plain(said) : how === "amount" ? amount(read, said)
      : how === "incoterm" ? differsIncoterm(String(read), String(said)) : how === "day" ? String(read).slice(0, 10) !== String(said).slice(0, 10)
      : String(read).toUpperCase() !== String(said).toUpperCase();
    if (apart) out.push({ field: k, read: String(read) });
  }
  // (a goods line by its place in the list, its code by its digits: a shorter code the line's own begins with is the
  // same goods less finely, as an invoice's six digits under the file's ten, which the declared check tells (engine.ts
  // engine.hs.short; actions.ts keeps the file's code); manual run RA file 9)
  const digits = (v: unknown) => String(v).replace(/\D/g, "");
  const codesApart = (a: string, b: string) => !a.startsWith(b) && !b.startsWith(a);
  (reads.lines ?? []).forEach((r, i) => {
    const l = d.lines?.[i];
    if (l) for (const [k, how] of Object.entries(HELD_LINE) as [HeldLineField, (typeof HELD_LINE)[HeldLineField]][]) {
      if (r[k] !== undefined && l[k] && (how === "amount" ? amount(r[k], l[k]) : k === "hs" ? codesApart(digits(r[k]), digits(l[k])) : digits(r[k]) !== digits(l[k]))) out.push({ field: `lines.${i}.${k}`, read: String(r[k]) });
    }
  });
  // (a bill "to order" names no consignee to hold against the form's: withReading puts the shipper there)
  if (reads.consigneeName && d.consignee && !toOrder(reads.consigneeName) && printedParty(Object.values(st.orgs), reads.consigneeName)?.id !== d.consignee) out.push({ field: "consigneeName", read: reads.consigneeName });
  return out;
}

/** Two statements of the terms of delivery that differ: the rule, or (where both name one) the place; "CFR Saint Petersburg" and "CFR Novorossiysk". */
const differsIncoterm = (read: string, said: string) => {
  const r = incotermOf(read), s = incotermOf(said);
  return r.rule !== s.rule || (!!r.place && !!s.place && !samePlace(r.place, s.place));
};
/** the fields of a document Sila's reader holds against what its sender stated (readOtherwise), in words */
const READ_FIELD: Record<HeldField, Bi> = {
  consigneeName: fragment(msg("formReading.field.consigneeName")), number: fragment(msg("formReading.field.number")), packages: fragment(msg("formReading.field.packages")),
  grossKg: fragment(msg("formReading.field.grossKg")), netKg: fragment(msg("formReading.field.netKg")), plate: fragment(msg("formReading.field.plate")),
  container: fragment(msg("formReading.field.container")), date: fragment(msg("formReading.field.date")), currency: fragment(msg("formReading.field.currency")),
  total: fragment(msg("formReading.field.total")), incoterm: fragment(msg("formReading.field.incoterm")),
};
const field = (f: NonNullable<Doc["fileReads"]>[number]["field"]): Bi => {
  const line = /^lines\.(\d+)\.(\w+)$/.exec(f);
  if (!line) return READ_FIELD[f as HeldField];
  const n = { n: { code: String(Number(line[1]) + 1) } };
  return fragment(line[2] === "hs" ? msg("formReading.line.hs", n) : line[2] === "qty" ? msg("formReading.line.qty", n) : line[2] === "value" ? msg("formReading.line.value", n) : msg("formReading.line.netKg", n));
};
/** what a document's file reads otherwise than its sender stated, field by field: "the consignee X, the packages 31" */
export const readOtherwiseWords = (d: Doc): Bi => listBi((d.fileReads ?? []).map((x) => fragment(msg("act.sendDocs.2", { n: { text: field(x.field) }, no: { code: x.read } }))));

/** The documents on a file whose files read otherwise than their senders stated, for the broker's page (own-page.ts):
 * what customs sees as a signal (signals.ts), the broker sees on the file's documents. */
export function readOtherwiseBlock(st: Pick<State, "docs">, s: Shipment): PageBlock {
  const rows = s.checklist.flatMap((i) => { const d = rowDoc(st, i); return d?.fileReads?.length ? [{ heading: i.label, more: [readOtherwiseWords(d)] }] : []; });
  return { id: "documents whose files read otherwise", shown: rows.length > 0, title: rows.length ? renderBi(msg("formReading.otherwiseTitle")) : undefined, rows };
}
