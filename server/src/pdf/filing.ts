import { PDFDocument } from "pdf-lib";
import { COUNTRY, docNamed, MODE, POSTS, postName } from "@core/catalog";
import { registeringPostOf } from "@core/declared";
import { declarationOf, docOf, goodsLines, shippedInvoice } from "@core/engine";
import { consignments, declItems, itemQuantity, filingChecks, filingDocs, filingLeftOut, prefClaimUnmet, packedLines, reportIdOf, SHEET_GROUPS, sheetDuty, sheetRows, tariffUnitWord, type DeclItem } from "@core/filing";
import { DECLARATION_UI } from "@core/broker-ui";
import { dts1 } from "@core/dts";
import { box47Of, itemBoxes } from "@core/item-boxes";
import { HOME } from "@core/home";
import type { Org, Shipment, State } from "@core/types";
import { fmtNum } from "../../../web/src/lib/format";
import { unitIn } from "../../../web/src/lib/i18n";
import { msg, renderBi } from "@core/msg";
import { PDF_UI } from "@core/pdf-ui";
import { A4, BAD, type Bytes, day, documentsPdf, type Fonts, fontsOf, M, MUTED, OK, said, say, shortHash, stamp, startsAfter, WARN, WORDS, writer } from "./kit";
import { finish, type Seal } from "./seal";

// The filing package as one PDF, made by Sila on the server (ADR 0020): what the broker attaches to the declaration
// in the customs system. The check report (the file, its cross-checks, the attached documents with their fingerprints), the
// declaration's values in the order they are keyed, then each document as its sender uploaded it. Made from the
// documents as the broker holds them, for the file's current check report; kept with its fingerprint.

const num = (x: number) => fmtNum(Math.round(x * 1000) / 1000, HOME.language);

function leadPages(pdf: PDFDocument, f: Fonts, st: State, s: Shipment, broker: Org, starts: number[], publicUrl: string) {
  const docs = filingDocs(st, s), d = declarationOf(s), imp = st.orgs[s.importer];
  const who = (p?: string) => (p && st.people[p] ? say(st.people[p].name) : "-");
  const report = reportIdOf(s);

  // 1. the check report
  const w = writer(pdf, f);
  w.text("Sila", { size: 11, font: f.b, color: MUTED });
  w.text(say(PDF_UI.checkReport), { size: 17, font: f.b, gap: 2 });
  w.text(report, { size: 10, font: f.m, color: MUTED, gap: 4 });
  w.rule();
  const facts: [string, string][] = [
    [say(PDF_UI.shipmentFile), s.id],
    [say(PDF_UI.importer), `${imp ? say(imp.name) : "-"}${imp?.ids.cr ? ` · ${imp.ids.cr}` : ""}`],
    [say(PDF_UI.customsBroker), `${say(broker.name)}${broker.ids.brokerLicence ? ` · ${broker.ids.brokerLicence}` : ""}`],
    // (the post that registered the declaration, as the sheet says it: none before, В-24; the place the goods arrive at is
    // its own line)
    [say(PDF_UI.registeringPost), (() => { const r = registeringPostOf(s); return r ? [r.name ? say(r.name) : undefined, r.code].filter(Boolean).join(" · ") : say(renderBi(msg("filing.registeringPost.notYet"))); })()],
    [say(PDF_UI.arrivalPlace), `${POSTS[s.post] ? say(postName(s.post)) : s.post} · ${say(MODE[s.mode])}`],
    [say(PDF_UI.goods), `${say(s.goods)} · ${COUNTRY[s.origin.country] ? say(COUNTRY[s.origin.country]) : s.origin.country}`],
    // (prepared and approved by the same authorised signatory is one act: its approval, the owner's decision of 2 November)
    ...(d.approvedBy && d.preparedBy === d.approvedBy ? [] : [[say(PDF_UI.prepared), `${who(d.preparedBy)}${d.preparedAt ? ` · ${day(d.preparedAt)}` : ""}`] as [string, string]]),
    [say(PDF_UI.approvedBySignatory), d.approvedBy ? `${who(d.approvedBy)} · ${day(d.approvedAt)}` : say(PDF_UI.notYetApproved)],
  ];
  for (const [k, v] of facts) w.row([{ t: k, x: M, w: 150, color: MUTED }, { t: v, x: M + 160, w: A4.w - 2 * M - 160 }], 9.5);
  w.space(8);
  w.text(say(PDF_UI.crossChecks), { size: 12, font: f.b, gap: 2 });
  const STATE = { pass: { t: say(PDF_UI.matches), c: OK }, fail: { t: say(PDF_UI.mismatch), c: BAD }, warn: { t: say(PDF_UI.toReview), c: WARN }, pending: { t: say(PDF_UI.waiting), c: MUTED } } as const;
  for (const c of filingChecks(st, s)) {
    const x = STATE[c.state];
    w.row([{ t: say(c.label), x: M, w: 190, font: f.b }, { t: c.state === "pass" ? "" : say(c.detail), x: M + 200, w: 230, color: MUTED }, { t: x.t, x: A4.w - M - 70, w: 70, font: f.b, color: x.c }], 8.5);
  }
  // what the report leaves out: a check not passed on a document this package doesn't carry
  const left = filingLeftOut(st, s);
  if (left.length) {
    w.space(3);
    w.text(say(PDF_UI.notInPackage), { size: 8.5, font: f.b, color: MUTED, gap: 1 });
    for (const c of left) w.row([{ t: say(c.label), x: M, w: 190 }, { t: say(c.docs), x: M + 200, w: 230, color: MUTED }, { t: STATE[c.state].t, x: A4.w - M - 70, w: 70, color: STATE[c.state].c }], 8.5);
  }
  w.space(8);
  w.text(say(PDF_UI.attachedDocuments), { size: 12, font: f.b, gap: 2 });
  const cols = [{ h: say(PDF_UI.page), x: M, w: 26 }, { h: say(PDF_UI.document), x: M + 30, w: 130 }, { h: say(PDF_UI.number), x: M + 164, w: 110 }, { h: say(PDF_UI.issuedBy), x: M + 278, w: 110 }, { h: say(PDF_UI.fingerprint), x: M + 392, w: A4.w - 2 * M - 392 }];
  w.row(cols.map((c) => ({ t: c.h, x: c.x, w: c.w, color: MUTED })), 8);
  docs.forEach((doc, i) => w.row([
    { t: String(starts[i] ?? ""), x: cols[0].x, w: cols[0].w },
    { t: `${say(docNamed(s, doc))}${doc.version > 1 ? ` v${doc.version}` : ""}`, x: cols[1].x, w: cols[1].w },
    { t: doc.number || "-", x: cols[2].x, w: cols[2].w, font: f.m },
    { t: doc.issuingBody ? say(doc.issuingBody) : st.orgs[doc.issuer] ? say(st.orgs[doc.issuer].short) : "-", x: cols[3].x, w: cols[3].w },
    { t: shortHash(doc.file?.sha256 ?? doc.fingerprint), x: cols[4].x, w: cols[4].w, font: f.m, color: MUTED },
  ], 8));
  w.rule(8);
  w.text(said(msg("pdf.filingFoot", { url: { code: `${publicUrl}/verify/` } })), { size: 7.5, color: MUTED });

  // 2. the declaration's values, in the order they are keyed into the customs system: of each consignment's ДТ, a file
  // with several consignors declared in one for each (QA CF-07, filing.ts consignments)
  const cs = consignments(st, s);
  cs.forEach((s, n) => {
  const v = writer(pdf, f);
  if (cs.length > 1) v.text(say(renderBi(msg("declaration.consignment", { n: { code: String(n + 1) }, of: { code: String(cs.length) }, org: { org: s.exporter } }), { st })), { size: 11, font: f.b, color: MUTED, gap: 2 });
  v.text(say(PDF_UI.declarationValues), { size: 15, font: f.b, gap: 2 });
  v.text(say(PDF_UI.declarationValuesLead), { size: 9, color: MUTED, gap: 6 });
  const rows = sheetRows(st, s, broker, WORDS);
  rows.forEach((r, i) => {
    if (r.group !== rows[i - 1]?.group) { v.space(i ? 4 : 0); v.text(say(SHEET_GROUPS[r.group]), { size: 10, font: f.b, gap: 1 }); }
    v.row([{ t: r.k, x: M, w: 170, color: MUTED }, { t: r.v, x: M + 180, w: 230, font: r.id ? f.m : f.r }, { t: r.from ? say(docNamed(s, r.from, "short")) : "", x: A4.w - M - 80, w: 80, color: MUTED }], 9);
  });
  // the goods the declaration states: the file's lines (of an invoice shipped in parts, the part this file carries)
  const inv = docOf(st, s, "INV"), shipped = shippedInvoice(st, s) ?? inv, lines = inv?.lines?.length ? goodsLines(st, s) : [], est = sheetDuty(st, s);
  v.space(10);
  // (the heading starts the page its table starts on: DR-10, "Товары" at the foot of page 2, its table on page 3)
  v.keep(80);
  v.text(say(PDF_UI.items), { size: 12, font: f.b, gap: 2 });
  // the same columns as the sheet's items: origin, then the rate and Sila's duty estimate
  const ic = ITEM_COLUMNS.map((c, i) => ({ ...c, h: [say(PDF_UI.itemNo), say(PDF_UI.description), say(PDF_UI.hsCode), say(PDF_UI.origin), say(PDF_UI.packages), say(PDF_UI.quantity), say(PDF_UI.netKg), say(PDF_UI.grossKg),
    said(msg("pdf.valueIn", { currency: { code: inv?.currency ?? "-" } })), say(PDF_UI.rate), said(msg("pdf.dutyIn", { currency: { code: HOME.currency.code } }))][i] }));
  // the declaration's items, the lines by code and origin (RL-05): the quantity in the tariff code's unit, the invoice's
  // own where the item is one line counted so (filing.ts declItems)
  const packed = packedLines(st, s, lines), items = declItems(st, s, lines);
  const qty = (it: DeclItem) => { const { invoiced: a, tariff: q } = itemQuantity(it, lines);
    return [a ? `${num(a.qty)} ${unitIn(a.unit, HOME.language)}` : "", q ? `${a ? "= " : ""}${num(q.qty)} ${say(tariffUnitWord(q.qty, q.unit))}` : ""].filter(Boolean).join("\n") || "—"; };
  v.row(ic.map((c) => ({ t: c.h, x: c.x, w: c.w, color: MUTED })), 8);
  items.forEach((it, i) => { const e = est.each[it.lines[0]], rub = it.lines.reduce((a, x) => a + (est.each[x]?.rub ?? 0) + (est.each[x]?.adRub ?? 0), 0); v.row([
    { t: String(i + 1), x: ic[0].x, w: ic[0].w }, { t: say(it.desc), x: ic[1].x, w: ic[1].w }, { t: it.hs, x: ic[2].x, w: ic[2].w, font: f.m }, { t: it.origin, x: ic[3].x, w: ic[3].w },
    { t: `${num(it.packages ?? 0)}${it.kind ? ` ${it.kind}` : ""}`, x: ic[4].x, w: ic[4].w }, { t: qty(it), x: ic[5].x, w: ic[5].w },
    { t: num(it.netKg ?? 0), x: ic[6].x, w: ic[6].w },
    { t: num(it.grossKg ?? 0), x: ic[7].x, w: ic[7].w }, { t: num(it.value), x: ic[8].x, w: ic[8].w },
    { t: `${num(e?.rate ?? 0)}%${e?.pref ? ` ${say(prefClaimUnmet(st, s) ? PDF_UI.prefNotBorneOut : PDF_UI.pref)}` : ""}`, x: ic[9].x, w: ic[9].w, ...(e?.pref && prefClaimUnmet(st, s) ? { color: WARN } : {}) }, { t: num(rub), x: ic[10].x, w: ic[10].w },
  ], 8); });
  v.row([{ t: say(PDF_UI.total), x: ic[0].x, w: 170, font: f.b }, { t: num(packed.total.packages), x: ic[4].x, w: ic[4].w, font: f.b },
    { t: num(packed.total.netKg), x: ic[6].x, w: ic[6].w, font: f.b },
    { t: num(packed.total.grossKg), x: ic[7].x, w: ic[7].w, font: f.b }, { t: num(shipped?.total ?? 0), x: ic[8].x, w: ic[8].w, font: f.b },
    { t: num(est.rub + est.adRub), x: ic[10].x, w: ic[10].w, font: f.b }], 8);
  // the declaration of customs value by item, the broker's page's table turned to fit a page (items down, boxes across):
  // none where the file isn't valued by the first method (DT-09)
  const dts = dts1(st, s);
  if (dts) {
    v.space(10);
    v.keep(80);
    v.text(say(DECLARATION_UI.dts1), { size: 12, font: f.b, gap: 2 });
    v.text(say(DECLARATION_UI.dts1Sub), { size: 8, color: MUTED, gap: 4 });
    const dc = [{ x: M, w: 18 }, { x: M + 20, w: 64 }, ...[0, 1, 2, 3, 4, 5, 6].map((k) => ({ x: M + 90 + k * 58, w: 54 }))];
    v.row(DECLARATION_UI.dts1Columns.map((h, i) => ({ t: say(i ? h : PDF_UI.itemNo), x: dc[i].x, w: dc[i].w, color: MUTED })), 7);
    dts.forEach((x) => v.row([x.no, x.hs, x.price.currency ? `${num(x.price.amount ?? 0)} ${x.price.currency}` : "—", num(x.box12), num(x.box17), num(x.box19), num(x.box24), num(x.box25.rub), x.box25.usd !== undefined ? num(x.box25.usd) : "—"]
      .map((t, i) => ({ t: String(t), x: dc[i].x, w: dc[i].w, font: i > 0 ? f.m : f.r })), 8));
  }
  // the items' own boxes, from the file's one reading of each (DT-06)
  const boxes = itemBoxes(st, s);
  if (boxes.length) {
    const excise = boxes.some((x) => box47Of(x.box47, "excise") !== undefined), anti = boxes.some((x) => box47Of(x.box47, "2050") !== undefined), cols = [0, 1, 2, 3, 4, 5, 6, 7, ...(excise ? [8] : []), ...(anti ? [9] : [])];
    const bc = cols.map((c, i) => (i === 0 ? { x: M, w: 18 } : i === 1 ? { x: M + 20, w: 64 } : { x: M + 90 + (i - 2) * 58, w: 54 }));
    v.space(10);
    v.keep(80);
    v.text(say(DECLARATION_UI.itemBoxes), { size: 12, font: f.b, gap: 2 });
    v.text(say(DECLARATION_UI.itemBoxesSub), { size: 8, color: MUTED, gap: 4 });
    v.row(cols.map((c, i) => ({ t: say(i ? DECLARATION_UI.itemBoxesColumns[c] : PDF_UI.itemNo), x: bc[i].x, w: bc[i].w, color: MUTED })), 7);
    const at = (n?: number) => (n !== undefined ? num(n) : "—");
    boxes.forEach((x) => v.row([String(x.no), x.hs, x.box36 ?? "—", x.box37 ?? "—", at(x.box45), at(x.box46), at(box47Of(x.box47, "2010")), at(box47Of(x.box47, "5010")), ...(excise ? [at(box47Of(x.box47, "excise"))] : []), ...(anti ? [at(box47Of(x.box47, "2050"))] : [])]
      .map((t, i) => ({ t, x: bc[i].x, w: bc[i].w, font: i > 0 ? f.m : f.r })), 8));
  }
  });
  return pdf.getPageCount();
}

/** The whole package as one PDF, for the file's current check report. */
/**
 * The goods table's columns, left to right: number, description, code, origin, packages, quantity, net, gross, value,
 * rate, duty. The number holds three digits (a declaration has up to 999 items) and the packages a total such as
 * "299 700" on one line (DR-10: "29" over "1").
 */
export const ITEM_COLUMNS = [{ x: M, w: 18 }, { x: M + 20, w: 62 }, { x: M + 84, w: 58 }, { x: M + 144, w: 36 }, { x: M + 182, w: 36 }, { x: M + 220, w: 50 },
  { x: M + 272, w: 38 }, { x: M + 312, w: 40 }, { x: M + 354, w: 52 }, { x: M + 408, w: 34 }, { x: M + 444, w: A4.w - 2 * M - 444 }];

export async function filingPdf(st: State, s: Shipment, broker: Org, bytes: Bytes, publicUrl: string, seal: Seal | null = null): Promise<{ bytes: Uint8Array; pages: number; report: string }> {
  const docs = filingDocs(st, s);
  const report = reportIdOf(s);
  const { body, counts } = await documentsPdf(st, docs, bytes);
  const trial = await PDFDocument.create();
  const starts = startsAfter(leadPages(trial, await fontsOf(trial), st, s, broker, docs.map(() => 0), publicUrl), counts);
  const out = await PDFDocument.create({ updateMetadata: false });
  const f = await fontsOf(out);
  leadPages(out, f, st, s, broker, starts, publicUrl);
  (await out.copyPages(body, body.getPageIndices())).forEach((p) => out.addPage(p));
  const total = stamp(out, f, report);
  const when = new Date(declarationOf(s).approvedAt ?? declarationOf(s).preparedAt ?? s.createdAt);
  out.setTitle(`${report} · ${s.id}`); out.setAuthor("Sila"); out.setCreator("Sila"); out.setProducer("Sila");
  out.setSubject(say(PDF_UI.filingSubject)); out.setLanguage(HOME.locale[HOME.language]);
  out.setCreationDate(when); out.setModificationDate(when);
  return { bytes: await finish(out, seal, when, say(PDF_UI.filingReason)), pages: total, report };
}
