// A sender filling a document's form in Sila. The server holds every document to the form's own rule however it is sent
// (actions.ts formStated, D591), so a test sends what the form would hold: the fields the test gives, and every field
// the form requires that the test left out, typed from the file the way a sender reads them off their document (its
// goods lines, the currency, the seller's bank, the consignee the payment calls for, the credit's usual documents).
// What the test gives always stands; nothing is invented that the form doesn't require. A test that means to send a
// document the form would refuse calls COMMANDS itself.
import { COMMANDS, type Entered } from "@core/actions";
import { lawRequires } from "@core/agency";
import { asksBank, codesAt, docNumber, partStart } from "@core/engine";
import { creditCallsOnFile } from "@core/bank";
import { fabricating } from "@core/env";
import { AIR, badCode, bareLine, kindOf, STATES_AMOUNT, TRANSPORT, weighsOnly } from "@core/entry-rules";
import { POSTS } from "@core/catalog";
import { postToday } from "@core/arrival";
import { clock } from "@core/env";
import { RAIL, stillNeeded } from "@core/doc-fields";
import type { Actor } from "@core/policy";
import type { DocType, Line, Shipment, State } from "@core/types";

/** A goods declaration's registration number as customs gives it for a file: the code of a post that registers its
 * declaration (here the file's post, a port's electronic declaration centre), the day (today at its post, by the clock) and a number (QA WL-02). */
export function dtNo(s: Pick<Shipment, "post">, n = "0000001", t: number = clock()) {
  const d = postToday(s.post, t);
  return `${POSTS[s.post].code}/${d.slice(8, 10)}${d.slice(5, 7)}${d.slice(2, 4)}/${n}`;
}

/** The seller's bank as the walks' suppliers state it (Bank of Ningbo), and an account in its plain form (not an IBAN). */
export const SELLER_PAY = { payBank: "Bank of Ningbo, Trade Finance", payBic: "BKNBCN2NXXX", payAccount: "6222 0212 3456 7890" };

const AT = () => new Date().toISOString().slice(0, 10);
const addDays = (iso: string | undefined, n: number) => new Date(new Date(iso ?? Date.now()).getTime() + n * 864e5).toISOString().slice(0, 10);

/** The goods lines a sender types off the document: this supplier's own goods, as the file has them. A further supplier's
 * follow the earlier suppliers' (engine.ts partStart), unless the file marks each line with its supplier's part (a
 * supplier's own view of it). */
function linesFor(st: State, s: Shipment, part?: number): Line[] {
  const p = part ?? 1, marked = s.lines.some((l) => l.part !== undefined);
  const from = p > 1 ? partStart(st, s, p) : 0, to = s.checklist.some((i) => i.type === "INV" && !i.question && (i.part ?? 1) > p) ? partStart(st, s, p + 1) : s.lines.length;
  const mine = marked ? s.lines.filter((l) => (l.part ?? 1) === p) : s.lines.slice(from, to > from ? to : s.lines.length);
  // (a file whose goods aren't itemised yet, one opened without its lines: the goods it names, as one line, under a code
  // no agency's rules turn on, wooden office furniture)
  const lines = mine.length ? mine : s.lines.length ? s.lines
    : [{ desc: s.goods?.en ? s.goods : { en: "Goods" }, hs: "9403301100", qty: 1, unit: "pcs", unitPrice: 0, value: 0, netKg: 0, grossKg: 0, packages: 0, origin: s.origin.country }];
  return lines.map((l) => ({ ...l, origin: l.origin || s.origin.country }));
}
/** A document's own total (its packages, weights) spread over the lines a sender types: the whole on one line, else
 * shared evenly, the remainder on the first. */
const share = (total: number | undefined, n: number, i: number) => (total && total > 0 ? Math.floor(total / n) + (i === 0 ? total % n : 0) : undefined);

/** The batch the goods carry, as a certificate already on the file names it (a health certificate, an analysis), else one. */
const batchOnFile = (st: State, s: Shipment) =>
  s.checklist.flatMap((i) => (i.doc ? st.docs[i.doc]?.covers?.batches ?? [] : [])).find((x) => !!x?.trim()) ?? "B-1";

/** The document as its form would hold it: what the test gave, and what the form requires filled from the file. */
export function formFilled(st: State, s: Shipment, _a: Actor, type: DocType, part: number | undefined, given: Entered | undefined): Entered | undefined {
  // (where Sila makes the documents up, the demo's way, no form is filled and none is held to its rule: actions.ts formStated)
  if (fabricating()) return given;
  const e: Entered = { ...(given ?? {}) };
  // (its own number, as printed on it: the least a sender types; a test that cares gives its own)
  // (a conformity document's in the unified register's form, as its form takes it: doc-fields.ts, RG-12; a test's own
  // placeholder for one, "COC-1", means any number, and stands in that form. form-rule.test.ts holds the refusal)
  if (!e.number?.trim() || ((type === "COC" || type === "DOCONF") && stillNeeded({ type, value: e }).some((x) => x.key === "number")))
    e.number = type === "COC" || type === "DOCONF" ? docNumber(s, type) : `${type}-${s.id.slice(-4)}${part && part > 1 ? `-${part}` : ""}`;
  const k = kindOf(type), codes = codesAt(st, s, type, part), file = linesFor(st, s, part);
  if (k) {
    const typed = !e.lines?.length;
    // (lines it types itself carry only what the file's goods and the document's own totals give: nothing else made up)
    // (and an invoice's lines add up to the total it states, each at the price that makes it)
    const lines = typed ? file.map((l, i) => {
      const value = k === "invoice" ? share(Number(e.total) || undefined, file.length, i) : undefined, qty = l.qty || 1;
      return { ...l, packages: share(e.packages, file.length, i) ?? l.packages, grossKg: share(e.grossKg, file.length, i) ?? l.grossKg, netKg: share(e.netKg, file.length, i) ?? l.netKg,
        ...(value ? { qty, value, unitPrice: Math.round((value / qty) * 100) / 100 } : {}) };
    }) : e.lines!.map((l) => ({ ...l }));
    lines.forEach((l, i) => {
      const f = file[i] ?? file[0];
      if (!l.desc?.en?.trim()) l.desc = f.desc;
      if (!bareLine(type) && badCode(k, l.hs, codes[i])) l.hs = f.hs;
      if (k !== "packing" && type !== "INV" && !bareLine(type) && !l.origin) l.origin = f.origin;
      // (a line's value is its quantity at its unit price, as the invoice's own arithmetic has it: Sila checks it)
      if (k === "invoice") {
        if (!(l.qty > 0)) l.qty = f.qty || 1;
        if (!(l.value > 0)) l.value = l.unitPrice > 0 ? Math.round(l.qty * l.unitPrice * 100) / 100 : f.value || 1000;
        if (!(l.unitPrice > 0)) l.unitPrice = Math.round((l.value / l.qty) * 100) / 100;
      }
      // (what the form requires that neither the file nor the document gives: the least a sender could type)
      if (weighsOnly(type)) { if (!(l.grossKg > 0) && !(l.netKg > 0)) l.netKg = f.netKg || 1000; }
      else if (k === "packing") { if (!(l.packages > 0)) l.packages = f.packages || 1; if (!(l.grossKg > 0)) l.grossKg = f.grossKg || 10; }
    });
    e.lines = lines;
    // and on lines it typed itself, what the law asks of these goods (agency.ts lawRequires: a vehicle's year, food's
    // batch and dates), as the form marks them; a test that gives its own lines gives these itself
    if (typed) for (const r of lawRequires(st, s, type, { lines })) {
      const m = /^lines\.(\d+)\.(\w+)$/.exec(r.key), l = m ? (lines[Number(m[1])] as Line & Record<string, unknown>) : undefined;
      if (!l || (l[m![2]] !== undefined && l[m![2]] !== "")) continue;
      l[m![2]] = m![2] === "year" ? 2024 : m![2] === "batch" ? batchOnFile(st, s) : m![2] === "produced" ? addDays(AT(), -60) : addDays(AT(), 365);
    }
  }
  if ((k === "invoice" || STATES_AMOUNT[type]) && !e.currency) e.currency = s.currency || "USD";
  // (a bill of exchange is drawn for the invoice's amount, as its seller draws it: the file's invoice, to the cent)
  const invoiced = type === "BOE" ? s.docs.map((d) => st.docs[d]).find((d) => d?.type === "INV" && d.total)?.total : undefined;
  if (STATES_AMOUNT[type] && !(Number(e.total) > 0)) e.total = invoiced ?? (Math.round(s.lines.reduce((x, l) => x + (l.value || 0), 0)) || 10_000);
  if (type === "LC" && !e.validUntil) e.validUntil = addDays(s.eta, 30);
  // (an import permit's term, as its form asks it: QA DOP-03)
  if (type === "IMPPERMIT" && !e.validUntil) e.validUntil = addDays(s.eta ?? AT(), 90);
  // (what a credit calls for unless its applicant ticks more, the transport document as the file holds it: the form
  // offers more, ticked by hand, nothing ticked for it: entry.tsx Calls)
  if (type === "LC" && !e.calls?.length) e.calls = creditCallsOnFile(st, s) as Entered["calls"];
  // the consignee the transport document names: under a credit or a collection, the bank's order or the shipper's
  // (a paper bill), else the importer
  if (TRANSPORT.includes(type) && e.consignee === undefined) e.consignee = s.payment === "lc" || s.payment === "cad" ? (s.billKind === "paper" ? s.exporter : s.bank ?? s.importer) : s.importer;
  // (the office the goods entered the Union by, box 29 of the declaration: on the transit declaration, or on the railway's
  // note where it serves as one at a station inland; a test that cares gives its own)
  if (!e.entryPost && (type === "ENTRYDECL" || (RAIL.includes(type) && s.mode === "rail" && POSTS[s.post]?.inland && !s.multimodal))) e.entryPost = "10702030";
  // places are picked from the list: the file's own port of loading, and Russia's port or airport
  if ((TRANSPORT.includes(type) || type === "INSCERT" || type === "INSPOL") && e.pol?.trim() && !e.polCode) e.polCode = s.origin.locode ?? "CNNGB";
  if ((type === "INSCERT" || type === "INSPOL") && e.pod?.trim() && !e.podCode) e.podCode = POSTS[s.post]?.locode ?? (AIR.includes(type) ? "RUSVO" : "RULED");
  // the seller's bank, where money moves on the document: the account its verification holds, else the walks' own
  if (asksBank(type, s.payment)) {
    const verified = st.orgs[s.exporter]?.kyb?.given?.iban;
    if (!e.payBank?.trim()) e.payBank = SELLER_PAY.payBank;
    if (!e.payBic?.trim()) e.payBic = SELLER_PAY.payBic;
    if (!e.payAccount?.trim()) e.payAccount = verified || SELLER_PAY.payAccount;
  }
  if (type === "HEALTH" && !e.verifyRef?.trim() && lawRequires(st, s, type, {}).some((r) => r.key === "verifyRef")) e.verifyRef = `HC-${s.id}`;
  // (and the fields on the document itself, as its sender would type them: the maker an invoice names, the seller where
  // it makes its own goods)
  const seller = s.checklist.find((i) => i.type === type && (part === undefined || i.part === part))?.owner ?? s.exporter;
  for (const r of lawRequires(st, s, type, { lines: e.lines })) {
    if (r.key === "producerName" && !e.producerName?.trim()) e.producerName = st.orgs[seller]?.name.en ?? "Maker";
  }
  if (type === "DOCONF" && e.ter?.number?.trim() && !e.ter.tested) e.ter = { ...e.ter, tested: addDays(AT(), -240) };
  if (type === "DOCONF" && !e.basis) e.basis = "own";
  if (type === "TYPE" && !e.covers?.models?.length) e.covers = { ...e.covers, models: s.lines.map((l) => l.model).filter((m): m is string => !!m).slice(0, 5).concat("MODEL-1").slice(0, 1) };
  // (what the form still refuses comes from the test's own figures: the server says so, as it would to the sender)
  return e;
}

type Docs = Pick<typeof COMMANDS, "submitDocument" | "addDocument">;
/** The document commands as a sender uses them through the form, over the commands the test calls (a walk's own wrapper,
 * which counts every command, or COMMANDS itself). */
export function formOf(commands: Docs) {
  return {
    submitDocument(...[st, a, shipId, key, file, via, confirmed, entered]: Parameters<Docs["submitDocument"]>) {
      const s = st.shipments.find((x) => x.id === shipId), it = s?.checklist.find((i) => i.key === key);
      return commands.submitDocument(st, a, shipId, key, file, via, confirmed, s && it ? formFilled(st, s, a, it.type, it.part, entered) : entered);
    },
    addDocument(...[st, a, shipId, type, file, entered, replaces]: Parameters<Docs["addDocument"]>) {
      const s = st.shipments.find((x) => x.id === shipId);
      return commands.addDocument(st, a, shipId, type, file, s ? formFilled(st, s, a, type, undefined, entered) : entered, replaces);
    },
  };
}
export const FORM = formOf(COMMANDS);

/** The seller's proforma invoice (or the contract) sent in where the file's credit waits for it: a credit is asked of the
 * bank once the sale is agreed (the owner, c49; bank.ts creditWaitsForSale). */
export function saleIn(st: Parameters<typeof COMMANDS.shareWithBank>[0], id: string) {
  const s = st.shipments.find((x) => x.id === id)!;
  const i = s.checklist.find((x) => (x.type === "PROFORMA" || x.type === "CONTRACT") && !x.doc);
  if (!i || s.checklist.some((x) => (x.type === "PROFORMA" || x.type === "CONTRACT") && x.doc)) return;
  const by = Object.values(st.people).find((p) => p.org === i.owner && !p.left)!;
  FORM.submitDocument(st, { org: i.owner, person: by.id }, id, i.key, { name: "pi.pdf", size: 1000, sha256: "9".repeat(64) }, "link", undefined,
    { number: "PI-1", currency: s.currency ?? "USD", total: 9000 } as never);
}
