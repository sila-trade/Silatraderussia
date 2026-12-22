"use client";
import { checksCard } from "@/lib/sila/goods-card";
import { atCustoms, canConfirmPriceChange, canReturn } from "@/lib/sila/policy";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CircleCheck, CircleDashed, CircleX, FileText, MessageSquareText, TriangleAlert, ChevronDown } from "lucide-react";
import { fmtDate, fmtMoney } from "@/lib/format";
import { CHECK_STATE, docNamed, docOn, STAGE, stageName } from "@/lib/sila/catalog";
import { asksCorrected, docOf, reusedOn, CHECK } from "@/lib/sila/engine";
import { fileStage } from "@/lib/sila/view";
import type { Me } from "@/lib/sila/me";
import { askDocuments, confirmPriceChange, returnItem } from "@/lib/sila/store";
import { checkLaw } from "@/lib/sila/check-law";
import type { Check, CheckState, Shipment, State } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { Card, cx, Flag } from "../ui";
import { AnswerBy, byOf, OrgLine, useSay } from "./bits";
import { askCorrectedWords } from "@/lib/sila/goods-words";
import { DocInline } from "./doc-inline";
import { Cites } from "./law";
import { CHECKS_UI } from "@/lib/sila/broker-ui";
import { docIn, fromQuestion, rowChecked, rowDocId, rowReason, sentBack } from "@/lib/sila/rows";

const ICON: Record<CheckState, typeof CircleCheck> = { pass: CircleCheck, warn: TriangleAlert, fail: CircleX, pending: CircleDashed };
const TONE: Record<CheckState, string> = { pass: "text-ok", warn: "text-warn", fail: "text-bad", pending: "text-faint" };


/** The checks run on every document of the file, each with its rule, the evidence and, when it fails, where it stands. */
export function Checks({ s: file, st, me, card }: { s: Shipment; st?: State; me?: Me; onView?: (docId: string) => void; card?: unknown }) {
  const { L } = useT();
  const say = useSay();
  // which checks this reader sees and what the card says of them: the rules core decides (goods-card.ts checksCard)
  const m = (card as ReturnType<typeof checksCard> | undefined) ?? checksCard(file, me?.ws), s = { ...file, checks: m.data.checks };
  const { fails, warns, waiting } = m;
  // the documents a check compared open in place, under it
  const [open, setOpen] = useState<string | null>(null);
  // only what needs attention is listed (failed, to note); the checks that passed or wait for documents open on demand,
  // their count already in the line under the title
  const [showAll, setShowAll] = useState(false);
  const ordered = m.data.checks, { issues, rest } = m;
  const shown = showAll ? ordered : ordered.slice(0, issues);
  return (
    <Card>
      <div className="border-b border-line px-5 py-3.5">
        <h2 className="text-[15px] font-semibold">{say(CHECKS_UI.checks)}<span className="ms-2 font-normal tabular-nums text-faint">{s.checks.length}</span></h2>
        <p className={cx("mt-0.5 text-[12.5px] font-medium", fails ? "text-bad" : warns ? "text-warn" : waiting ? "text-muted" : "text-ok")}>
          {say(m.count)}
        </p>
      </div>
      <ul className="divide-y divide-line">
        {shown.map((c) => {
          const Icon = ICON[c.state];
          const flagged = c.state === "fail" || c.state === "warn";
          return (
            <li key={c.key} className="flex items-start gap-3 px-5 py-3.5">
              <Icon className={cx("mt-0.5 size-[18px] shrink-0", TONE[c.state])} strokeWidth={1.8} />
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium"><span className="sr-only">{L(CHECK_STATE[c.state].label)}: </span>{L(c.label)}</div>
                <p className={cx("mt-0.5 whitespace-pre-line text-[12.5px] leading-relaxed", c.state === "fail" ? "text-bad" : c.state === "warn" ? "text-warn" : "text-muted")}>{L(c.detail)}</p>
                {flagged && st && <Explain c={c} s={s} st={st} me={me} />}
                {st && c.docs.some((d) => st.docs[d]) && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {c.docs.filter((d) => st.docs[d]).map((d) => (
                      <button key={d} onClick={() => setOpen(open === `${c.key}:${d}` ? null : `${c.key}:${d}`)} aria-expanded={open === `${c.key}:${d}`}
                        className={cx("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[12px] font-medium transition", open === `${c.key}:${d}` ? "border-sea-300 bg-ice-100 text-fg" : "border-line bg-surface text-muted hover:text-fg")}>
                        <FileText className="size-3.5" />{L(docNamed(s, st.docs[d], "short"))}
                      </button>
                    ))}
                  </div>
                )}
                {st && c.docs.map((d) => open === `${c.key}:${d}` && <DocInline key={d} id={d} st={st} onClose={() => setOpen(null)} />)}
              </div>
            </li>
          );
        })}
        {rest > 0 && (
          <li>
            <button onClick={() => setShowAll(!showAll)} aria-expanded={showAll} className="flex w-full items-center gap-2 px-5 py-3 text-start text-[12.5px] font-medium text-accent-text hover:bg-surface-2">
              <ChevronDown className={cx("size-4 transition", showAll && "rotate-180")} />
              {showAll ? say(CHECKS_UI.hideTheOtherChecks)
                : say(m.more)}
            </button>
          </li>
        )}
      </ul>
    </Card>
  );
}

/** Under a failed or flagged check: the rule, the evidence (for reused papers, the two files), where it stands, and what to do. */
function Explain({ c, s, st, me }: { c: Check; s: Shipment; st: State; me?: Me }) {
  const { L } = useT();
  const say = useSay();
  // who has to act: the checklist items this check sent back
  const owners = [...new Set(s.checklist.filter((i) => sentBack(i) && (rowReason(i)?.en === c.detail.en || (docIn(i) && c.why?.[rowDocId(i)!]?.en === rowReason(i)?.en))).map((i) => i.owner))];
  const other = c.key === CHECK.duplicate ? reusedOn(st, s)[0]?.other : undefined;
  const returned = c.state === "fail" && owners.length > 0;
  const [by, setBy] = useState("");
  // the documents the check is on: customs asks for a corrected one, which the importer sends or passes on; not one
  // already back with its sender for correction (the status says so), nor the export declaration, which the exporting
  // country's customs recorded on departure and no one corrects on request
  const askable = c.state === "fail" ? [...new Set(c.docs.map((d) => st.docs[d]?.type).filter((t): t is NonNullable<typeof t> => !!t))]
    .filter((t) => t !== "EXPORTDECL" && !s.checklist.some((i) => i.type === t && (sentBack(i) || (fromQuestion(i) && !rowChecked(i) && !docIn(i))))) : [];
  const law = checkLaw(c.key);
  return (
    <div className={cx("mt-3 overflow-hidden rounded-xl border bg-white/70 text-[12.5px]", c.state === "fail" ? "border-bad/20" : "border-warn/25")}>
      {other && <OtherFile s={s} other={other} st={st} me={me} />}
      <dl className="divide-y divide-line">
        {/* the rule the check applies, and the law it rests on (check-law.ts) */}
        {law && <Fact k={say(CHECKS_UI.rule)}>{L(law.rule)} {law.cite.length > 0 && <Cites cs={law.cite} />}{law.practice && <span className="block text-muted">{say(CHECKS_UI.practice)}{L(law.practice)}</span>}</Fact>}
        {(returned || c.key === CHECK.issuer) && (
          <Fact k={say(CHECKS_UI.status)}>
            {returned
              ? <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 text-fg">{say(CHECKS_UI.returnedForCorrectionTo)} {owners.map((o, i) => <span key={o} className="inline-flex min-w-0 max-w-full items-center gap-1">{i > 0 && <span className="text-faint">·</span>}<OrgLine org={st.orgs[o]} className="font-medium" /></span>)}</span>
              : <span className="text-fg">{say(CHECKS_UI.senderVerificationInProgress)}</span>}
          </Fact>
        )}
      </dl>
      {/* the invoice's prices differ from the proforma's: the importer asks its supplier for a corrected invoice, or says the
          change was agreed (engine.ts proformaCheck; never a hold) */}
      {c.key === CHECK.proforma && me && canConfirmPriceChange(st, s, me.actor) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line px-3.5 py-2.5">
          {s.checklist.filter((i) => docIn(i) && c.docs.includes(rowDocId(i)!) && canReturn(st, me.actor, s, i)).map((i) => (
            <button key={i.key} onClick={() => returnItem(me.actor, s.id, i.key, c.detail)} className="inline-flex items-center gap-1.5 font-medium text-accent-text hover:underline"><FileText className="size-3.5" />{say(askCorrectedWords(i.part ? i.label : docOn(s, i.type)))}</button>
          ))}
          <button onClick={() => confirmPriceChange(me.actor, s.id)} className="inline-flex items-center gap-1.5 font-medium text-accent-text hover:underline"><CircleCheck className="size-3.5" />{say(CHECKS_UI.theChangeWasAgreed)}</button>
        </div>
      )}
      {/* a code, or an invoice's origin, that differs from the file's: flagged, nothing sent back on its own; the importer
          or its broker asks for a corrected one when the document is wrong, or corrects the file when it is right (the
          owner, 8 November; engine.ts asksCorrected) */}
      {asksCorrected(st, c) && me && me.ws !== "customs" && s.checklist.some((i) => docIn(i) && c.docs.includes(rowDocId(i)!) && canReturn(st, me.actor, s, i)) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line px-3.5 py-2.5">
          {s.checklist.filter((i) => docIn(i) && c.docs.includes(rowDocId(i)!) && canReturn(st, me.actor, s, i)).map((i) => (
            <button key={i.key} onClick={() => returnItem(me.actor, s.id, i.key, c.detail)} className="inline-flex items-center gap-1.5 font-medium text-accent-text hover:underline"><FileText className="size-3.5" />{say(askCorrectedWords(i.part ? i.label : docOn(s, i.type)))}</button>
          ))}
        </div>
      )}
      {me?.ws === "customs" && (
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line px-3.5 py-2.5">
          {askable.map((t) => <button key={t} onClick={() => askDocuments(me.actor, s.id, [{ type: t, text: c.detail }], byOf(by))} className="inline-flex items-center gap-1.5 font-medium text-accent-text hover:underline"><FileText className="size-3.5" />{say(askCorrectedWords(docOn(s, t)))}</button>)}
          <a href="#questions" className="inline-flex items-center gap-1.5 font-medium text-accent-text hover:underline"><MessageSquareText className="size-3.5" />{say(CHECKS_UI.askTheBroker)}</a>
          {askable.length > 0 && <AnswerBy id={`by-${c.key}`} value={by} onChange={setBy} />}
        </div>
      )}
    </div>
  );
}

function Fact({ k, children }: { k: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 px-3.5 py-2.5">
      <dt className="text-muted">{k}</dt>
      <dd className="leading-relaxed text-fg">{children}</dd>
    </div>
  );
}

/** Where the viewer could open a file, if they may see it at all (need to know: a party to it, or customs once it's sent in). */
function hrefFor(o: Shipment, me?: Me) {
  if (!me) return undefined;
  if (me.ws === "customs") return atCustoms(o) ? `/customs/pack/?id=${o.id}` : undefined;
  if (me.ws === "broker") return o.broker === me.org.id ? `/broker/file/?id=${o.id}` : undefined;
  if (me.ws === "trade") return [o.importer, o.exporter, o.forwarder].includes(me.org.id) ? `/trade/shipment/?id=${o.id}` : undefined;
  return undefined;
}

/** The earlier file that carries the same papers, side by side with this one. */
function OtherFile({ s, other, st, me }: { s: Shipment; other: Shipment; st: State; me?: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  const href = hrefFor(other, me);
  if (!href) return <p className="border-b border-line bg-bad-soft/40 px-3.5 py-2.5 text-fg">{say(CHECKS_UI.alsoOnFile)} <span className="ltr font-mono font-medium">{other.id}</span> <span className="text-muted">· {say(CHECKS_UI.notSentToYou)}</span></p>;
  const a = docOf(st, s, "INV"), o = docOf(st, other, "INV");
  // narrow columns: names and stages wrap instead of running into each other
  const stageText = (x: Shipment) => { const k = STAGE[fileStage(st, x)]; return <span className={cx("font-medium", k.tone === "bad" ? "text-bad" : k.tone === "ok" ? "text-ok" : k.tone === "warn" ? "text-warn" : k.tone === "mark" ? "text-mark" : k.tone === "info" ? "text-info" : "text-muted")}>{L(stageName(x, fileStage(st, x)))}</span>; };
  const org = (id: string) => { const x = st.orgs[id]; return x ? <span className="inline-flex items-start gap-1.5"><Flag cc={x.country} /><span>{L(x.short)}</span></span> : "—"; };
  const rows: [React.ReactNode, React.ReactNode, React.ReactNode][] = [
    [say(CHECKS_UI.goods), L(s.goods), L(other.goods)],
    [say(CHECKS_UI.exporter), org(s.exporter), org(other.exporter)],
    [say(CHECKS_UI.importer), org(s.importer), org(other.importer)],
    [say(CHECKS_UI.invoiceTotal), a ? fmtMoney(a.total ?? 0, a.currency, lang) : "—", o ? fmtMoney(o.total ?? 0, o.currency, lang) : "—"],
    [say(CHECKS_UI.submitted), a ? fmtDate(a.at, lang) : "—", o ? fmtDate(o.at, lang) : "—"],
    [say(CHECKS_UI.stage), stageText(s), stageText(other)],
  ];
  return (
    <div className="border-b border-line bg-bad-soft/30 px-3.5 py-3">
      <div className="font-semibold text-fg">{say(CHECKS_UI.alsoOnFile)} <Link href={href} className="ltr inline-flex items-center gap-1 font-mono text-accent-text hover:underline">{other.id}<ArrowUpRight className="size-3.5" /></Link></div>
      <table className="mt-2 w-full table-fixed text-start">
        <thead><tr className="text-faint"><th className="w-[30%] py-1 pe-2 text-start font-medium" /><th className="ltr py-1 pe-2 text-start font-mono font-medium">{s.id}</th><th className="ltr py-1 text-start font-mono font-medium">{other.id}</th></tr></thead>
        <tbody>
          {rows.map(([k, x, y], i) => (
            <tr key={i} className="border-t border-line/70 align-top">
              <td className="py-1.5 pe-2 text-muted">{k}</td>
              <td className="min-w-0 break-words py-1.5 pe-2 text-fg">{x}</td>
              <td className="min-w-0 break-words py-1.5 text-fg">{y}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
