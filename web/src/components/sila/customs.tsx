"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, CircleAlert, CircleCheck, CircleDashed, CircleX, FileSearch, FileText, Scale, ShieldAlert, ShieldCheck } from "lucide-react";
import { fmtAmount, fmtDate, fmtMoney, fmtNum, fmtPct } from "@/lib/format";
import { customsAt, DOC, POSTS, postName } from "@/lib/sila/catalog";
import { customsReview, docOf, land, reviewStands, shippedInvoice } from "@/lib/sila/engine";
import { reviewRecordOf } from "@/lib/sila/declared";
import type { Me } from "@/lib/sila/me";
import { askDocuments, askQuestion } from "@/lib/sila/store";
import {    type ValueFinding } from "@/lib/sila/signals";
import type { Doc, Shipment, State } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { Badge, btn, Card, CardHeader, cx, field, Flag, More, Select } from "../ui";
import { AnswerBy, byOf, rel, relArrival, useNow, useSay, useTx } from "./bits";
import {    declaredGapWords } from "@/lib/sila/customs-words";
import { TariffNote } from "./tariff-codes";
import { exportCard, originCard, packRowCard, valueCard } from "@/lib/sila/customs-card";
import { invoicesCard, type InvoicesCard } from "@/lib/sila/own-cards";
import { DocInline } from "./doc-inline";
import { isOpenForCustoms, sharedAt } from "@/lib/sila/brief";
import { dotted } from "@/lib/sila/tariff";
import { ownDuty, sheetDuty } from "@/lib/sila/filing";
import { Cites } from "./law";
import { customsValue } from "@/lib/sila/value";
import { ValueAndDuty } from "./goods";
import { LIVE } from "@/lib/mode";
import { postCounts, wantPosts } from "@/lib/live/state";

// every customs post, and the posts an officer answers for (customs-card.ts)
export { ALL_POSTS, ownPosts, postOf } from "@/lib/sila/customs-card";
import { ALL_POSTS } from "@/lib/sila/customs-card";
import { CUSTOMS_UI } from "@/lib/sila/customs-ui";
import { unitIn } from "@/lib/i18n";

export { sharedAt };

const LOCATION = "sila:customs-location";
/**
 * The location an officer's desk shows: "all", or one post. It opens on their own post (every post for the pre-arrival
 * desk), and remembers the last one picked on this device.
 */
export function useLocation(me: Me | null | undefined): [string, (post: string) => void] {
  const home = me?.person.post ?? "all";
  const [picked, setPicked] = useState<string | null>(() => {
    try { const v = typeof window === "undefined" ? null : window.localStorage.getItem(LOCATION); return v && (v === "all" || POSTS[v]) ? v : null; } catch { return null; }
  });
  const set = (post: string) => { setPicked(post); try { window.localStorage.setItem(LOCATION, post); } catch { /* the choice lasts for this visit */ } };
  // live, the files of the posts shown are read (the server reads the officer's own post's, unless asked for more)
  const shown = picked ?? home, ready = !!me;
  useEffect(() => { if (LIVE && ready) void wantPosts(shown).catch(() => {}); }, [shown, ready]);
  return [shown, set];
}

/**
 * Where the officer is looking: every post, or one, with how many open files each has (customs' count unless given;
 * live, the server's, which reads the files of the posts shown only: state.ts, wantPosts).
 */
export function LocationPicker({ st, value, onChange, count }: { st: State; value: string; onChange: (post: string) => void; count?: (posts: string[]) => number }) {
  const { L } = useT();
  const say = useSay();
  const server = LIVE ? postCounts() : undefined;
  const n = server ? (posts: string[]) => posts.reduce((k, p) => k + (server[p] ?? 0), 0) : count ?? ((posts: string[]) => sharedAt(st, posts).filter(isOpenForCustoms).length);
  return (
    <label className="flex items-center gap-2 text-[12.5px] text-muted max-sm:w-full">
      <span className="shrink-0">{say(CUSTOMS_UI.location)}</span>
      <Select aria-label={say(CUSTOMS_UI.location)} value={value} onChange={(e) => onChange(e.target.value)} className={cx(field, "w-auto min-w-0 py-2 text-fg max-sm:flex-1")}>
        <option value="all">{say(CUSTOMS_UI.allPosts)} ({n(ALL_POSTS)})</option>
        {ALL_POSTS.map((p) => <option key={p} value={p}>{L(POSTS[p].customs)} ({n([p])})</option>)}
      </Select>
    </label>
  );
}

export { isOpenForCustoms };

/**
 * Each agency whose release the goods need, in a few words for a list: "Rospotrebnadzor: not planned yet", "Rospotrebnadzor: samples for the
 * lab", "Minpromtorg: released". Customs' release follows theirs.
 */
/**
 * A shared file as a row, compact for long lists: what it is and when it lands; who sends it to whom and where; its
 * flag, and a tick once a colleague reviewed it; then the agencies' state, the documents still to come and whether it's
 * declared.
 */
export function PackRow({ s, st, ranked }: { s: Shipment; st: State; ranked?: boolean }) {
  const { L, lang } = useT();
  const say = useSay();
  const now = useNow();
  // its level, first signal and notes: the rules core decides (customs-card.ts packRowCard)
  const m = packRowCard(st, s, now), level = m.level;
  const reviewer = customsReview(s) ? st.people[customsReview(s)!.by] : undefined;
  const exp = st.orgs[s.exporter], imp = st.orgs[s.importer];
  const notes = [...m.agencies.map((x) => L(x)), ...m.docs.map(say)].filter(Boolean);
  return (
    <Link href={`/customs/pack/?id=${s.id}`} className="block px-5 py-3 hover:bg-surface-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="flex min-w-0 items-baseline gap-2"><span className="ltr shrink-0 font-mono text-[12px] text-faint">{s.id}</span><span className="truncate text-[13.5px] font-semibold">{L(s.goods)}</span></span>
        <span className="shrink-0 text-[12.5px] font-medium">{s.eta ? fmtDate(s.eta, lang) : <span className="font-normal text-muted">{say(CUSTOMS_UI.arrivalNotKnown)}</span>}</span>
      </div>
      <div className="mt-0.5 flex items-baseline justify-between gap-3 text-[12px] text-muted">
        <span className="min-w-0 truncate"><Flag cc={exp?.country ?? s.origin.country} /> {L(exp?.short ?? { en: "", ru: "" })} → {L(imp?.short ?? { en: "", ru: "" })} · {L(postName(s.post))}</span>
        {s.eta && <span className="shrink-0">{relArrival(s, lang, now)}</span>}
      </div>
      <div className="mt-1.5 flex min-w-0 items-center gap-2 text-[12px]">
        {/* under its level's heading the row doesn't say the level again */}
        {!ranked && <Badge tone={level === "high" ? "bad" : level === "medium" ? "warn" : level === "low" ? "neutral" : "ok"}>{level === "high" ? say(CUSTOMS_UI.lookClosely) : level === "medium" ? say(CUSTOMS_UI.worthACheck) : level === "low" ? say(CUSTOMS_UI.minorSignals) : say(CUSTOMS_UI.noSignals)}{m.count > 1 ? ` · ${m.count}` : ""}</Badge>}
        {/* reviewed by a colleague: a tick, who and when, so nobody reviews it twice */}
        {customsReview(s) && <><Badge tone={reviewStands(s) ? "ok" : "warn"}><Check className="size-3.5" />{say(reviewStands(s) ? CUSTOMS_UI.reviewed : CUSTOMS_UI.reviewedBeforeChanges)}</Badge>
          <span className="min-w-0 truncate text-faint">{reviewRecordOf(s) ? <span className="ltr font-mono">{reviewRecordOf(s)!.no} · </span> : null}{reviewer ? `${L(reviewer.name)} · ` : ""}{rel(customsReview(s)!.at, lang, now)}</span></>}
        {m.top && <span className="min-w-0 truncate text-muted">{L(m.top.text)}{m.top.stake ? say(m.top.stake) : ""}</span>}
      </div>
      {notes.length > 0 && <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-muted">
        {notes.map((n) => <span key={n}>{n}</span>)}
      </div>}
    </Link>
  );
}

const FOUND_ICON = { ok: CircleCheck, warn: CircleAlert, bad: CircleX, none: CircleDashed } as const;
const FOUND_TONE = { ok: "text-ok", warn: "text-warn", bad: "text-bad", none: "text-faint" } as const;

/** One comparison and what it found, with what it was compared with. */
function Found({ name, f }: { name: string; f: ValueFinding }) {
  const { L } = useT();
  const Icon = FOUND_ICON[f.state];
  return (
    <li className="flex items-start gap-2">
      <Icon className={cx("mt-0.5 size-3.5 shrink-0", FOUND_TONE[f.state])} />
      <span className="min-w-0"><span className="text-fg">{name}</span><span className={cx("block", f.state === "bad" ? "text-bad" : f.state === "warn" ? "text-warn" : "text-muted")}>{L(f.text)}</span></span>
    </li>
  );
}

/**
 * The value, as customs weighs it before arrival (07 §8.2): the customs value and the duty on the documents' figures,
 * then what Sila compared it with, line by line, and what each comparison found (or why there was nothing to compare
 * with); then the officer's own comparison with the value declared in the customs system. Nothing is decided in Sila.
 */
export function ValueCard({ s, st, me, card }: { s: Shipment; st: State; me?: Me; card?: unknown }) {
  const { L, lang } = useT();
  const tx = useTx(), say = useSay();
  const [declared, setDeclared] = useState("");
  const [by, setBy] = useState("");
  // what it holds and says, for this reader: the rules core decides (customs-card.ts valueCard)
  const m = (card as ReturnType<typeof valueCard> | undefined) ?? valueCard(st, s, me?.ws);
  const inv = docOf(st, s, "INV");
  if (m.waiting || !inv) return (
    <Card>
      <CardHeader title={say(CUSTOMS_UI.value)} sub={say(CUSTOMS_UI.waitingForTheExporterS)} />
    </Card>
  );
  const v = customsValue(st, s);
  const review = m.data.review;
  // (of an invoice shipped in parts, the part this file carries is what is declared)
  const total = (shippedInvoice(st, s) ?? inv).total ?? 0;
  const d = Number(declared.replace(/[^\d.]/g, ""));
  const gap = d && total ? Math.round(((total - d) / total) * 1000) / 10 : null;
  const many = (review?.lines.length ?? 0) > 1;
  return (
    <Card>
      <CardHeader title={say(CUSTOMS_UI.value)}
        action={m.stake ? <span className="text-[12.5px] font-medium text-warn">{say(m.stake)}</span> : undefined} />
      {/* duty at stake on the price: customs asks for proof of the price paid (the remittance), which the importer sends */}
      {m.remit && me && (() => {
        // customs' own request, as its questions hold it (the item it opens is the importer's, on a list customs doesn't get)
        const asked = m.remit.asked;
        return <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-5 py-3 text-[12.5px]">{asked ? <span className="text-muted">{say(asked)}</span>
          : <><button onClick={() => askDocuments(me.actor, s.id, [{ type: "REMIT", text: { en: "Proof of the price paid for this invoice: the remittance or the bank's payment advice", ru: "Подтверждение цены, уплаченной по этому инвойсу: платежное поручение или уведомление банка о платеже" } }], byOf(by))} className="font-medium text-accent-text hover:underline">{say(CUSTOMS_UI.askForProofOfThe)}</button>
            <AnswerBy id="remit-by" value={by} onChange={setBy} /></>}</div>;
      })()}
      {/* what the duty comes to on the documents' figures, for the officer to set against the declaration */}
      <div className="border-t border-line px-5 py-3.5 text-[12.5px]"><ValueAndDuty s={s} v={v} est={sheetDuty(st, s)} said={ownDuty(st, s, { L, tx, lang })} /></div>
      {review && (
        <div className="border-t border-line px-5 py-3.5 text-[12.5px]">
          <h3 className="font-medium text-fg">{say(CUSTOMS_UI.whatSilaComparedItWith)}</h3>
          {review.lines.map((x, i) => (
            <div key={i} className="mt-2.5">
              {many && <div className="mb-1 truncate font-medium text-fg">{L(x.line.desc)} <span className="ltr font-mono text-[12px] font-normal text-faint">{x.line.hs}</span></div>}
              <ul className="space-y-1.5">
                <Found name={say(CUSTOMS_UI.russiaSImportPricesFor)} f={x.bench} />
              </ul>
            </div>
          ))}
          <ul className="mt-2.5"><Found name={say(CUSTOMS_UI.theExportDeclaration)} f={review.export} /></ul>
        </div>
      )}
      <div className="border-t border-line bg-surface-2/50 px-5 py-4">
        <label htmlFor="declared" className="flex items-center gap-1.5 text-[12.5px] font-medium text-fg"><Scale className="size-3.5 text-muted" />{say(CUSTOMS_UI.compareWithTheDeclarationIn)}</label>
        {/* Sila isn't connected to the customs system: the officer reads the declared value there and enters it here to compare */}
        <p className="mb-2.5 mt-1 text-[12px] text-muted">
          {say(CUSTOMS_UI.enterTheInvoiceValueDeclared)}
          {m.notDeclared && <span className="text-faint"> {say(CUSTOMS_UI.notDeclaredYet)}</span>}
        </p>
        <div className="flex items-center gap-2">
          <span className="text-[12.5px] text-muted">{inv.currency}</span>
          <input id="declared" value={declared} onChange={(e) => setDeclared(e.target.value)} inputMode="decimal" className={cx(field, "py-2")} placeholder={say(CUSTOMS_UI.declaredValue)} />
        </div>
        {gap !== null && (
          <div className={cx("mt-2.5 flex items-start gap-2 rounded-xl px-3 py-2 text-[12.5px]", gap > 5 ? "bg-bad-soft text-bad" : gap < -5 ? "bg-warn-soft text-warn" : "bg-ok-soft text-ok")}>
            {gap > 5 ? <ShieldAlert className="mt-0.5 size-4 shrink-0" /> : <ShieldCheck className="mt-0.5 size-4 shrink-0" />}
            <span>{say(declaredGapWords(gap))}</span>
          </div>
        )}
      </div>
    </Card>
  );
}

/** The exporter's own signed invoice: its lines, each with its code and duty, and the invoice as signed. Goods from
 * several suppliers: each supplier's invoice on its own, under its exporter and its signer (D259). */
export function InvoiceCompare({ s, st, card }: { s: Shipment; st: State; card?: InvoicesCard }) {
  // (the card as the page model has it: own-cards.ts invoicesCard)
  const c = card ?? invoicesCard(st, s);
  if (!c) return null;
  return <>{c.rows.map((r) => <OneInvoice key={r.data.doc} inv={st.docs[r.data.doc]} row={r} st={st} />)}</>;
}

function OneInvoice({ inv, row, st }: { inv: Doc; row: InvoicesCard["rows"][number]; st: State }) {
  const { L, lang } = useT();
  const say = useSay();
  const [showInv, setShowInv] = useState(false);
  const total = inv.total ?? (inv.lines ?? []).reduce((n, l) => n + (l.value || 0), 0);
  return (
    <Card>
      <CardHeader title={<>{say(row.title)} · <span className="ltr tabular-nums">{fmtMoney(total, inv.currency, lang)}</span></>} sub={<span className="inline-flex flex-wrap items-center gap-1.5">{say(row.signed)}</span>} />
      <div className="divide-y divide-line">
        {(inv.lines ?? []).map((l, i) => (
          <div key={i} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[12.5px]">
            <span className="min-w-0"><span className="block truncate">{L(l.desc)}</span><span className="ltr block text-start font-mono text-[12px] text-faint">{l.hs} · {fmtNum(l.qty, lang)} {unitIn(l.unit, lang)}</span><TariffNote hs={l.hs} /></span>
            <span className="shrink-0 tabular-nums">{fmtAmount(l.value, inv.currency ?? "", lang)}</span>
          </div>
        ))}
      </div>
      <div className="border-t border-line px-5 py-3">
        <button onClick={() => setShowInv(!showInv)} aria-expanded={showInv} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-accent-text">
          <FileText className="size-3.5" />{showInv ? say(CUSTOMS_UI.hideTheInvoice) : say(CUSTOMS_UI.openTheInvoiceAsSigned)}
        </button>
        {showInv && <DocInline id={inv.id} st={st} onClose={() => setShowInv(false)} />}
      </div>
    </Card>
  );
}

/** A key and its value, in a card's list of facts. */
function Fact({ k, children }: { k: string; children: React.ReactNode }) {
  return <div className="flex justify-between gap-4 px-5 py-2.5"><dt className="shrink-0 text-muted">{k}</dt><dd className="min-w-0 text-end">{children}</dd></div>;
}

/**
 * Where the goods are from: each line's origin on the file, the invoice and, where the file has one, the certificate of
 * origin; an invoice that doesn't certify it; the certificate; the route; and, for a duty-free origin (EAEU or Arab), whether the certificate backs it and the duty it waives.
 */
export function OriginCard({ s, st, card }: { s: Shipment; st: State; card?: unknown }) {
  const { L, lang } = useT();
  const say = useSay();
  // what it holds, what it says and how it reads: the rules core decides (customs-card.ts originCard)
  const m = (card as ReturnType<typeof originCard> | undefined) ?? originCard(st, s);
  const { inv, coo, check, claim, file } = m.data, { certified } = m;
  const name = (cc?: string) => (cc ? L(land(cc)) : say(CUSTOMS_UI.notYet));
  return (
    <Card>
      <CardHeader title={say(CUSTOMS_UI.origin)}
        action={m.badge ? <Badge tone={m.badge.tone}>{say(m.badge.words)}</Badge> : undefined} />
      {/* a duty-free claim the file doesn't back says so below, proof by proof */}
      {m.status && <p className={cx("border-t border-line px-5 py-3 text-[12.5px]", check?.state === "fail" ? "text-bad" : check?.state === "warn" ? "text-warn" : "text-muted")}>{check && check.state !== "pending" ? L(m.status) : say(m.status)}</p>}
      <ul className="divide-y divide-line border-t border-line text-[12.5px]">
        {file.map((l, i) => {
          const said = [l.origin, inv?.lines?.[i]?.origin, coo?.lines?.[i]?.origin];
          return (
            <li key={i} className="px-5 py-2.5">
              <span className="block truncate">{L(l.desc)}</span>
              <span className="mt-0.5 flex flex-wrap gap-x-3 text-[12px] text-muted">
                {[say(CUSTOMS_UI.file), say(DOC.INV.short), say(CUSTOMS_UI.certificate)].slice(0, certified ? 3 : 2).map((k, j) => (
                  <span key={k} className={cx(said[j] && said[j] !== l.origin && "font-medium text-bad")}>{k}: {name(said[j])}</span>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
      <dl className="divide-y divide-line border-t border-line text-[12.5px]">
        {/* (an invoice that doesn't give each line's origin is why a certificate is asked) */}
        {m.noLineOrigin && <Fact k={say(DOC.INV.short)}>{say(CUSTOMS_UI.doesnTGiveEachLine)}</Fact>}
        {coo && <Fact k={say(CUSTOMS_UI.certificate)}>{say(m.form)} · <span className="ltr whitespace-nowrap">{coo.number}</span><span className="block text-[12px] text-faint">{L(coo.issuingBody ?? { en: "", ru: "" })}</span></Fact>}
        {m.producer && <Fact k={say(CUSTOMS_UI.producerNamed)}>{L(m.producer.org.short)}<span className="block text-[12px] text-faint">{say(m.producer.activity)}{m.producer.freeZone ? say(m.producer.freeZone) : ""}{m.producer.org.kyb?.checks.registry.ref ? <> · <span className="ltr whitespace-nowrap">{m.producer.org.kyb.checks.registry.ref}</span></> : ""}</span></Fact>}
        {m.shippedFrom && <Fact k={say(CUSTOMS_UI.shippedFrom)}>{L(m.shippedFrom)}{s.origin.place && <> · {L(s.origin.place)}</>}</Fact>}
      </dl>
      {/* the duty-free claim as its rule reads: each proof it needs, where the file stands on it, the duty it waives */}
      {claim && m.claimed && (
        <div className="border-t border-line px-5 py-3.5 text-[12.5px]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-semibold">{say(m.claimed.title)}</span>
            {m.claimed.stake && <span className={cx("font-medium", claim.state === "pass" ? "text-muted" : claim.state === "fail" ? "text-bad" : "text-warn")}>{say(m.claimed.stake)}</span>}
          </div>
          <Cites cs={claim.rule} />
          <ul className="mt-2 space-y-1.5">
            {claim.proofs.map((p) => (
              <li key={p.key} className="flex items-start gap-2">
                {p.state === "ok" ? <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-ok" /> : p.state === "fails" ? <CircleX className="mt-0.5 size-3.5 shrink-0 text-bad" /> : <CircleDashed className="mt-0.5 size-3.5 shrink-0 text-warn" />}
                <span className="min-w-0"><span className="text-fg">{L(p.need)}</span>{p.detail && <span className={cx("block", p.state === "fails" ? "text-bad" : p.state === "ok" ? "text-muted" : "text-warn")}>{L(p.detail)}</span>}<Cites cs={p.cite} className="block" /></span>
              </li>
            ))}
          </ul>
          {m.claimed.ifFails && (
            <More show={say(CUSTOMS_UI.theDutyIfTheClaim)} hide={say(CUSTOMS_UI.hide)} className="mt-2">
              <ul className="mt-1 space-y-0.5 text-muted">{claim.goods.map((g, i) => <li key={i} className="flex justify-between gap-3"><span className="min-w-0 truncate">{L(g.l.desc)} <span className="ltr font-mono text-[12px]">{dotted(g.l.hs)}</span></span><span className="ltr shrink-0 tabular-nums">{fmtNum(Math.round(g.value), lang)} × {fmtPct(g.rate, lang)} = {fmtNum(Math.round(g.rub), lang)}</span></li>)}</ul>
            </More>
          )}
          <p className="mt-2 text-[12px] text-faint">{say(CUSTOMS_UI.customsDecidesTheClaimOn)}</p>
        </div>
      )}
    </Card>
  );
}

/**
 * The exporting country's export declaration against the invoice, product by product. Customs can ask the exporter
 * for it; the question lands on the exporter's checklist.
 */
export function ExportCard({ s, st, me, card }: { s: Shipment; st: State; me?: Me; card?: unknown }) {
  const { L, lang } = useT();
  const say = useSay();
  // what it holds, what it says and what customs may ask: the rules core decides (customs-card.ts exportCard)
  const m = (card as ReturnType<typeof exportCard> | undefined) ?? exportCard(st, s, me?.ws), g = m.data.gaps;
  const ask = () => me && m.ask && askQuestion(me.actor, s.id, m.ask, "EXPORTDECL");
  if (!g) return (
    <Card>
      <CardHeader title={say(DOC.EXPORTDECL.name)} sub={m.sub && say(m.sub)}
        action={m.ask ? <button onClick={ask} className={cx(btn.secondary, "shrink-0 whitespace-nowrap")}><FileSearch className="size-4" />{say(CUSTOMS_UI.askTheImporterForIt)}</button> : undefined} />
    </Card>
  );
  const money = (v: number, cur?: string) => fmtMoney(Math.round(v), cur ?? s.currency, lang);
  return (
    <Card>
      <CardHeader title={<>{say(DOC.EXPORTDECL.name)} · <span className="ltr whitespace-nowrap">{g.doc.number}</span></>} sub={<>{L(g.doc.issuingBody ?? { en: "", ru: "" })} · {fmtDate(g.doc.date, lang)}</>}
        action={m.badge ? <Badge tone={m.badge.tone}>{say(m.badge.words)}</Badge> : undefined} />
      <ul className="divide-y divide-line border-t border-line text-[12.5px]">
        {m.lines.map(({ data: { x }, under, stake }) => {
          return (
            <li key={x.hs} className="px-5 py-2.5">
              <span className="block truncate">{L(x.desc)} <span className="ltr font-mono text-[12px] text-faint">{x.hs}</span></span>
              <span className="mt-0.5 flex flex-wrap gap-x-3 text-[12px] text-muted">
                <span>{say(CUSTOMS_UI.export)}: {fmtNum(x.exportQty, lang)} {unitIn(x.unit, lang)} · <span className="ltr">{money(x.exportValue, g.doc.currency)}</span></span>
                <span className={cx(under && "font-medium text-bad")}>{say(DOC.INV.short)}: {fmtNum(x.invoiceQty, lang)} {unitIn(x.unit, lang)} · <span className="ltr">{money(x.invoiceValue, g.inv.currency)}</span></span>
                {stake && <span className="font-medium text-warn">{say(stake)}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
