"use client";
import Link from "next/link";
import { craftField } from "@/lib/sila/mode-words";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, CircleAlert, Copy, FileDown, PackageCheck, ShieldCheck, X } from "lucide-react";
import { fmtDate, fmtMoney, fmtNum, fmtPrice, short } from "@/lib/format";
import { type Bi, initialsOf, kgIn, listIn, unitIn } from "@/lib/i18n";
import { CARRIAGE_TYPES, COUNTRY, docOn, POSTS } from "@/lib/sila/catalog";
import type { Me } from "@/lib/sila/me";
import { leavesFrom, statesOrigin } from "@/lib/sila/engine";
import { LIVE } from "@/lib/mode";
import { AGENT, askAmendment, askSurrender, endBlAmendment, eblToPaper, surrenderElsewhere, surrenderEbl } from "@/lib/sila/store";
import {  entitledHolder, surrenderee } from "@/lib/sila/parties";
import { asksBillAmendment, canSendEblAway, canWithdrawBlAmendment, takesDelivery, holdsEbl } from "@/lib/sila/policy";
import type { Doc,   State } from "@/lib/sila/types";
import { SignDrawer } from "../sign-drawer";
import { useT } from "../i18n-provider";
import { btn, cx, field, Layer, useFocusTrap } from "../ui";
import { useSay } from "./bits";
import { SendDoc } from "./send-doc";
import { docDetailsWords, mandateForWords, originWords, verifyAtWords, versionWords, weightsWords } from "@/lib/sila/doc-words";
import { consigneeBox, eblElsewhereWords, eblHolderWords, eblStepWords, eblTitleWords } from "@/lib/sila/ebl-words";
import { verifyHost } from "../verify-host";
import { OpenFile } from "../live/file";
import { Original } from "../live/original";
import { download } from "@/lib/live/api";
import { SendElsewhere, usePlatforms } from "./send-elsewhere";
import { TermHelp } from "./explain";
import { TitlePass } from "./title-pass";
import { SurrenderAnswer } from "./surrender";
import { PAPER_UI } from "@/lib/sila/doc-ui";
import { UI } from "@/lib/sila/ui-words";
import { billAmendAsked, billAmendingDoc, eblOf, isActiveEbl, isEbl, isSilaBill, surrenderAsk } from "@/lib/sila/bills";


function Seal({ text, initials }: { text: string; initials: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ring = `${text.toUpperCase().slice(0, 34)} · 2026 · `;
  return (
    <svg viewBox="0 0 120 120" className="size-[92px] -rotate-12 text-sea-600/75" aria-hidden>
      <defs><path id={`seal${id}`} d="M60,60 m-43,0 a43,43 0 1,1 86,0 a43,43 0 1,1 -86,0" /></defs>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="60" cy="60" r="51" fill="none" stroke="currentColor" strokeWidth="0.7" />
      <circle cx="60" cy="60" r="33" fill="none" stroke="currentColor" strokeWidth="1" />
      <text fill="currentColor" fontSize="7.6" fontWeight="600" letterSpacing="1.2" style={{ fontFamily: "var(--font-sans)" }}><textPath href={`#seal${id}`}>{ring}</textPath></text>
      <text x="60" y="66" textAnchor="middle" fill="currentColor" fontSize="18" fontWeight="600" style={{ fontFamily: "var(--font-sans)" }}>{initials}</text>
    </svg>
  );
}

function Box({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cx("min-w-0 border-b border-e border-line-strong px-4 py-3", className)}>
      <div className="subhead">{label}</div>
      <div className="mt-1.5 text-[12.5px] leading-snug text-fg">{children}</div>
    </div>
  );
}

/** The paper rendition of a submitted document: what Sila read, laid out like the original. */
export function Paper({ doc, st }: { doc: Doc; st: State }) {
  const { L, lang } = useT();
  const issuer = st.orgs[doc.issuer];
  const ship = doc.shipment ? st.shipments.find((s) => s.id === doc.shipment) : undefined;
  const imp = ship ? st.orgs[ship.importer] : undefined;
  const signer = st.people[doc.person];
  // a company's paper an authority issued (its register entry, the customs representatives' register, its signatory's
  // appointment): drawn with that authority's head, seal and official, never the holder's (demo for brokers, 1 December)
  const byAuthority = doc.source === "papers" && !!doc.issuingBody && L(doc.issuingBody) !== L(issuer?.name ?? { en: "", ru: "" });
  const head = byAuthority ? { name: doc.issuingBody!, short: doc.issuingBody! } : { name: issuer?.name, short: issuer?.short };
  const initials = initialsOf(L(head.short ?? { en: "S", ru: "S" }));
  const lines = doc.lines ?? [];
  const isGoods = doc.type === "INV" || doc.type === "PL" || doc.type === "COO";
  // the countries the invoice's lines state as the goods' origin
  const said = [...new Set((doc.lines ?? []).map((l) => l.origin).filter((cc): cc is string => !!cc))];
  const isTransport = CARRIAGE_TYPES.includes(doc.type);
  // (the leg its carrier box names, from what the document states: a multimodal bill names its vessel)
  const leg = doc.vessel ? "sea" : doc.flight ? "air" : doc.plate ? "land" : doc.type === "CIM" ? "rail" : ship?.mode;
  /** an eBL that came from another platform: its issuer signed there, not in Sila */
  const elsewhere = !!eblOf(doc)?.dcsa?.td && !isSilaBill(ship, doc.id);
  const n = (x: number) => fmtNum(x, lang), say = useSay(), dw = docDetailsWords(st, doc, elsewhere);
  // packages and weights, each figure kept on one line when they wrap
  const weights = (pk: number, net: number, gross: number) => weightsWords(pk, net, gross).map(say)
    .map((x, i) => <span key={i} className="whitespace-nowrap">{i > 0 && "· "}{x}</span>);

  return (
    <div className="@container relative mx-auto w-full max-w-[760px] bg-white text-fg shadow-[0_30px_80px_-30px_rgb(6_18_42/0.45)]">
      <div className="h-1 bg-navy-700" />
      <div className="flex flex-wrap items-start justify-between gap-4 px-4 pb-5 pt-6 @xl:px-7">
        <div className="min-w-0">
          <div className="text-[15px] font-semibold">{L(head.name ?? { en: "—", ru: "—" })}</div>
          {!byAuthority && <div className="mt-0.5 text-[12px] text-muted">{L(issuer?.city ?? { en: "", ru: "" })}</div>}
          {!byAuthority && doc.issuingBody && L(doc.issuingBody) !== L(issuer?.name ?? { en: "", ru: "" }) && <div className="mt-1 text-[11.5px] text-muted">{L(doc.issuingBody)}</div>}
        </div>
        <div className="text-end">
          <div className="title text-[20px] text-navy-800">{L(docOn(ship, doc.type))}</div>
          <div className="ltr mt-2 font-mono text-[12px] text-muted">{doc.number}</div>
          <div className="mt-0.5 text-[11.5px] text-faint">{fmtDate(doc.date, lang)}{doc.version > 1 ? ` · ${L(versionWords(doc.version))}` : ""}</div>
        </div>
      </div>

      <div className="mx-4 grid grid-cols-1 border-s border-t border-line-strong @md:grid-cols-2 @xl:mx-7">
        {isGoods && <>
          <Box label={say(PAPER_UI.exporterSeller)}>{L(st.orgs[ship?.exporter ?? doc.issuer]?.name ?? { en: "—", ru: "—" })}</Box>
          <Box label={say(PAPER_UI.consigneeBuyer)}>{L(imp?.name ?? { en: "—", ru: "—" })}</Box>
          {/* the origin as the invoice states it: on each line, it stands for the certificate of origin
              (ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23) */}
          {doc.type === "INV" && lines.length > 0 && <Box label={say(PAPER_UI.origin)}>{said.length ? listIn(said.map((cc) => L(COUNTRY[cc] ?? { en: cc })), lang, { and: false }) : say(PAPER_UI.notStated)}{said.length > 0 && !statesOrigin(doc) && <div className="text-[11.5px] text-muted">{say(PAPER_UI.notOnEveryLine)}</div>}</Box>}
          {doc.type === "INV" && <>{/* (an invoice that states no delivery terms says so: it read "Terms: USD", the currency alone; audit of 15 November) */}<Box label={say(PAPER_UI.terms)}>{[doc.incoterm || say(PAPER_UI.notStated), doc.currency].filter(Boolean).join(" · ")}</Box><Box label={say(PAPER_UI.transport)}>{ship ? <>{L(leavesFrom(ship))} <span className="inline-block">→</span> {L(POSTS[ship.post].name)}</> : "—"}</Box></>}
          {doc.type === "COO" && <><Box label={say(PAPER_UI.countryOfOrigin)}>{ship ? L(COUNTRY[ship.origin.country] ?? { en: ship.origin.country }) : "—"}</Box>
            {doc.legalised !== undefined && <Box label={say(PAPER_UI.legalisation)}>{doc.legalised ? say(PAPER_UI.stampsPresent) : <span className="text-bad">{say(PAPER_UI.legalisationStampMissing)}</span>}</Box>}</>}
          {doc.type === "PL" && <><Box label={say(PAPER_UI.invoiceReference)}><span className="ltr font-mono">{ship?.refs.invoice}</span></Box><Box label={say(PAPER_UI.packagesGross)}>{doc.packages !== undefined ? n(doc.packages) : "—"} · {doc.grossKg !== undefined ? kgIn(n(doc.grossKg), lang) : "—"}</Box></>}
        </>}
        {isTransport && <>
          <Box label={say(PAPER_UI.shipper)}>{eblOf(doc)?.dcsa?.shipper ?? L(st.orgs[ship?.exporter ?? doc.issuer]?.name ?? { en: "—", ru: "—" })}</Box>
          <Box label={say(PAPER_UI.consignee)}>{L(consigneeBox(st, doc) ?? { en: "—", ru: "—" })}</Box>
          <Box label={say(craftField(leg))}><span className="ltr">{doc.vessel ?? doc.flight ?? doc.plate ?? "—"}</span></Box>
          <Box label={say(PAPER_UI.fromTo)}>{L(doc.pol ?? { en: "—", ru: "—" })} <span className="inline-block">→</span> {ship ? L(POSTS[ship.post].name) : "—"}</Box>
          {doc.onBoard && <Box label={say(PAPER_UI.shippedOnBoard)}>{fmtDate(doc.onBoard, lang)}</Box>}
          {doc.container && <Box label={say(PAPER_UI.containers)} className="@md:col-span-2"><span className="ltr font-mono text-[12px]">{doc.container}</span></Box>}
          {/* (what the document doesn't state shows as not stated, never as 0: audit 15 November, N11) */}
          <Box label={say(PAPER_UI.packages)}>{doc.packages !== undefined ? n(doc.packages) : "—"}</Box>
          <Box label={say(PAPER_UI.grossWeight)}>{doc.grossKg !== undefined ? kgIn(n(doc.grossKg), lang) : "—"}</Box>
        </>}
        {!isGoods && !isTransport && <>
          <Box label={say(PAPER_UI.holder)}>{L(st.orgs[doc.holder ?? doc.issuer]?.name ?? issuer?.name ?? { en: "—", ru: "—" })}</Box>
          <Box label={say(PAPER_UI.issuedBy)}>{L(doc.issuingBody ?? issuer?.name ?? { en: "—", ru: "—" })}</Box>
          <Box label={say(PAPER_UI.number)}><span className="ltr font-mono">{doc.number}</span></Box>
          {doc.type === "INSCERT" || doc.type === "INSPOL"
            ? <Box label={say(PAPER_UI.sumInsured)}>{doc.total !== undefined ? <span className="ltr">{fmtMoney(doc.total, doc.currency, lang)}</span> : "—"}</Box>
            : doc.type === "MANDATE" ? <Box label={say(PAPER_UI.for)}>{say(mandateForWords(doc)) || "—"}</Box>
            : <Box label={say(PAPER_UI.validUntil)}>{doc.validUntil ? fmtDate(doc.validUntil, lang) : say(PAPER_UI.noExpiry)}</Box>}
          {/* the voyage an insurance covers, and the day its cover takes effect, where it states them */}
          {(doc.type === "INSCERT" || doc.type === "INSPOL") && (doc.pol || doc.pod) && <Box label={say(PAPER_UI.voyage)}>{L(doc.pol ?? { en: "—", ru: "—" })} <span className="inline-block">→</span> {L(doc.pod ?? { en: "—", ru: "—" })}</Box>}
          {(doc.type === "INSCERT" || doc.type === "INSPOL") && doc.effective && <Box label={say(PAPER_UI.coverEffectiveFrom)}>{fmtDate(doc.effective, lang)}</Box>}
        </>}
      </div>

      {/* on a narrow paper (a phone, a side column) the lines stack, one per row, so nothing hides behind a sideways scroll */}
      {isGoods && lines.length > 0 && (
        <div className="mx-4 border-x border-b border-line-strong text-[12px] @xl:hidden">
          <ul className="divide-y divide-line">
            {lines.map((l, i) => (
              <li key={i} className="px-3 py-2.5">
                <div className="flex items-start justify-between gap-3">
                  <span className="min-w-0">{L(l.desc)}</span>
                  {doc.type === "INV" && <span className="shrink-0 font-medium tabular-nums">{n(l.value)}</span>}
                </div>
                <div className="mt-0.5 flex flex-wrap gap-x-3 text-[11.5px] text-muted">
                  <span className="ltr font-mono">{l.hs}</span>
                  {doc.type === "INV" && <span className="ltr tabular-nums">{n(l.qty)} {unitIn(l.unit, lang)} × {fmtPrice(l.unitPrice, doc.currency ?? "", lang)}</span>}
                  {doc.type === "PL" && <span className="flex flex-wrap gap-x-1 tabular-nums">{weights(l.packages, l.netKg, l.grossKg)}</span>}
                  {doc.type === "COO" && <span>{say(originWords(l.origin))}</span>}
                </div>
              </li>
            ))}
          </ul>
          {doc.type === "INV" && <div className="flex justify-between gap-3 border-t-2 border-line-strong px-3 py-2.5 font-semibold"><span>{[say(PAPER_UI.total), doc.incoterm].filter(Boolean).join(" · ")}</span><span className="tabular-nums">{fmtMoney(doc.total ?? 0, doc.currency, lang)}</span></div>}
          {doc.type === "PL" && <div className="border-t-2 border-line-strong px-3 py-2.5 font-semibold"><div>{say(PAPER_UI.total)}</div><div className="mt-0.5 flex flex-wrap gap-x-1 tabular-nums">{weights(doc.packages ?? 0, doc.netKg ?? 0, doc.grossKg ?? 0)}</div></div>}
        </div>
      )}
      {isGoods && lines.length > 0 && (
        <div className="mx-7 hidden overflow-x-auto border-x border-b border-line-strong @xl:block">
          <table className="w-full min-w-[500px] text-[12px]">
            <thead className="bg-ice-50"><tr className="text-faint">
              <th className="subhead border-b border-line-strong px-3 py-2.5 text-start font-medium">{say(PAPER_UI.description)}</th>
              <th className="subhead border-b border-line-strong px-3 py-2.5 text-start font-medium">{say(PAPER_UI.hsCode)}</th>
              {doc.type === "INV" && <><th className="subhead border-b border-line-strong px-3 py-2.5 text-end font-medium">{say(PAPER_UI.qty)}</th><th className="subhead border-b border-line-strong px-3 py-2.5 text-end font-medium">{say(PAPER_UI.unitPrice)}</th><th className="subhead border-b border-line-strong px-3 py-2.5 text-end font-medium">{say(PAPER_UI.amount)}</th></>}
              {doc.type === "PL" && <><th className="subhead border-b border-line-strong px-3 py-2.5 text-end font-medium">{say(PAPER_UI.packages)}</th><th className="subhead border-b border-line-strong px-3 py-2.5 text-end font-medium">{say(PAPER_UI.netKg)}</th><th className="subhead border-b border-line-strong px-3 py-2.5 text-end font-medium">{say(PAPER_UI.grossKg)}</th></>}
              {doc.type === "COO" && <th className="subhead border-b border-line-strong px-3 py-2.5 text-end font-medium">{say(PAPER_UI.origin)}</th>}
            </tr></thead>
            <tbody className="divide-y divide-line">
              {lines.map((l, i) => (
                <tr key={i}>
                  <td className="px-3 py-2.5">{L(l.desc)}</td>
                  {/* the code as the document states it: a foreign issuer's six or eight digits, never Russia's twelve (the checks compare them) */}
                  <td className="ltr px-3 py-2.5 text-start font-mono text-[11.5px]">{l.hs}</td>
                  {doc.type === "INV" && <><td className="px-3 py-2.5 text-end tabular-nums"><span className="ltr">{n(l.qty)} {unitIn(l.unit, lang)}</span></td><td className="px-3 py-2.5 text-end tabular-nums">{fmtPrice(l.unitPrice, doc.currency ?? "", lang)}</td><td className="px-3 py-2.5 text-end tabular-nums">{n(l.value)}</td></>}
                  {doc.type === "PL" && <><td className="px-3 py-2.5 text-end tabular-nums">{n(l.packages)}</td><td className="px-3 py-2.5 text-end tabular-nums">{n(l.netKg)}</td><td className="px-3 py-2.5 text-end tabular-nums">{n(l.grossKg)}</td></>}
                  {doc.type === "COO" && <td className="px-3 py-2.5 text-end">{l.origin}</td>}
                </tr>
              ))}
            </tbody>
            {doc.type === "INV" && <tfoot className="border-t-2 border-line-strong font-semibold"><tr><td className="px-3 py-2.5" colSpan={4}>{[say(PAPER_UI.total), doc.incoterm].filter(Boolean).join(" · ")}</td><td className="px-3 py-2.5 text-end tabular-nums">{fmtMoney(doc.total ?? 0, doc.currency, lang)}</td></tr></tfoot>}
            {doc.type === "PL" && <tfoot className="border-t-2 border-line-strong font-semibold"><tr><td className="px-3 py-2.5" colSpan={2}>{say(PAPER_UI.total)}</td><td className="px-3 py-2.5 text-end tabular-nums">{n(doc.packages ?? 0)}</td><td className="px-3 py-2.5 text-end tabular-nums">{n(doc.netKg ?? 0)}</td><td className="px-3 py-2.5 text-end tabular-nums">{n(doc.grossKg ?? 0)}</td></tr></tfoot>}
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-6 px-4 pb-7 pt-6 @xl:px-7">
        {LIVE ? (
          // the real product draws no seal or hand: it says who signed, and where
          <div className="text-[11.5px] leading-relaxed">
            {elsewhere
              ? <><div>{say(dw.signature)}</div><div className="text-muted">{say(PAPER_UI.everySignatureOnItsWay)}</div></>
              : <><div>{say(dw.signature)}</div><div className="text-muted">{L(st.orgs[doc.submittedBy]?.name ?? { en: "", ru: "" })}{doc.type === "EBL" ? say(PAPER_UI.asCarrier) : ""} · {fmtDate(doc.at, lang, true)}</div></>}
          </div>
        ) : (
          <div className="flex items-end gap-5">
            <Seal text={L(head.short ?? { en: "Sila", ru: "Sila" })} initials={initials} />
            <div>
              <svg viewBox="0 0 200 50" className="h-10 w-40 text-navy-800" aria-hidden><path d="M6 36 C 26 6, 44 50, 58 26 C 66 12, 74 12, 76 28 C 78 42, 90 40, 100 26 C 108 14, 122 10, 130 26 S 150 46, 168 30 S 186 22, 196 26" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
              <div className="border-t border-line-strong pt-1 text-[11.5px]">{byAuthority ? say(PAPER_UI.authorisedOfficial) : L(signer?.name ?? dw.signedFor ?? { en: "—", ru: "—" })}</div>
              {!byAuthority && <div className="text-[11px] text-muted">{L(signer?.role ?? { en: "", ru: "" })}</div>}
            </div>
          </div>
        )}
        <div className="flex items-end gap-3">
          <div className="text-end text-[10.5px] leading-relaxed text-muted">
            <div className="subhead">{say(verifyAtWords(verifyHost()))}</div>
            <div className="ltr font-mono">{short(doc.fingerprint)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Title of an electronic bill of lading: who holds it, how it got there, and what the holder can do (research/08 §2.2). */
export function EblTitle({ doc, st, me }: { doc: Doc; st: State; me?: Me }) {
  const { L, lang } = useT();
  const [act, setAct] = useState<"surrender" | "paper" | null>(null);
  const [amend, setAmend] = useState<string | null>(null);
  const e = eblOf(doc)!;
  const name = (id: string) => L(st.orgs[id]?.short ?? { en: id });
  /** issued on another platform: surrender goes to the carrier there (when Sila is connected to that platform); issued
   * into Sila by a connected carrier: surrender and paper are asked of that carrier, who decides in its own system */
  const elsewhere = !!e.dcsa?.td && !e.dcsa.api && !isSilaBill(st.shipments.find((s) => s.id === doc.shipment), doc.id);
  const platforms = usePlatforms();
  const reach = elsewhere && e.dcsa?.carrier && platforms.some((p) => p.platform === e.dcsa!.carrier!.platform) ? e.dcsa.carrier : undefined;
  // the holder of an active eBL (policy.ts holdsEbl); one sent back to its carrier on another platform, or asked of a
  // carrier that issued it into Sila, needs its holder verified on Sila too, as the action does (canSendEblAway)
  const holder = me && isActiveEbl(doc) && holdsEbl(doc, me.actor) && (!(e.dcsa?.api || reach) || canSendEblAway(st, me.actor, doc));
  const ship = st.shipments.find((s) => s.id === doc.shipment);
  /** whom a surrender goes to: the carrier's agent in Russia, which accepts it and issues the delivery order; with no
   * agent on the file, the line that issued it */
  const agent = ship ? (!ship.agent && !LIVE ? AGENT : surrenderee(st, ship, e)) : undefined;
  const say = useSay(), w = eblTitleWords(st, doc, ship), hw = ship ? eblHolderWords(st, doc, ship, { agent, reach }) : undefined;
  return (
    <div data-show="ebl-title" className="mt-4 rounded-xl border border-line bg-surface-solid">
      <div className="border-b border-line px-4 py-3">
        <div className="flex items-center gap-1 text-[13.5px] font-semibold">{say(PAPER_UI.title)}<TermHelp term="ebl" /></div>
        <div className="mt-0.5 text-[12.5px] text-muted">
          {say(w.state)}{" · "}{say(w.form)}
        </div>
      </div>
      <ol className="space-y-2.5 px-4 py-3 text-[12.5px]">
        {e.steps.map((x, i) => (
          <li key={i} className="flex gap-2.5">
            <span className={cx("mt-1.5 size-1.5 shrink-0 rounded-full", i === e.steps.length - 1 ? "bg-sea-500" : "bg-line-strong")} />
            <span className="min-w-0"><span className="text-fg">{say(eblStepWords(st, doc, x, i))}</span><span className="block text-[12px] text-faint">{fmtDate(x.at, lang, true)}</span>
              {x.history?.length ? (
                <details className="mt-1">
                  <summary className="cursor-pointer text-[12px] text-accent-text">{say(w.before(x.history.length))}</summary>
                  <ol className="mt-1 space-y-1 text-[12px] text-muted">{x.history.map((h, j) => <li key={j}>{say(eblElsewhereWords(h))}<span className="text-faint"> · {fmtDate(h.at, lang, true)}</span></li>)}</ol>
                </details>
              ) : null}
            </span>
          </li>
        ))}
      </ol>
      <p className="border-t border-line px-4 py-2.5 text-[12px] text-muted">{say(w.issuedOn)}</p>
      {holder && ship && (
        <div className="space-y-2 border-t border-line px-4 py-3">
          {elsewhere ? (reach ? <>
            <button onClick={() => setAct("surrender")} className={cx(btn.primary, "w-full")}><PackageCheck className="size-4" />{say(hw!.elsewhere!.button)}</button>
            <p className="text-[12px] text-muted">{say(hw!.elsewhere!.body)}</p>
          </> : <p className="text-[12px] text-muted">{say(hw!.through)}</p>) : <>
          {/* a holder before the buyer passes title on first; the buyer surrenders it */}
          {me.org.id !== ship.importer && <TitlePass s={ship} doc={doc} me={me} />}
          {/* (only the holder entitled to the goods surrenders it for delivery: a straight bill's consignee, one to a named
              party's order once it reached that party; and not while an amendment it asked waits for the issuer) */}
          {entitledHolder(e, doc.consignee) && takesDelivery(st, ship, me.org.id) && !billAmendingDoc(ship, doc.id) && <>
          <button disabled={!agent && !e.dcsa?.api} onClick={() => setAct("surrender")} className={cx(me.org.id === ship.importer ? btn.primary : btn.secondary, "w-full")}><PackageCheck className="size-4" />{say(PAPER_UI.surrenderForDelivery)}</button>
          <p className="text-[12px] text-muted">{say(hw!.surrender)}</p></>}
          <button onClick={() => setAct("paper")} className={cx(btn.ghost, "w-full")}>{say(PAPER_UI.askForPaperOriginalsInstead)}</button>
          <p className="text-[12px] text-muted">{say(hw!.paper)}</p></>}
          {me.org.id === ship.importer && <TitlePass s={ship} doc={doc} me={me} />}
          <SendElsewhere doc={doc} ship={ship} me={me} />
          {isSilaBill(ship, doc.id) && (billAmendAsked(ship)
            ? <div className="flex items-start justify-between gap-3 text-[12px] text-muted"><span>{say(hw!.amendAsked)}</span>
                {canWithdrawBlAmendment(st, ship, me.actor) && <button onClick={() => endBlAmendment(me.actor, ship.id)} className="shrink-0 font-medium text-accent-text">{say(UI.withdraw)}</button>}</div>
            : !asksBillAmendment(st, ship, me.actor) ? null : amend === null
              ? <button onClick={() => setAmend("")} className={cx(btn.ghost, "w-full")}>{say(PAPER_UI.askForAnAmendment)}</button>
              : <div className="space-y-2"><textarea aria-label={say(PAPER_UI.whatShouldChange)} rows={2} value={amend} onChange={(x) => setAmend(x.target.value)} className={field} placeholder={say(PAPER_UI.eGTheNotifyParty)} />
                  <div className="flex gap-2"><button disabled={!amend.trim()} onClick={() => { askAmendment(me.actor, ship.id, amend); setAmend(null); }} className={btn.primary}>{say(PAPER_UI.sendToTheIssuer)}</button><button onClick={() => setAmend(null)} className={btn.ghost}>{say(UI.cancel)}</button></div></div>)}
        </div>
      )}
      {/* asked of this agent or line: its answer */}
      {me && ship && surrenderAsk(doc)?.to === me.org.id && <div className="border-t border-line px-4 py-3"><SurrenderAnswer s={ship} me={me} doc={doc} /></div>}
      {me && ship && (
        <SignDrawer open={!!act} onClose={() => setAct(null)} tone="company"
          act={{ name: reach ? "surrenderElsewhere" : e.dcsa?.api ? "askSurrender" : act === "surrender" ? "surrenderEbl" : "eblToPaper", subject: ship.id }}
          title={say(hw!.signTitle(act === "surrender" ? "surrender" : "paper"))}
          fields={[{ label: say(PAPER_UI.ebl), value: doc.number, mono: true }, { label: say(PAPER_UI.carrier), value: reach ? `${reach.name} (${reach.platform})` : name(e.carrier) },
            ...(act === "surrender" && !reach && !e.dcsa?.api ? [{ label: say(PAPER_UI.surrenderTo), value: name(agent ?? "") }] : [])]}
          confirmLabel={act === "surrender" ? say(PAPER_UI.surrenderForDelivery) : say(PAPER_UI.askForPaperOriginals)}
          onSigned={() => {
            if (reach) surrenderElsewhere(me.actor, ship.id, doc.id);
            else if (e.dcsa?.api) askSurrender(me.actor, ship.id, doc.id, act === "paper" ? "paper" : "delivery");
            else if (act === "surrender") surrenderEbl(me.actor, ship.id, doc.id);
            else eblToPaper(me.actor, ship.id, doc.id);
          }} />
      )}
    </div>
  );
}

/**
 * Save documents as a PDF: they are laid out one per A4 page, alone (the page around them doesn't print), and the
 * browser's print dialog saves them. An optional cover page goes first.
 */
export function PrintDocs({ ids, st, cover, onDone }: { ids: string[]; st: State; cover?: React.ReactNode; onDone: () => void }) {
  const [ready, setReady] = useState(false);
  const finish = useRef(onDone);
  useEffect(() => { finish.current = onDone; });
  useEffect(() => {
    document.body.dataset.print = "docs";
    const done = () => { delete document.body.dataset.print; finish.current(); };
    window.addEventListener("afterprint", done, { once: true });
    // the pages mount, then print
    const t = setTimeout(() => { setReady(true); window.print(); }, 150);
    return () => { clearTimeout(t); window.removeEventListener("afterprint", done); delete document.body.dataset.print; };
  }, []);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="print-root" aria-hidden={!ready}>
      {cover && <section className="pkg-page bg-white">{cover}</section>}
      {ids.map((id) => st.docs[id] && <section key={id} className="pkg-page bg-white"><Paper doc={st.docs[id]} st={st} /></section>)}
    </div>,
    document.body,
  );
}

/**
 * Document viewer: the document as its sender uploaded it (its stamps and signatures), and where it came from; what
 * Sila read from it opens on demand. A document made in Sila, with no file, shows as Sila lays it out.
 */
export function DocModal({ docId, st, onClose, me }: { docId: string | null; st: State; onClose: () => void; me?: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  const [copied, setCopied] = useState(false);
  // what Sila read from the upload, in place of the upload (for the document it was asked on)
  const [readOf, setReadOf] = useState<string | null>(null);
  const read = !!docId && readOf === docId;
  // a counter, so every tap prints again even where the browser never says the last print finished
  const [printing, setPrinting] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  useFocusTrap(panel, !!docId);
  useEffect(() => {
    if (!docId) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [docId, onClose]);
  const doc = docId ? st.docs[docId] : undefined;
  if (!doc) return null;
  const s = st.shipments.find((x) => x.id === doc.shipment);
  const from = st.orgs[doc.submittedBy];
  const person = st.people[doc.person];
  const original = LIVE && !!doc.file?.sha256, dd = docDetailsWords(st, doc);
  const rows: [string, React.ReactNode][] = [
    [say(PAPER_UI.submittedBy), <span key="a" className="inline-flex items-center gap-1.5">{L(from?.short ?? { en: "—", ru: "—" })}{from?.verified !== "verified" && <CircleAlert className="size-3.5 text-warn" />}</span>],
    [say(PAPER_UI.signedBy), person ? `${L(person.name)} · ${L(person.role)}` : say(dd.signedBy ?? dd.signedFor) || "—"],
    [say(PAPER_UI.when), fmtDate(doc.at, lang, true)],
    [say(PAPER_UI.howItArrived), say(dd.arrived)],
    [say(PAPER_UI.version), say(dd.version)],
  ];
  return (
    <Layer>
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-navy-900/40 backdrop-blur-[3px]" onClick={onClose} />
      {/* on a phone the document and where it came from scroll as one page; side by side from lg */}
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={L(docOn(s, doc.type))} className="rise relative ms-auto outline-none flex h-full w-full max-w-[1180px] flex-col overflow-y-auto overscroll-contain bg-[linear-gradient(180deg,#f3f7fc,#e8eff8)] lg:flex-row lg:overflow-hidden">
        {/* a phone keeps the name and the close above the document while it scrolls */}
        <div className="sticky top-0 z-10 flex shrink-0 items-center gap-3 border-b border-line bg-white/85 py-2 pe-2 ps-4 backdrop-blur-xl lg:hidden">
          <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">{L(docOn(s, doc.type))} <span className="ltr font-mono text-[12px] font-normal text-muted">{doc.number}</span></span>
          <button onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-fg" aria-label={say(PAPER_UI.close)}><X className="size-4" /></button>
        </div>
        <button onClick={onClose} className="absolute end-4 top-4 z-10 hidden rounded-lg bg-white/80 p-2 text-muted shadow hover:text-fg lg:block" aria-label={say(PAPER_UI.close)}><X className="size-4" /></button>
        <div className="shrink-0 px-3 pb-8 pt-5 sm:px-8 lg:min-h-0 lg:flex-1 lg:shrink lg:overflow-y-auto lg:py-10">{original && !read ? <Original sha256={doc.file!.sha256!} fallback={<Paper doc={doc} st={st} />} /> : <Paper doc={doc} st={st} />}</div>
        <aside className="w-full shrink-0 border-t border-line bg-white/70 p-6 backdrop-blur-xl lg:w-[360px] lg:overflow-y-auto lg:border-s lg:border-t-0">
          <h3 className="text-[15px] font-semibold">{L(docOn(s, doc.type))}</h3>
          <p className="mt-0.5 text-[12.5px] text-muted">{say(PAPER_UI.whereThisDocumentCameFrom)}</p>
          <dl className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface-solid/80 text-[12.5px]">
            {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-end font-medium">{v}</dd></div>)}
          </dl>
          {isEbl(doc) && <EblTitle doc={doc} st={st} me={me} />}
          <div className="mt-4 rounded-xl border border-line bg-surface-solid/80 p-4">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ok"><ShieldCheck className="size-4" />{say(PAPER_UI.unchangedSinceItWasSubmitted)}</div>
            <button onClick={() => { navigator.clipboard?.writeText(doc.fingerprint).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1400); }}
              className="ltr mt-2 flex w-full items-center justify-between gap-2 rounded-lg border border-line px-2.5 py-1.5 text-start font-mono text-[11px] text-muted hover:border-line-strong">
              <span className="truncate">sha256 {doc.fingerprint}</span>{copied ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />}
            </button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {doc.file?.sha256 && <OpenFile sha256={doc.file.sha256} label={say(PAPER_UI.openTheFile)} />}
            <Link href={`/verify/?fp=${doc.fingerprint}`} className={btn.secondary}><ShieldCheck className="size-4" />{say(PAPER_UI.verifyPublicly)}</Link>
            {/* the upload as it came, or Sila's layout of a document made in Sila */}
            {original ? <button onClick={() => void download(`/api/blobs/${doc.file!.sha256}`, doc.file!.name || `${doc.number}.pdf`).catch(() => {})} className={btn.ghost}><FileDown className="size-4" />{say(PAPER_UI.download)}</button>
              : <button onClick={() => setPrinting((n) => n + 1)} className={btn.ghost}><FileDown className="size-4" />{say(PAPER_UI.download)}</button>}
            {original && <button onClick={() => setReadOf(read ? null : docId)} className={btn.ghost}>{read ? say(PAPER_UI.showTheOriginal) : say(PAPER_UI.whatSilaReadFromIt)}</button>}
          </div>
          {/* any company on the file sends what it sees on to another (the owner, 8 November) */}
          {me && s && <SendDoc key={doc.id} s={s} me={me} docId={doc.id} />}
          {doc.lowConfidence && (
            <p className="mt-4 rounded-lg bg-info-soft px-3 py-2 text-[12px] text-info">{say(dd.waiting)}</p>
          )}
        </aside>
      </div>
      {printing > 0 && <PrintDocs key={printing} ids={[doc.id]} st={st} onDone={() => setPrinting(0)} />}
    </div>
    </Layer>
  );
}

export type { Bi };
