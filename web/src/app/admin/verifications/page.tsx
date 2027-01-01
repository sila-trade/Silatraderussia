"use client";
import { AdminSections } from "@/components/sila/admin-sections";
import { useState } from "react";
import { CircleAlert, CircleCheck, CircleDashed, CircleX, Eye } from "lucide-react";
import { Badge, btn, Card, CardHeader, cx, Empty, field, Modal, More, PageHeader, Tabs } from "@/components/ui";
import { OrgLine, useSay } from "@/components/sila/bits";
import { Matches } from "@/components/sila/kyb";
import { fmtDate } from "@/lib/format";
import { COUNTRY, PROFILE } from "@/lib/sila/catalog";
import { useMe } from "@/lib/sila/me";
import { Paged } from "@/components/sila/pages";
import { found, SearchBox } from "@/components/sila/search";
import { checkByHand, decideVerification } from "@/lib/sila/store";
import { LIVE } from "@/lib/mode";
import { OpenFile } from "@/components/live/file";
import { DocModal } from "@/components/sila/paper";
import { useT } from "@/components/i18n-provider";
import { handChecks, highOn, ORDER, reviewed, reviewOf, reviewSummary, sameNameOn, supplierApplication, type ReviewCheck } from "@/lib/sila/review";
import { applicationComplete, canCheckByHand } from "@/lib/sila/policy";
import { papersFor } from "@/lib/sila/catalog";
import type { State, Verification } from "@/lib/sila/types";
import { brokerLicenceWords, checkedWithIssuerWords, checkPapersWords, highFindingsWords, passedWords, reviewLineWords, sameNameWords, stillCompletingWords, stillToGiveWords } from "@/lib/sila/review-words";
import { PARTY } from "@/lib/sila/parties";
import { AD_VERIFICATIONS_UI } from "@/lib/sila/admin-ui";
import { UI } from "@/lib/sila/ui-words";

/**
 * Company and broker verification (KYB), decided by Sila's reviewer. An application comes here once it is complete (a
 * Russian company's papers all given, a supplier's checklist), with Sila's checks on it: what weighs high first, then
 * medium, what is still coming in, and what passed on demand. A verified company is what makes a document trustworthy.
 */
export default function Verifications() {
  const me = useMe();
  const { L, lang } = useT();
  const say = useSay();
  const [tab, setTab] = useState<"pending" | "done">("pending");
  const [q, setQ] = useState("");
  const [decide, setDecide] = useState<{ id: string; approve: boolean } | null>(null);
  const [note, setNote] = useState("");
  // a foreign supplier: whether it makes the goods or only trades them (a duty-free EAEU origin needs a producer)
  const [activity, setActivity] = useState<"" | "maker" | "trader">("");
  const [extractOk, setExtractOk] = useState(false);
  const [view, setView] = useState<string | null>(null);
  if (!me) return null;
  const st = me.st;
  // an application Sila's checks run on is the reviewer's once it is complete (a Russian company's papers all given, a
  // supplier's checklist); a person's licence and a sign-up are at once
  const checkedApp = (v: Verification) => reviewed(st, v) || supplierApplication(st, v);
  const complete = (v: Verification) => applicationComplete(st, v);
  const missing = (org: string) => { const o = st.orgs[org]; return o ? papersFor(o).filter((t) => { const p = st.papers.find((x) => x.org === org && x.type === t); return !p || !st.docs[p.doc]?.file; }) : []; };
  // (complete or not is the same for every company: one still giving its papers can't be verified yet)
  const queued = (v: Verification) => v.state === "pending_review" && complete(v);
  const registering = st.verifications.filter((v) => v.state === "pending_review" && !complete(v));
  // (an application found by its company's name in either language, its e-mail or an identifier, or the person checked)
  const named = (v: Verification) => { const o = st.orgs[v.org], p = v.person ? st.people[v.person] : undefined; return found(q, o?.name, o?.short, o?.email, ...Object.values(o?.ids ?? {}), p?.name, p?.email); };
  const list = st.verifications.filter((v) => (tab === "pending" ? queued(v) : v.state !== "pending_review") && named(v));
  const target = decide ? st.verifications.find((v) => v.id === decide.id) : undefined;
  // verifying what weighs high takes the reviewer's reason, on the record
  const high = target && decide?.approve ? highOn(st, target) : 0;
  const supplier = !!target && decide?.approve && !!st.orgs[target.org]?.kyb && st.orgs[target.org].profile !== "forwarder";
  const open = (id: string, approve: boolean) => { setNote(""); setExtractOk(false); setActivity(st.orgs[st.verifications.find((v) => v.id === id)?.org ?? ""]?.activity ?? ""); setDecide({ id, approve }); };
  return (
    <>
      <PageHeader title={say(AD_VERIFICATIONS_UI.companyVerification)} />
      <AdminSections part="checks" at="/admin/verifications/" />
      <div className="mb-4 space-y-3">
        <SearchBox value={q} onChange={setQ} placeholder={say(AD_VERIFICATIONS_UI.searchByCompanyPersonE)} />
        <Tabs value={tab} onChange={setTab} items={[{ value: "pending", label: say(AD_VERIFICATIONS_UI.toReview), count: st.verifications.filter(queued).length }, { value: "done", label: say(AD_VERIFICATIONS_UI.decided), count: st.verifications.filter((v) => v.state !== "pending_review").length }]} /></div>
      {tab === "pending" && registering.length > 0 && (
        <div className="mb-4 text-[12.5px] text-muted">
          <More show={say(stillCompletingWords(registering.length))} hide={say(AD_VERIFICATIONS_UI.hide)}>
            <ul className="mb-2 space-y-1">{registering.map((v) => {
              const o = st.orgs[v.org], left = missing(v.org);
              return <li key={v.id} className="flex flex-wrap items-baseline gap-x-2"><OrgLine org={o} className="font-medium text-fg" /><span>{say(stillToGiveWords(!!o?.kyb, left.length))} · {fmtDate(v.at, lang)}</span></li>;
            })}</ul>
          </More>
        </div>
      )}
      {list.length === 0 ? <Card><Empty icon="verify" title={q.trim() ? say(AD_VERIFICATIONS_UI.nothingFound) : tab === "pending" ? say(AD_VERIFICATIONS_UI.nothingToReview) : say(AD_VERIFICATIONS_UI.nothingDecidedYet)} /></Card> : (
        <Paged items={list} resetOn={`${tab}|${q}`} fewest={2} className="grid grid-cols-1 gap-5 lg:grid-cols-2">{(shown) => shown.map((v) => {
            const o = st.orgs[v.org];
            const inviter = st.requests.find((r) => r.to === v.org);
            return (
              <div key={v.id} data-row className="grid"><Card>
                <CardHeader title={<OrgLine org={o} />} sub={[v.person && say(brokerLicenceWords(st.people[v.person]?.name ?? { en: "" })), v.id, fmtDate(v.at, lang),
                  o.kind === "broker" ? say(AD_VERIFICATIONS_UI.customsBrokerage) : o.profile ? L(PROFILE[o.profile]) : o.kind === "carrier" ? (o.carrier?.provider === "SMDG" ? say(PARTY.line.name) : say(AD_VERIFICATIONS_UI.carrierOrAgent)) : o.kind === "bank" ? say(PARTY.bank.name) : "",
                  L(COUNTRY[o.country] ?? { en: o.country }), o.email].filter(Boolean).join(" · ")} action={v.state !== "pending_review" && <Badge tone={v.state === "verified" ? "ok" : "bad"}>{v.state === "verified" ? say(AD_VERIFICATIONS_UI.verified) : say(AD_VERIFICATIONS_UI.rejected)}</Badge>} />
                {checkedApp(v) ? <Review st={st} checks={reviewOf(st, v)} done={v.state !== "pending_review"} running={LIVE && !!v.ready && !v.checked && v.state === "pending_review"} onView={setView} onCheck={canCheckByHand(st, me.actor, v) ? (key) => checkByHand(me.actor, v.id, key) : undefined} /> : <ul className="divide-y divide-line">
                  {/* another company on Sila by the same name: the same one twice, or one passing as another */}
                  {!v.person && sameNameOn(st, o) && <li className="flex items-start gap-3 px-5 py-3"><CircleX className="mt-0.5 size-4 shrink-0 text-bad" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-2 text-[13px] font-medium">{say(AD_VERIFICATIONS_UI.notOnSilaAlready)}<Badge tone="bad">{say(AD_VERIFICATIONS_UI.high)}</Badge></div><div className="text-[12px] text-muted">{say(sameNameWords(sameNameOn(st, o)!.name))}</div></div></li>}
                  {v.evidence.map((e, i) => {
                    // a paper Sila can't check with its issuer: the reviewer does, and says so here
                    const hand = e.ok === null && !!e.doc, done = hand ? v.handChecked?.[e.label.en] : undefined;
                    return (
                      <li key={i} className="flex items-start gap-3 px-5 py-3">
                        {e.ok === true || done ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" /> : e.ok === false ? <CircleX className="mt-0.5 size-4 shrink-0 text-bad" /> : hand ? <Eye className="mt-0.5 size-4 shrink-0 text-info" /> : <CircleDashed className="mt-0.5 size-4 shrink-0 text-faint" />}
                        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-2 text-[13px] font-medium">{L(e.label)}{hand && !done && <Badge tone="info">{say(AD_VERIFICATIONS_UI.checkByHand)}</Badge>}</div>
                          <div className="text-[12px] text-muted">{done ? say(checkedWithIssuerWords(st, done)) : L(e.note)}</div>
                          {((e.doc && st.docs[e.doc]) || (hand && !done && canCheckByHand(st, me.actor, v))) && <div className="mt-2 flex flex-wrap gap-2">
                            {e.doc && st.docs[e.doc] && (LIVE && st.docs[e.doc].file?.sha256
                              ? <OpenFile sha256={st.docs[e.doc].file!.sha256!} label={say(UI.open)} />
                              : <button onClick={() => setView(e.doc!)} className={btn.secondary}>{say(UI.open)}</button>)}
                            {hand && !done && canCheckByHand(st, me.actor, v) && <button onClick={() => checkByHand(me.actor, v.id, e.label.en)} className={btn.secondary}>{say(AD_VERIFICATIONS_UI.checkedWithTheIssuer)}</button>}
                          </div>}</div>
                      </li>
                    );
                  })}
                </ul>}
                {inviter && <div className="border-t border-line px-5 py-3 text-[12px] text-muted">{say(AD_VERIFICATIONS_UI.invitedBy)} {L(st.orgs[inviter.from]?.short ?? { en: "" })} · <span className="ltr font-mono">{inviter.shipment}</span></div>}
                {v.state === "pending_review" ? (() => {
                  const unchecked = handChecks(st, v).filter((c) => !c.done);
                  return (
                    <div className="border-t border-line px-5 py-4">
                      {unchecked.length > 0 && <p className="mb-3 text-[12.5px] text-muted">{say(checkPapersWords(unchecked.map((c) => c.label)))}</p>}
                      <div className="flex flex-wrap gap-2">
                        <button disabled={unchecked.length > 0} onClick={() => open(v.id, true)} className={btn.ok}>{v.person ? say(AD_VERIFICATIONS_UI.confirm) : say(AD_VERIFICATIONS_UI.verify)}</button>
                        <button onClick={() => open(v.id, false)} className={btn.danger}>{say(AD_VERIFICATIONS_UI.reject)}</button>
                      </div>
                    </div>
                  );
                })() : v.decidedAt && <div className="border-t border-line px-5 py-3 text-[12px] text-muted">{v.decidedBy ? L(st.people[v.decidedBy]?.name ?? { en: "" }) : say(AD_VERIFICATIONS_UI.silaSAutomaticChecks)} · {fmtDate(v.decidedAt, lang)}{v.note ? ` · ${v.note}` : ""}</div>}
              </Card></div>
            );
          })}</Paged>
      )}
      <DocModal docId={view} st={st} onClose={() => setView(null)} />
      <Modal open={!!decide} onClose={() => setDecide(null)} title={target?.person ? (decide?.approve ? say(AD_VERIFICATIONS_UI.confirmTheLicence) : say(AD_VERIFICATIONS_UI.donTConfirmTheLicence)) : decide?.approve ? say(AD_VERIFICATIONS_UI.verifyCompany) : say(AD_VERIFICATIONS_UI.rejectVerification)}
        footer={<><button onClick={() => setDecide(null)} className={btn.ghost}>{say(UI.cancel)}</button><button disabled={((!decide?.approve || high > 0) && !note.trim()) || (supplier && !extractOk)} onClick={() => { if (decide) decideVerification(me.actor, decide.id, decide.approve, note, supplier && activity ? activity : undefined); setDecide(null); }} className={decide?.approve ? btn.primary : btn.danger}>{decide?.approve ? (target?.person ? say(AD_VERIFICATIONS_UI.confirm) : say(AD_VERIFICATIONS_UI.verify)) : say(AD_VERIFICATIONS_UI.reject)}</button></>}>
        <p className="mb-3 text-[12.5px] text-muted">{high > 0 ? say(highFindingsWords(high))
          : target?.person ? (decide?.approve ? say(AD_VERIFICATIONS_UI.theyCanApproveDeclarationsFrom) : say(AD_VERIFICATIONS_UI.theyKeepWorkingOnFiles)) : decide?.approve ? say(AD_VERIFICATIONS_UI.everyDocumentThisCompanySigns) : say(AD_VERIFICATIONS_UI.theCompanySeesYourReason)}</p>
        {/* the company and the line of business it registered with, and one mark that its extract bears both out; a line
            of business the extract doesn't show is a rejection, with its reason (the owner, c99) */}
        {supplier && target && <div className="mb-3 space-y-2 text-[13px]">
          <div className="font-semibold text-fg">{L(st.orgs[target.org]?.short ?? { en: "" })}</div>
          {(st.orgs[target.org]?.profile || activity) && <div><span className="text-muted">{say(AD_VERIFICATIONS_UI.lineOfBusiness)}: </span>{[st.orgs[target.org]?.profile ? L(PROFILE[st.orgs[target.org].profile!]) : "", activity === "maker" ? say(AD_VERIFICATIONS_UI.makesTheGoodsAProducer) : activity === "trader" ? say(AD_VERIFICATIONS_UI.tradesTheGoods) : ""].filter(Boolean).join(" · ")}</div>}
          <label className="flex cursor-pointer items-start gap-2"><input type="checkbox" checked={extractOk} onChange={(e) => setExtractOk(e.target.checked)} className="mt-0.5 size-4 accent-[#0e2a4f]" />{say(AD_VERIFICATIONS_UI.extractConfirms)}</label>
        </div>}
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} aria-label={decide?.approve ? say(AD_VERIFICATIONS_UI.note) : say(AD_VERIFICATIONS_UI.reason)} className={field} placeholder={decide?.approve ? say(AD_VERIFICATIONS_UI.optionalNote) : say(AD_VERIFICATIONS_UI.reasonTheCompanyWillSee)} />
      </Modal>
    </>
  );
}

/**
 * Sila's checks on an application (lib/sila/review.ts): what weighs high first, then medium, what is still coming in,
 * and what passed on demand; the reviewer decides.
 */
function Review({ st, checks, done, running, onView, onCheck }: { st: State; checks: ReviewCheck[]; done: boolean; running: boolean; onView: (doc: string) => void; onCheck?: (key: string) => void }) {
  const { L } = useT();
  const say = useSay();
  const n = reviewSummary(checks);
  const open = checks.filter((c) => c.state !== "pass").sort((a, c) => ORDER(a) - ORDER(c));
  const passed = checks.filter((c) => c.state === "pass");
  const row = (c: ReviewCheck) => (
    <li key={c.key} className="flex items-start gap-3 px-5 py-3">
      {c.state === "pass" ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" /> : c.state === "manual" ? <Eye className="mt-0.5 size-4 shrink-0 text-info" /> : c.state === "issue" ? (c.severity === "high" ? <CircleX className="mt-0.5 size-4 shrink-0 text-bad" /> : <CircleAlert className="mt-0.5 size-4 shrink-0 text-warn" />) : <CircleDashed className="mt-0.5 size-4 shrink-0 text-faint" />}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 text-[13px] font-medium">{L(c.label)}{c.state === "issue" && <Badge tone={c.severity === "high" ? "bad" : "warn"}>{c.severity === "high" ? say(AD_VERIFICATIONS_UI.high) : say(AD_VERIFICATIONS_UI.medium)}</Badge>}{c.state === "manual" && <Badge tone="info">{say(AD_VERIFICATIONS_UI.checkByHand)}</Badge>}</div>
        <div className="text-[12px] text-muted">{L(c.note)}</div>
        {c.matches && <Matches matches={c.matches} />}
        {/* (its paper and the reviewer's mark under what it says: beside it they squeeze it into a narrow column) */}
        {((c.doc && st.docs[c.doc]) || (c.byHand && !c.byHand.at && onCheck)) && <div className="mt-2 flex flex-wrap gap-2">
          {c.doc && st.docs[c.doc] && (LIVE && st.docs[c.doc].file?.sha256
            ? <OpenFile sha256={st.docs[c.doc].file!.sha256!} label={say(UI.open)} />
            : <button onClick={() => onView(c.doc!)} className={btn.secondary}>{say(UI.open)}</button>)}
          {c.byHand && !c.byHand.at && onCheck && <button onClick={() => onCheck(c.key)} className={btn.secondary}>{say(AD_VERIFICATIONS_UI.checkedWithTheIssuer)}</button>}
        </div>}
      </div>
    </li>
  );
  return (
    <div>
      {!done && <p className={cx("border-b border-line px-5 py-2.5 text-[12.5px]", n.high ? "font-medium text-bad" : n.medium ? "font-medium text-warn" : "text-muted")}>{running ? say(AD_VERIFICATIONS_UI.silaSChecksAreRunning) : say(reviewLineWords(n))}</p>}
      {open.length > 0 && <ul className="divide-y divide-line">{open.map(row)}</ul>}
      {passed.length > 0 && (
        <div className="border-t border-line px-5 py-2.5 text-[12.5px]">
          <More show={say(passedWords(passed.length))} hide={say(AD_VERIFICATIONS_UI.hide)}>
            <ul className="-mx-5 mt-2 divide-y divide-line border-t border-line">{passed.map(row)}</ul>
          </More>
        </div>
      )}
    </div>
  );
}
