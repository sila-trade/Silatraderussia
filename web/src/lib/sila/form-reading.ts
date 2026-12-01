import { ruOf } from "../i18n";
import type { Entered } from "./actions";
import { carriedOn, docFields, formKey, laidOver, postIn } from "./doc-fields";
import { printedParty } from "./parties";
import type { DocType, Line, Org } from "./types";

/** A company the form can name, as the file holds it: its names in both languages and its numbers. */
export type FormParty = Pick<Org, "id" | "name" | "short" | "ids">;

// What Sila's reader read from an uploaded file, laid over the sender's form (server: reader/reader.ts; the request is
// live/reader.ts readForForm). A decision on the reading, so in the rules core: the screens only show its result.

export type ReadForForm = { mode: "off" | "shadow" | "prefill"; entered?: Entered & { consigneeName?: string; producerName?: string }; doubt?: string[]; unreadable?: boolean;
  /** the document's own title, where Sila read one (server reader/rules.ts titleOf) */
  title?: DocType;
  /** the type the form is for: what its form asks decides how a value lands on it (a maker as a party or as printed) */
  type?: DocType };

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
  if (consigneeName && shipper && /^(?:to (the )?order( of (the )?shipper)?|по приказу(?: (?:грузо)?отправителя)?)[.\s]*$/i.test(consigneeName.trim())) entered.consignee = shipper;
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
