import { PDFDocument } from "pdf-lib";
import { type BriefFigures, monthName, PROBLEMS, type Problem, SIGNALS, type SignalKind } from "@core/brief";
import { COUNTRY, POSTS, STAGE } from "@core/catalog";
import { HOME } from "@core/home";
import type { Stage, State } from "@core/types";
import { fmtMoney } from "../../../web/src/lib/format";
import { countOf, msg } from "@core/msg";
import { PDF_UI } from "@core/pdf-ui";
import { BRIEF_UI } from "@core/customs-ui";
import { A4, fontsOf, M, MUTED, said, say, stamp, writer } from "./kit";
import { finish, type Seal } from "./seal";

// A post's integrity brief for a month as one PDF, made by Sila on the server at the start of the next month and kept
// with its fingerprint (`recordBrief`): the month's figures for the head of the post. Counts and classes only: no
// file, company or value from the files leaves them in the brief (research/07: the head's brief is aggregates).

/** How far ahead of arrival the files were shared, on average: a file shared after its goods arrived counts below zero,
 * said as days after arrival, never "-1 days". */
export const sharedAhead = (n: number) => (n ? said(msg("pdf.sharedAhead", { when: { key: n > 0 ? "before" : "after" }, days: { n: Math.abs(n) } })) : say(PDF_UI.onArrivalDay));
const filesSaid = (n: number) => say(countOf("file", n));

export async function briefPdf(st: State, o: { id: string; post: string; month: string; figures: BriefFigures; at: Date }, publicUrl: string, seal: Seal | null = null) {
  const { id, post, month, figures: g, at } = o;
  const out = await PDFDocument.create({ updateMetadata: false });
  const f = await fontsOf(out);
  const w = writer(out, f);
  const where = POSTS[post] ? say(POSTS[post].customs) : post, monthSaid = monthName(month, HOME.language);
  const pct = (n: number, of: number) => (of ? ` (${Math.round((n / of) * 100)}%)` : "");
  const table = (rows: [string, string][]) => { for (const [l, v] of rows) w.row([{ t: l, x: M, w: 300 }, { t: v, x: M + 310, w: A4.w - 2 * M - 310 }], 9); };

  w.text("Sila", { size: 11, font: f.b, color: MUTED });
  w.text(said(msg("pdf.briefTitle", { month: { text: { en: monthSaid } } })), { size: 17, font: f.b, gap: 2 });
  w.text(`${where} · ${id}`, { size: 10, color: MUTED, gap: 4 });
  w.rule();
  const facts: [string, string][] = [
    [say(PDF_UI.filesShared), String(g.files)],
    [say(PDF_UI.reviewedBeforeArrival), `${g.reviewed}${pct(g.reviewed, g.files)}`],
    [say(PDF_UI.sharedOnAverage), sharedAhead(g.noticeDays)],
    [say(BRIEF_UI.problemsTheChecksFound), String(g.caught)],
    [say(BRIEF_UI.dutyAtStake), g.stake ? said(msg("pdf.stakeOn", { stake: { code: fmtMoney(g.stake, HOME.currency.code, HOME.language) }, files: { n: g.staked } })) : say(PDF_UI.noneFound)],
    [say(PDF_UI.invoicesSignedVerified), g.invoices ? said(msg("fileWords.partyLinkWords.2", { n: { code: String(g.signedByVerified) }, same: { code: String(g.invoices) } })) : say(PDF_UI.noInvoices)],
    ...(g.onHold.length ? [[say(PDF_UI.exportersOnHold), g.onHold.map((x) => (st.orgs[x] ? say(st.orgs[x].short) : x)).join(", ")]] as [string, string][] : []),
  ];
  for (const [l, v] of facts) w.row([{ t: l, x: M, w: 200, color: MUTED }, { t: v, x: M + 210, w: A4.w - 2 * M - 210 }], 9.5);

  const counted = <K extends string>(names: Record<K, { en: string; ru?: string }>, n: Record<K, number>) =>
    (Object.keys(names) as K[]).filter((k) => (n[k] ?? 0) > 0).sort((a, c) => n[c] - n[a]).map((k) => [say(names[k]), filesSaid(n[k])] as [string, string]);
  w.space(8);
  w.text(say(BRIEF_UI.problemsByType), { size: 12, font: f.b, gap: 2 });
  const problems = counted<Problem>(PROBLEMS, g.problems as Record<Problem, number>);
  if (problems.length) table(problems); else w.text(say(PDF_UI.noProblems), { color: MUTED });
  w.space(8);
  w.text(say(PDF_UI.signals), { size: 12, font: f.b, gap: 2 });
  const signals = counted<SignalKind>(SIGNALS, g.signals as Record<SignalKind, number>);
  if (signals.length) table(signals); else w.text(say(PDF_UI.noSignals), { color: MUTED });
  if (g.origins.length) {
    w.space(8);
    w.text(say(PDF_UI.whereGoodsFrom), { size: 12, font: f.b, gap: 2 });
    table(g.origins.map(([cc, n]) => [COUNTRY[cc] ? say(COUNTRY[cc]) : cc, `${filesSaid(n)}${pct(n, g.files)}`]));
  }
  w.space(8);
  w.text(say(PDF_UI.whereFilesStand), { size: 12, font: f.b, gap: 2 });
  table(Object.entries(g.stages).filter(([, n]) => n > 0).map(([k, n]) => [STAGE[k as Stage] ? say(STAGE[k as Stage].label) : k, filesSaid(n)]));

  w.rule(8);
  w.text(said(msg("pdf.briefFoot", { post: { text: { en: where } }, month: { text: { en: monthSaid } }, day: { date: at.toISOString() }, url: { code: `${publicUrl}/verify/` } })), { size: 7.5, color: MUTED });
  const pages = stamp(out, f, id);
  out.setTitle(`${id} · ${say(BRIEF_UI.integrityBrief)}, ${where}, ${monthSaid}`); out.setAuthor("Sila"); out.setCreator("Sila"); out.setProducer("Sila");
  out.setSubject(say(BRIEF_UI.integrityBrief)); out.setLanguage(HOME.locale[HOME.language]); out.setCreationDate(at); out.setModificationDate(at);
  return { bytes: await finish(out, seal, at, say(PDF_UI.briefReason)), pages };
}
