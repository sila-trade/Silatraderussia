import { PDFDocument } from "pdf-lib";
import { creditCurrency, creditOf, setFooter, setTransport, tenorText } from "@core/bank";
import { unpaidDo } from "@core/bank-words";
import { COUNTRY, docNamed, POSTS, termsWords } from "@core/catalog";
import { docOf } from "@core/engine";
import type { BankSet, Doc, Shipment, State } from "@core/types";
import { fmtMoney } from "../../../web/src/lib/format";
import { HOME } from "@core/home";
import { msg } from "@core/msg";
import { PDF_UI } from "@core/pdf-ui";
import { A4, type Bytes, day, documentsPdf, type Fonts, fontsOf, M, MUTED, said, say, shortHash, stamp, startsAfter, writer } from "./kit";
import { finish, type Seal } from "./seal";

// A bank document set as one PDF, made by Sila on the server: a schedule (the case, the parties, Sila's check against
// the terms, the documents with their fingerprints, how to verify), then each document as the company that sent it
// uploaded it. The browser's print of the same set redraws the documents from their fields; this carries the files
// themselves, and is kept once with its fingerprint (`recordSetPdf`).

/** The seller's collection instruction, as it gave it on the file (URC 522, Art. 4(b)). */
function collectionRows(s: Shipment): [string, string][] {
  const t = s.collectionTerms;
  if (s.payment !== "cad" || !t) return [];
  // (as the seller chose it on its link, in the words its screens give it)
  const unpaid = say(unpaidDo(t.onUnpaid));
  return [
    [say(PDF_UI.releaseOfDocuments), s.collection === "da" ? (t.tenor ? said(msg("pdf.daRelease", { tenor: { text: tenorText(t.tenor) } })) : say(PDF_UI.daTenorStated)) : say(PDF_UI.againstPayment)],
    [say(PDF_UI.charges), say(t.charges === "drawee" ? PDF_UI.forDrawee : PDF_UI.forDrawer)],
    [say(PDF_UI.protest), say(!t.protest ? PDF_UI.noProtest : s.collection === "da" ? PDF_UI.protestNonAcceptance : PDF_UI.protestNonPayment)],
    [say(PDF_UI.ifUnpaid), unpaid],
    [say(PDF_UI.proceedsTo), t.remitting ? said(msg("pdf.bankAccount", { bank: { text: { en: t.remitting } }, account: { code: t.account } })) : said(msg("pdf.account", { account: { code: t.account } }))],
  ];
}

/** The schedule's pages, given where each document starts in the whole PDF. */
function schedule(pdf: PDFDocument, f: Fonts, st: State, s: Shipment, set: BankSet, docs: Doc[], starts: number[], publicUrl: string) {
  const w = writer(pdf, f);
  const k = creditOf(st, s), lc = s.payment === "lc";
  const org = (id?: string) => st.orgs[id ?? ""];
  const short = (id?: string) => (org(id) ? say(org(id)!.short) : "-");
  const named = (id?: string) => (org(id) ? say(org(id)!.name) : undefined);
  const at = (id?: string) => (named(id) ? `${named(id)}${say(org(id)?.city ?? { en: "" }).trim() ? `, ${say(org(id)!.city!)}` : ""}` : "-");
  const inv = docs.find((d) => d.type === "INV") ?? docOf(st, s, "INV");
  const amount = k?.amount ?? inv?.total;
  const transport = setTransport(docs);

  w.text("Sila", { size: 11, font: f.b, color: MUTED });
  w.text(say(lc ? PDF_UI.presentedUnderCredit : PDF_UI.forCollection), { size: 17, font: f.b, gap: 2 });
  w.text(set.id, { size: 10, font: f.m, color: MUTED, gap: 4 });
  w.rule();
  const facts: [string, string][] = [
    [say(lc ? PDF_UI.letterOfCredit : PDF_UI.collectionReference), k?.ref ?? set.ref ?? "-"],
    ...(k?.bank ? [[say(PDF_UI.issuingBank), say(k.bank)]] as [string, string][] : []),
    // the bank on the file it was presented to (the issuing bank, the collecting bank), and its own bank it went through
    [say(PDF_UI.presentedTo), (() => { const to = named(set.to) ?? set.bank, via = set.through ?? named(set.via); return to ? (via && via !== to ? said(msg("pdf.presentedThrough", { to: { text: { en: to } }, via: { text: { en: via } } })) : to) : "-"; })()],
    [say(lc ? PDF_UI.applicant : PDF_UI.drawee), at(s.importer)],
    [say(lc ? PDF_UI.beneficiary : PDF_UI.drawer), at(s.exporter)],
    [say(PDF_UI.amount), amount ? fmtMoney(amount, creditCurrency(st, s), HOME.language) : "-"],
    [say(PDF_UI.termsOfSale), say(termsWords(s)) || "-"],
    ...(k?.latestShipment ? [[say(PDF_UI.latestShipment), day(k.latestShipment)]] as [string, string][] : []),
    ...(k?.expiry ? [[say(PDF_UI.expiry), day(k.expiry)]] as [string, string][] : []),
    [say(PDF_UI.goods), said(msg("pdf.goodsRoute", { goods: { text: s.goods }, country: { text: COUNTRY[s.origin.country] ?? { en: s.origin.country } }, post: { text: POSTS[s.post]?.name ?? { en: s.post } } }))],
    [say(PDF_UI.shipmentFile), s.id],
    // a collection goes with the seller's instruction (URC 522, Art. 4): how the documents are released, the charges,
    // protest, what to do if unpaid, and where the proceeds go
    ...collectionRows(s),
    [say(PDF_UI.madeBy), `${st.people[set.by] ? say(st.people[set.by].name) : "-"}, ${short(set.org)} · ${day(set.at)}`],
  ];
  for (const [label, value] of facts) w.row([{ t: label, x: M, w: 130, color: MUTED }, { t: value, x: M + 140, w: A4.w - 2 * M - 140 }], 9.5);

  // Sila's own pre-check stays with the seller who made the set: the bank examines the documents themselves, and the
  // set it is presented carries them alone
  w.space(8);
  w.text(say(PDF_UI.documentsInSet), { size: 12, font: f.b, gap: 2 });
  const cols = [{ h: say(PDF_UI.page), x: M, w: 26 }, { h: say(PDF_UI.document), x: M + 30, w: 104 }, { h: say(PDF_UI.number), x: M + 138, w: 96 }, { h: say(PDF_UI.dated), x: M + 238, w: 58 }, { h: say(PDF_UI.issuedBy), x: M + 300, w: 84 }, { h: say(PDF_UI.fingerprint), x: M + 388, w: A4.w - 2 * M - 388 }];
  w.row(cols.map((c) => ({ t: c.h, x: c.x, w: c.w, color: MUTED })), 8);
  docs.forEach((d, i) => w.row([
    { t: String(starts[i]), x: cols[0].x, w: cols[0].w },
    { t: `${say(docNamed(s, d))}${d.version > 1 ? ` v${d.version}` : ""}`, x: cols[1].x, w: cols[1].w },
    { t: d.number || "-", x: cols[2].x, w: cols[2].w, font: f.m },
    { t: day(d.date), x: cols[3].x, w: cols[3].w },
    { t: short(d.issuer), x: cols[4].x, w: cols[4].w },
    { t: shortHash(d.file?.sha256 ?? d.fingerprint), x: cols[5].x, w: cols[5].w, font: f.m, color: MUTED },
  ], 8));

  w.rule(8);
  w.text(say(setFooter(s, transport, set.id, `${publicUrl}/verify/`, true)), { size: 7.5, color: MUTED });
  return w.pages();
}

/** The whole set as one PDF. The bytes are the same each time for the same set (its dates, not the clock's). */
export async function bankSetPdf(st: State, set: BankSet, bytes: Bytes, publicUrl: string, seal: Seal | null = null): Promise<{ bytes: Uint8Array; pages: number }> {
  const s = st.shipments.find((x) => x.id === set.shipment);
  if (!s) throw new Error(`file ${set.shipment} not in the state`);
  const docs = set.docs.map((id) => st.docs[id]).filter((d): d is Doc => !!d);
  // the documents first, to know where each starts; then the schedule, laid out once to count its pages and again
  // with the page numbers
  const { body, counts } = await documentsPdf(st, docs, bytes);
  const trial = await PDFDocument.create();
  const starts = startsAfter(schedule(trial, await fontsOf(trial), st, s, set, docs, docs.map(() => 0), publicUrl), counts);
  const out = await PDFDocument.create({ updateMetadata: false });
  const f = await fontsOf(out);
  schedule(out, f, st, s, set, docs, starts, publicUrl);
  (await out.copyPages(body, body.getPageIndices())).forEach((p) => out.addPage(p));
  const total = stamp(out, f, set.id);
  const when = new Date(set.at);
  out.setTitle(`${set.id} · ${s.id}`); out.setAuthor("Sila"); out.setCreator("Sila"); out.setProducer("Sila");
  out.setSubject(say(s.payment === "lc" ? PDF_UI.presentedUnderCredit : PDF_UI.forCollection)); out.setLanguage(HOME.locale[HOME.language]);
  out.setCreationDate(when); out.setModificationDate(when);
  return { bytes: await finish(out, seal, when, say(PDF_UI.setReason)), pages: total };
}
