"use client";
import { useEffect, useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { OrgLine, useNow, useSay, useTx } from "@/components/sila/bits";
import { Diligence } from "@/components/sila/diligence";
import { CheckMark, Matches, Monitoring as Screened, OpenAlerts } from "@/components/sila/kyb";
import { Badge, btn, Card, CardHeader, cx, Empty, field, Modal, PageHeader, Tabs } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { api } from "@/lib/live/api";
import { LIVE } from "@/lib/mode";
import { COUNTRY } from "@/lib/sila/catalog";
import { checked as ddChecked, findingOf, openFindings, riskOf, RULES } from "@/lib/sila/diligence";
import { ALERT_KIND, alertsOf, kybKeysOf, KYB_NAME, KYB_STATUS, kybStatus, kybTone, lastScreening, SANCTION_LIST, usListsOnly } from "@/lib/sila/kyb";
import { useMe } from "@/lib/sila/me";
import { OpenFile } from "@/components/live/file";
import { Paged } from "@/components/sila/pages";
import { found, SearchBox } from "@/components/sila/search";
import { DocModal } from "@/components/sila/paper";
import { decideAlert, reviewFinding } from "@/lib/sila/store";
import type { DdKey, SanctionList } from "@/lib/sila/types";
import { askedPapersOnWords, gaveExtractOnWords, lastScreenedWords, listedWords, listingMeansWords, refusedOnWords, screenedWords, screeningActWords } from "@/lib/sila/screening-words";
import { AD_MONITORING_UI } from "@/lib/sila/admin-ui";
import { UI } from "@/lib/sila/ui-words";

/**
 * Every party Sila deals with, watched all the time (docs/adr/0021): what monitoring and due diligence found (a possible
 * sanctions match, a possible politically exposed person), for a reviewer to decide; and each party's risk, its checks
 * and, for a foreign company, the three checks made from its papers.
 */
export default function MonitoringPage() {
  const me = useMe();
  const { L, lang } = useT();
  const tx = useTx(), say = useSay();
  const now = useNow();
  const [tab, setTab] = useState<"alerts" | "decided" | "companies" | "lists">("alerts");
  const [q, setQ] = useState("");
  const [decide, setDecide] = useState<{ org: string; alert: string; clear: boolean } | null>(null);
  const [review, setReview] = useState<{ org: string; key: DdKey; relevant: boolean } | null>(null);
  const [note, setNote] = useState("");
  const [view, setView] = useState<string | null>(null);
  if (!me) return null;
  const st = me.st;
  // every party Sila checks, the riskiest first
  const rank = { high: 0, medium: 1, low: 2 } as const;
  const orgs = Object.values(st.orgs).filter((o) => !o.removed && ddChecked(o)).sort((a, b) => rank[riskOf(a)!.risk] - rank[riskOf(b)!.risk] || L(a.short).localeCompare(L(b.short)));
  // due diligence's findings waiting for a reviewer
  const findings = orgs.flatMap((o) => openFindings(o).map((c) => ({ o, c })));
  // what monitoring found on any company: on a foreign company's checks, or (sanctions screening) on the company itself
  const alerts = Object.values(st.orgs).filter((o) => !o.removed).flatMap((o) => alertsOf(o).map((a) => ({ o, a }))).sort((x, y) => Number(y.a.state === "open") - Number(x.a.state === "open") || y.a.at.localeCompare(x.a.at));
  // the last screening: when the server last checked the lists (the real product), or this morning's run (the demo)
  const checked = st.screening ? st.screening.lists.map((l) => l.checked ?? "").sort().pop() || undefined : lastScreening(now);
  const open = alerts.filter((x) => x.a.state === "open").length + findings.length;
  const decided = alerts.filter((x) => x.a.state !== "open");
  // (a party found by its name in either language, its e-mail or its country)
  const parties = orgs.filter((o) => found(q, o.name.en, o.name.ar, o.short.en, o.short.ar, o.email, COUNTRY[o.country]?.en, COUNTRY[o.country]?.ar));
  const target = decide ? alerts.find((x) => x.a.id === decide.alert) : undefined;
  // confirming a match on a US export-control list records it; it suspends nothing
  const listing = !!decide && !decide.clear && !!target && usListsOnly(target.a);
  const reviewOrg = review ? st.orgs[review.org] : undefined;
  const close = () => { setDecide(null); setReview(null); setNote(""); };
  const save = () => { if (review) reviewFinding(me.actor, review.org, review.key, review.relevant, note.trim()); else if (decide) decideAlert(me.actor, decide.org, decide.alert, decide.clear, note.trim()); close(); };
  return (
    <>
      <PageHeader title={say(AD_MONITORING_UI.screening)} sub={say(AD_MONITORING_UI.everyPartyIsScreenedAgainst)} />
      <p className="-mt-2 mb-4 text-[12.5px] text-muted">{say(lastScreenedWords(checked))}</p>
      <div className="mb-4"><Tabs value={tab} onChange={setTab} label={say(AD_MONITORING_UI.screening)} items={[{ value: "alerts", label: say(AD_MONITORING_UI.toDecide), count: open }, { value: "decided", label: say(AD_MONITORING_UI.decided), count: decided.length },
        { value: "companies", label: say(AD_MONITORING_UI.parties), count: orgs.length }, ...(LIVE ? [{ value: "lists" as const, label: say(AD_MONITORING_UI.sanctionsLists) }] : [])]} /></div>

      {tab === "lists" && <Lists />}

      {(tab === "alerts" || tab === "decided") && (
        <Card>
          {(tab === "alerts" ? open : decided.length) === 0 ? <Empty icon="verify" title={tab === "alerts" ? say(AD_MONITORING_UI.nothingToDecide) : say(AD_MONITORING_UI.nothingDecidedYet)} /> : (
            <ul className="divide-y divide-line">
              {tab === "alerts" && findings.map(({ o, c }) => (
                <li key={`${o.id}:${c.key}`} className="flex flex-wrap items-start gap-x-4 gap-y-2 px-5 py-4">
                  <CircleAlert className="mt-0.5 size-4 shrink-0 text-bad" />
                  {(() => {
                    const f = findingOf(c, o);
                    return (
                      <div className="min-w-0 flex-1 basis-72">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted"><span className="text-[13px] font-semibold text-fg"><OrgLine org={o} /></span><span>· {fmtDate(c.at, lang, true)}</span></div>
                        <p className="mt-1 text-[13px] font-medium">{L(f.title)}</p>
                        <ul className="mt-0.5 space-y-0.5 text-[12.5px]">{f.lines.map((x, i) => <li key={i}>{L(x)}</li>)}</ul>
                        {c.key !== "papers" && c.items?.length ? <ul className="mt-1 space-y-0.5 text-[12px]">{c.items.slice(0, 5).map((i) => <li key={i.label}>{i.url ? <a href={i.url} target="_blank" rel="noopener noreferrer" className="text-accent-text hover:underline">{i.label}</a> : i.label}{i.detail && <span className="text-muted"> · {i.detail}</span>}</li>)}</ul> : null}
                        {f.means && <p className="mt-1 text-[12px] text-muted">{L(f.means)}</p>}
                      </div>
                    );
                  })()}
                  <div className="flex gap-2">
                    <button onClick={() => { setNote(""); setReview({ org: o.id, key: c.key, relevant: false }); }} className={cx(btn.secondary, "px-3 py-1.5 text-[12.5px]")}>{say(AD_MONITORING_UI.notAConcern)}</button>
                    <button onClick={() => { setNote(""); setReview({ org: o.id, key: c.key, relevant: true }); }} className={cx(btn.danger, "px-3 py-1.5 text-[12.5px]")}>{say(AD_MONITORING_UI.countAsARisk)}</button>
                  </div>
                </li>
              ))}
              {alerts.filter((x) => (x.a.state === "open") === (tab === "alerts")).map(({ o, a }) => (
                <li key={a.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 px-5 py-4">
                  {a.state === "open" ? <CircleAlert className="mt-0.5 size-4 shrink-0 text-bad" /> : <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" />}
                  <div className="min-w-0 flex-1 basis-72">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted"><span className="text-[13px] font-semibold text-fg"><OrgLine org={o} /></span><span>· {L(ALERT_KIND[a.kind])} · {fmtDate(a.at, lang, true)}</span></div>
                    <p className="mt-1 text-[13px]">{L(a.text)}</p>
                    <Matches a={a} />
                    {a.decided && <p className="mt-1 text-[12px] text-muted">{a.state === "cleared" ? say(AD_MONITORING_UI.cleared) : say(AD_MONITORING_UI.confirmedCompanySuspended)} · {L(st.people[a.decided.by]?.name ?? { en: "", ar: "", ru: "" })} · {fmtDate(a.decided.at, lang)}{a.decided.note ? ` · ${a.decided.note}` : ""}</p>}
                  </div>
                  {a.state === "open" && (
                    <div className="flex gap-2">
                      <button onClick={() => { setNote(""); setDecide({ org: o.id, alert: a.id, clear: true }); }} className={cx(btn.secondary, "px-3 py-1.5 text-[12.5px]")}>{a.kind === "sanctions" ? say(AD_MONITORING_UI.notAMatch) : say(AD_MONITORING_UI.noConcern)}</button>
                      {usListsOnly(a)
                        ? <button onClick={() => { setNote(""); setDecide({ org: o.id, alert: a.id, clear: false }); }} className={cx(btn.secondary, "px-3 py-1.5 text-[12.5px]")}>{say(AD_MONITORING_UI.confirmTheListing)}</button>
                        : <button onClick={() => { setNote(""); setDecide({ org: o.id, alert: a.id, clear: false }); }} className={cx(btn.danger, "px-3 py-1.5 text-[12.5px]")}>{a.kind === "sanctions" ? say(AD_MONITORING_UI.aMatchSuspendTheCompany) : say(AD_MONITORING_UI.suspendTheCompany)}</button>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {tab === "companies" && (<>
        <div className="mb-4"><SearchBox value={q} onChange={setQ} placeholder={say(AD_MONITORING_UI.searchByNameEMail)} /></div>
        {parties.length === 0 && <Card><Empty icon="verify" title={say(AD_MONITORING_UI.nothingFound)} /></Card>}
        <Paged items={parties} resetOn={q} fewest={2} className="grid grid-cols-1 gap-5 lg:grid-cols-2">{(shown) => shown.map((o) => {
            const status = kybStatus(o);
            return (
              <div key={o.id} data-row className="grid"><Card>
                <CardHeader title={<OrgLine org={o} />} sub={`${L(COUNTRY[o.country] ?? { en: o.country, ar: o.country })}${o.kyb?.since ? ` · ${say(AD_MONITORING_UI.verifiedSince)} ${fmtDate(o.kyb.since, lang)}` : ""}`} action={<Badge tone={kybTone(status)}>{L(KYB_STATUS[status])}</Badge>} />
                {/* why Sila's reviewer rejected it, and what it was asked for */}
                {o.kyb?.refused ? (
                  <div className="border-b border-line bg-bad-soft/60 px-5 py-3 text-[12.5px] text-bad">
                    <div className="font-medium">{say(refusedOnWords(o.kyb.refused.at))}</div>
                    <ul className="mt-1 list-disc ps-5">{o.kyb.refused.reasons.map((r, i) => <li key={i}>{L(r)}</li>)}</ul>
                  </div>
                ) : o.kyb?.asked && !o.kyb.given && status !== "verified" ? (
                  <div className="border-b border-line px-5 py-2.5 text-[12.5px] text-muted">{say(askedPapersOnWords(o.kyb.asked.at))}</div>
                ) : null}
                {o.kyb?.given?.extract && me.st.docs[o.kyb.given.extract] && (
                  <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-2.5 text-[12.5px]">
                    <span className="text-muted">{say(gaveExtractOnWords(o.kyb.given.at))}</span>
                    {LIVE && me.st.docs[o.kyb.given.extract].file?.sha256 ? <OpenFile sha256={me.st.docs[o.kyb.given.extract].file!.sha256!} label={say(UI.open)} /> : <button onClick={() => setView(o.kyb!.given!.extract!)} className={cx(btn.secondary, "px-2.5 py-1 text-[12px]")}>{say(UI.open)}</button>}
                  </div>
                )}
                <OpenAlerts o={o} />
                <Diligence o={o} onReview={(key, relevant) => { setNote(""); setReview({ org: o.id, key, relevant }); }} />
                {o.kyb && <ul className="divide-y divide-line border-t border-line py-1.5">
                  {kybKeysOf(o).map((k) => {
                    const c = o.kyb!.checks[k];
                    return (
                      <li key={k} className="flex items-start gap-3 px-5 py-2.5">
                        <CheckMark c={c} className="mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px] font-medium">{L(KYB_NAME[k])}{c.at && <span className="text-[12px] font-normal text-faint">{fmtDate(c.at, lang)}</span>}</div>
                          <div className="text-[12px] text-muted">{L(c.source)}{c.ref && <span className="ltr font-mono text-faint"> · {c.ref}</span>}</div>
                        </div>
                      </li>
                    );
                  })}
                </ul>}
                <Screened o={o} className="border-t border-line px-5 py-3" />
              </Card></div>
            );
          })}</Paged>
        <Card className="mt-6">
        <CardHeader title={say(AD_MONITORING_UI.theRulesTheChecksApply)} sub={say(AD_MONITORING_UI.fixedRulesOnWhatEach)} />
        {([["High: can't be right as given", "عالية: لا يصح كما قُدّم", "Высокий: не может быть верным в таком виде", RULES.refuse], ["Passes a check", "تجتاز فحصاً", "Проходит проверку", RULES.confirm], ["Medium: needs a look", "متوسطة: تحتاج نظرة", "Средний: требует внимания", RULES.review]] as const).map(([en, ar, ru, list]) => (
          <div key={en} className="border-b border-line last:border-b-0">
            <h3 className="bg-surface-2 px-5 py-2 text-[12.5px] font-semibold text-muted">{tx(en, ar, ru)}</h3>
            <ul className="divide-y divide-line">{list.map((r) => <li key={r.en} className="px-5 py-2.5 text-[13px]">{L(r)}</li>)}</ul>
          </div>
        ))}
      </Card>
      </>)}

      <Modal open={!!decide || !!review} onClose={close}
        title={say(review ? screeningActWords({ review: review.key }, reviewOrg?.short) : screeningActWords(decide?.clear ? "clear" : listing ? "listing" : "suspend", target?.o.short))}
        footer={<><button onClick={close} className={btn.ghost}>{say(UI.cancel)}</button><button disabled={!note.trim()} onClick={save} className={decide && !decide.clear && !listing ? btn.danger : btn.primary}>{decide ? (decide.clear ? say(AD_MONITORING_UI.clearTheAlert) : listing ? say(AD_MONITORING_UI.confirm) : say(AD_MONITORING_UI.suspend)) : say(AD_MONITORING_UI.save)}</button></>}>
        <p className="mb-3 text-[12.5px] text-muted">{review ? (review.relevant ? say(AD_MONITORING_UI.countedAsARiskIt) : say(AD_MONITORING_UI.notAConcernItNo)) : decide?.clear ? say(AD_MONITORING_UI.notTheListedPartyThe)
          : listing ? say(listingMeansWords(target!.a))
          : say(AD_MONITORING_UI.itsPeopleCanTAct)}</p>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} aria-label={say(AD_MONITORING_UI.note)} className={field}
          placeholder={review ? say(AD_MONITORING_UI.eGADifferentPerson) : decide?.clear ? say(AD_MONITORING_UI.eGADifferentCompany) : listing ? say(AD_MONITORING_UI.eGSameNameAddress) : say(AD_MONITORING_UI.reasonTheCompanyAndIts)} />
      </Modal>
      <DocModal docId={view} st={me.st} onClose={() => setView(null)} />
    </>
  );
}

type ListsStatus = { on: boolean; screened: number; matched: number; hits: number;
  lists: { id: SanctionList; published: string; entries: number; fetched_at: string | null; checked_at: string | null; error: string | null }[] };

/** The sanctions lists as Sila last fetched them, when each was published and checked, and screening again now. */
function Lists() {
  const { L, lang } = useT();
  const say = useSay();
  const [s, setS] = useState<ListsStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  useEffect(() => { api<ListsStatus>("GET", "/api/screening").then(setS).catch((e: Error) => setProblem(e.message)); }, []);
  const run = () => { setBusy(true); setProblem(""); api<ListsStatus>("POST", "/api/screening/run", {}).then(setS).catch((e: Error) => setProblem(e.message)).finally(() => setBusy(false)); };
  return (
    <Card>
      <CardHeader title={say(AD_MONITORING_UI.sanctionsLists)} sub={s?.on ? say(screenedWords(s.screened, s.hits)) : s ? say(AD_MONITORING_UI.screeningIsOff) : undefined}
        action={s?.on ? <button onClick={run} disabled={busy} className={cx(btn.secondary, "px-3 py-1.5 text-[12.5px]")}>{busy ? say(AD_MONITORING_UI.screening2) : say(AD_MONITORING_UI.screenNow)}</button> : undefined} />
      {problem && <p role="alert" className="px-5 pt-3 text-[12.5px] text-bad">{problem}</p>}
      {s && !s.lists.length ? <Empty icon="verify" title={say(AD_MONITORING_UI.notFetchedYet)} /> : (
        <ul className="divide-y divide-line">
          {(s?.lists ?? []).map((l) => (
            <li key={l.id} className="px-5 py-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13.5px] font-semibold">{L(SANCTION_LIST[l.id])}{l.entries ? <span className="text-[12px] font-normal text-muted">{say(listedWords(l.entries))}</span> : null}</div>
              <div className="mt-0.5 text-[12px] text-muted">
                {l.published ? <>{say(AD_MONITORING_UI.published)} {fmtDate(l.published, lang)}</> : say(AD_MONITORING_UI.neverFetched)}
                {l.checked_at ? <> · {say(AD_MONITORING_UI.checked)} {fmtDate(l.checked_at, lang, true)}</> : null}
              </div>
              {l.error && <p className="mt-1 text-[12px] text-bad">{say(AD_MONITORING_UI.lastFetchFailed)}: <span className="ltr">{l.error}</span></p>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
