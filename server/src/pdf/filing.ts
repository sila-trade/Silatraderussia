import { PDFDocument } from "pdf-lib";
import { COUNTRY, docNamed, MODE, POSTS } from "@core/catalog";
import { declarationOf, docOf, goodsLines, shippedInvoice } from "@core/engine";
import { filingChecks, filingDocs, filingLeftOut, prefClaimUnmet, packedLines, reportIdOf, SHEET_GROUPS, sheetDuty, sheetRows, tariffQty, tariffUnitWord } from "@core/filing";
import { HOME } from "@core/home";
import type { Line, Org, Shipment, State } from "@core/types";
import { A4, BAD, type Bytes, day, documentsPdf, type Fonts, fontsOf, M, MUTED, OK, shortHash, stamp, startsAfter, WARN, writer } from "./kit";
import { finish, type Seal } from "./seal";

// The filing package as one PDF, made by Sila on the server (ADR 0020): what the broker attaches to the declaration
// in the customs system. The check report (the file, its cross-checks, the attached documents with their fingerprints), the
// declaration's values in the order they are keyed, then each document as its sender uploaded it. Made from the
// documents as the broker holds them, for the file's current check report; kept with its fingerprint.

const en = { L: (b: { en: string }) => b.en, tx: (x: string) => x, lang: "en" as const };
const num = (x: number) => x.toLocaleString("en-GB", { maximumFractionDigits: 3 });

function leadPages(pdf: PDFDocument, f: Fonts, st: State, s: Shipment, broker: Org, starts: number[], publicUrl: string) {
  const docs = filingDocs(st, s), d = declarationOf(s), imp = st.orgs[s.importer];
  const who = (p?: string) => (p ? st.people[p]?.name.en ?? "-" : "-");
  const report = reportIdOf(s);

  // 1. the check report
  const w = writer(pdf, f);
  w.text("Sila", { size: 11, font: f.b, color: MUTED });
  w.text("Check report", { size: 17, font: f.b, gap: 2 });
  w.text(report, { size: 10, font: f.m, color: MUTED, gap: 4 });
  w.rule();
  const facts: [string, string][] = [
    ["Shipment file", s.id],
    ["Importer", `${imp?.name.en ?? "-"}${imp?.ids.cr ? ` · ${imp.ids.cr}` : ""}`],
    ["Customs broker", `${broker.name.en}${broker.ids.brokerLicence ? ` · ${broker.ids.brokerLicence}` : ""}`],
    ["Customs post", `${POSTS[s.post]?.name.en ?? s.post} · ${MODE[s.mode].en}`],
    ["Goods", `${s.goods.en} · ${(COUNTRY[s.origin.country] ?? { en: s.origin.country }).en}`],
    // (prepared and approved by the same authorised signatory is one act: its approval, the owner's decision of 2 November)
    ...(d.approvedBy && d.preparedBy === d.approvedBy ? [] : [["Prepared", `${who(d.preparedBy)}${d.preparedAt ? ` · ${day(d.preparedAt)}` : ""}`] as [string, string]]),
    ["Approved by the authorised signatory", d.approvedBy ? `${who(d.approvedBy)} · ${day(d.approvedAt)}` : "Not yet approved"],
  ];
  for (const [k, v] of facts) w.row([{ t: k, x: M, w: 150, color: MUTED }, { t: v, x: M + 160, w: A4.w - 2 * M - 160 }], 9.5);
  w.space(8);
  w.text("Cross-checks", { size: 12, font: f.b, gap: 2 });
  const STATE = { pass: { t: "Matches", c: OK }, fail: { t: "Mismatch", c: BAD }, warn: { t: "To review", c: WARN }, pending: { t: "Waiting", c: MUTED } } as const;
  for (const c of filingChecks(st, s)) {
    const x = STATE[c.state];
    w.row([{ t: c.label.en, x: M, w: 190, font: f.b }, { t: c.state === "pass" ? "" : c.detail.en, x: M + 200, w: 230, color: MUTED }, { t: x.t, x: A4.w - M - 70, w: 70, font: f.b, color: x.c }], 8.5);
  }
  // what the report leaves out: a check not passed on a document this package doesn't carry
  const left = filingLeftOut(st, s);
  if (left.length) {
    w.space(3);
    w.text("Not in this package: checks on documents it doesn't carry", { size: 8.5, font: f.b, color: MUTED, gap: 1 });
    for (const c of left) w.row([{ t: c.label.en, x: M, w: 190 }, { t: c.docs.en, x: M + 200, w: 230, color: MUTED }, { t: STATE[c.state].t, x: A4.w - M - 70, w: 70, color: STATE[c.state].c }], 8.5);
  }
  w.space(8);
  w.text("Attached documents", { size: 12, font: f.b, gap: 2 });
  const cols = [{ h: "Page", x: M, w: 26 }, { h: "Document", x: M + 30, w: 130 }, { h: "Number", x: M + 164, w: 110 }, { h: "Issued by", x: M + 278, w: 110 }, { h: "Fingerprint (SHA-256)", x: M + 392, w: A4.w - 2 * M - 392 }];
  w.row(cols.map((c) => ({ t: c.h, x: c.x, w: c.w, color: MUTED })), 8);
  docs.forEach((doc, i) => w.row([
    { t: String(starts[i] ?? ""), x: cols[0].x, w: cols[0].w },
    { t: `${docNamed(s, doc).en}${doc.version > 1 ? ` v${doc.version}` : ""}`, x: cols[1].x, w: cols[1].w },
    { t: doc.number || "-", x: cols[2].x, w: cols[2].w, font: f.m },
    { t: doc.issuingBody?.en || (st.orgs[doc.issuer]?.short.en ?? "-"), x: cols[3].x, w: cols[3].w },
    { t: shortHash(doc.file?.sha256 ?? doc.fingerprint), x: cols[4].x, w: cols[4].w, font: f.m, color: MUTED },
  ], 8));
  w.rule(8);
  w.text(`Each document is signed by the company that sent it and follows here as it was uploaded; any of them can be verified at ${publicUrl}/verify/ by its number or its file. The cross-checks compare the documents with each other; they do not certify compliance.`, { size: 7.5, color: MUTED });

  // 2. the declaration's values, in the order they are keyed into the customs system
  const v = writer(pdf, f);
  v.text("Declaration values", { size: 15, font: f.b, gap: 2 });
  v.text("Grouped as on the customs declaration, each from the checked document named beside it.", { size: 9, color: MUTED, gap: 6 });
  const rows = sheetRows(st, s, broker, en);
  rows.forEach((r, i) => {
    if (r.group !== rows[i - 1]?.group) { v.space(i ? 4 : 0); v.text(SHEET_GROUPS[r.group].en, { size: 10, font: f.b, gap: 1 }); }
    v.row([{ t: r.k, x: M, w: 170, color: MUTED }, { t: r.v, x: M + 180, w: 230, font: r.id ? f.m : f.r }, { t: r.from ? docNamed(s, r.from, "short").en : "", x: A4.w - M - 80, w: 80, color: MUTED }], 9);
  });
  // the goods the declaration states: the file's lines (of an invoice shipped in parts, the part this file carries)
  const inv = docOf(st, s, "INV"), shipped = shippedInvoice(st, s) ?? inv, lines = inv?.lines?.length ? goodsLines(st, s) : [], est = sheetDuty(st, s);
  v.space(10);
  v.text("Items", { size: 12, font: f.b, gap: 2 });
  // the same columns as the sheet's items: origin, then the rate and Sila's duty estimate
  const ic = [{ h: "#", x: M, w: 12 }, { h: "Description", x: M + 14, w: 84 }, { h: "HS code", x: M + 100, w: 60 }, { h: "Origin", x: M + 162, w: 26 }, { h: "Pkgs", x: M + 190, w: 22 }, { h: "Quantity", x: M + 214, w: 54 },
    { h: "Net kg", x: M + 270, w: 40 }, { h: "Gross kg", x: M + 312, w: 40 }, { h: `Value (${inv?.currency ?? "-"})`, x: M + 354, w: 52 }, { h: "Rate", x: M + 408, w: 34 }, { h: `Duty ${HOME.currency.code}`, x: M + 444, w: A4.w - 2 * M - 444 }];
  // under the invoiced quantity, the quantity in the tariff code's unit when it is counted another way and not by weight (filing.ts)
  const packed = packedLines(st, s, lines);
  const qty = (l: Line, i: number) => { const q = tariffQty(l, packed.lines[i]); return `${num(l.qty)} ${l.unit}${q && q.unit.en !== "kg" && q.qty !== l.qty ? `\n= ${num(q.qty)} ${tariffUnitWord(q.qty, q.unit).en}` : ""}`; };
  v.row(ic.map((c) => ({ t: c.h, x: c.x, w: c.w, color: MUTED })), 8);
  lines.forEach((l, i) => v.row([
    { t: String(i + 1), x: ic[0].x, w: ic[0].w }, { t: l.desc.en, x: ic[1].x, w: ic[1].w }, { t: l.hs, x: ic[2].x, w: ic[2].w, font: f.m }, { t: l.origin, x: ic[3].x, w: ic[3].w },
    { t: `${num(packed.lines[i].packages)}${packed.lines[i].kind ? ` ${packed.lines[i].kind}` : ""}`, x: ic[4].x, w: ic[4].w }, { t: qty(l, i), x: ic[5].x, w: ic[5].w },
    { t: num(packed.lines[i].netKg), x: ic[6].x, w: ic[6].w },
    { t: num(packed.lines[i].grossKg), x: ic[7].x, w: ic[7].w }, { t: num(l.value), x: ic[8].x, w: ic[8].w },
    { t: `${est.each[i]?.rate ?? 0}%${est.each[i]?.pref ? (prefClaimUnmet(st, s) ? " pref.: not borne out" : " pref.") : ""}`, x: ic[9].x, w: ic[9].w, ...(est.each[i]?.pref && prefClaimUnmet(st, s) ? { color: WARN } : {}) }, { t: num(est.each[i]?.rub ?? 0), x: ic[10].x, w: ic[10].w },
  ], 8));
  v.row([{ t: "Total", x: ic[0].x, w: 170, font: f.b }, { t: num(packed.total.packages), x: ic[4].x, w: ic[4].w, font: f.b },
    { t: num(packed.total.netKg), x: ic[6].x, w: ic[6].w, font: f.b },
    { t: num(packed.total.grossKg), x: ic[7].x, w: ic[7].w, font: f.b }, { t: num(shipped?.total ?? 0), x: ic[8].x, w: ic[8].w, font: f.b },
    { t: num(est.rub), x: ic[10].x, w: ic[10].w, font: f.b }], 8);
  return v.pages();
}

/** The whole package as one PDF, for the file's current check report. */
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
  out.setSubject("Filing package: check report, declaration values and attached documents");
  out.setCreationDate(when); out.setModificationDate(when);
  return { bytes: await finish(out, seal, when, "Sila made this filing package from the documents on the file"), pages: total, report };
}
