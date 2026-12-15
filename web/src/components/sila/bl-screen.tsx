"use client";
import { viewFor } from "@/lib/sila/view";
import { declinedLinkWords, linkDoneWords, withdrawnWords } from "@/lib/sila/link-words";
import { LIVE } from "@/lib/mode";
import { Loading, useLinkState } from "@/components/live";
import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { chooseSeat, currentMe } from "@/lib/live/session";
import { useSession } from "@/lib/auth";
import { ArrowLeft, FilePen, Send } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { tidy } from "@/lib/i18n";
import { Logo } from "@/components/logo";
import { LangToggle } from "@/components/lang-toggle";
import { SignDrawer } from "@/components/sign-drawer";
import { BlFields, BlPaper } from "@/components/sila/bill";
import { blForms, blIssuePage, blKinds } from "@/lib/sila/bl-page";
import type { PageBlock } from "@/lib/sila/page";
import { BlockHeader } from "@/components/sila/page-block";
import { RulebookNote, useRulebookField } from "@/components/sila/rulebook";
import { rulebookAccepted } from "@/lib/sila/parties";
import { AgentPicker, onDay, partyOk } from "@/components/sila/sailing";
import type { NewParty } from "@/lib/sila/actions";
import { useSay, useTx } from "@/components/sila/bits";
import { blIssueWords, blStartWords } from "@/lib/sila/bl-words";
import { btn, Card, cx, DayInput, Empty, field, label } from "@/components/ui";
import { fmtDate, homeDay } from "@/lib/format";
import { agentToName, paymentOf, billRow } from "@/lib/sila/catalog";
import { blComplete } from "@/lib/sila/engine";
import { endBlAmendment, onBoardYet, saveBl, sendBlForCheck, startBl, useSila, signedAct, runSigned } from "@/lib/sila/store";
import { issuesTheBill } from "@/lib/sila/policy";
import { blEdits } from "@/lib/sila/actions";
import type { BlForm, BlKind, Me, Shipment, State } from "@/lib/sila/types";
import { isHome } from "@/lib/sila/home";
import { T_BL_SCREEN_UI } from "@/lib/sila/trade-ui";
import { UI } from "@/lib/sila/ui-words";
import { SEA_BILL_SCREEN, SEA_BILL_FIELDS } from "@/lib/sila/mode-words";
import { billAmendAsked, billAmending, billDraftOpen, billIssuedOnce, billIssuer, billStage, billVersion, draftBill } from "@/lib/sila/bills";

/**
 * The eBL's page for its issuer (research/13): the shipping line, or the forwarder for its house bill. It starts from
 * Sila's form, pre-filled from the file; the shipper checks the draft; the issuer signs it as an eBL. An amendment the
 * holder asks for comes back here. A paper bill or a sea waybill is uploaded from the request as the line or forwarder
 * issued it, so a visit for one goes back to the request. On the request link (`app/request/bl`) for an issuer not on
 * Sila; in its own account (`seat`, `app/trade/bl`) for one that has one, where it signs as its signed-in person.
 */
export function BlScreen({ token, seat }: { token: string; seat?: Me }) {
  const all = useSila();
  const router = useRouter();
  const session = useSession();
  const link = useLinkState(seat ? null : token);
  const { lang } = useT();
  const say = useSay();
  const req0 = all.requests.find((r) => r.token === token);
  // what the party the link is for may see (docs/adr/0014)
  const st = useMemo(() => (req0 ? viewFor(all, req0.to) : all), [all, req0]);
  const req = st.requests.find((r) => r.token === token);
  const s = req ? st.shipments.find((x) => x.id === req.shipment) : undefined;
  const org = req ? st.orgs[req.to] : undefined;
  const item = billRow(s);
  // an issuer with an account works in it: its link opens the bill there, at its seat at the company
  const mine = LIVE && !seat && !!org?.member && session ? currentMe()?.seats.find((x) => x.org === org!.id) : undefined;
  useEffect(() => {
    if (!mine || !s) return;
    void (async () => {
      if (currentMe()?.seat !== mine.person) await chooseSeat(mine.person);
      router.replace(`/trade/bl/?id=${encodeURIComponent(s.id)}`);
    })();
  }, [mine, s, router]);
  // who acts: the signed-in person in the account; on a link, the company (its signer is named when signing)
  const person = seat ? seat.person : org ? Object.values(st.people).find((p) => p.org === org.id && !p.left) : undefined;
  const back = seat && s ? { href: `/trade/shipment/?id=${encodeURIComponent(s.id)}`, label: say(T_BL_SCREEN_UI.backToTheShipment) } : { href: `/request/?t=${token}`, label: say(T_BL_SCREEN_UI.backToTheRequest) };
  const frame = (body: React.ReactNode) => seat ? <div className="min-w-0">{body}</div> : (
    <main className="min-h-screen bg-ice text-fg">
      <header className="relative z-30 border-b border-line bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-[60px] max-w-[1180px] items-center gap-3 px-4 sm:px-8">
          <Logo lang={lang} size="sm" />
          <LangToggle wrap="ms-auto" className="rounded-lg text-muted hover:bg-surface-2" />
        </div>
      </header>
      <div className="mx-auto max-w-[1180px] px-4 pb-16 pt-6 sm:px-8">{body}</div>
    </main>
  );
  if (LIVE && !link.ready && !link.failed) return <Loading />;
  if (mine) return <Loading />;
  // a link that ended says why, as a party's own screen does
  if (link.failed === "file_cancelled") return frame(<Card><Empty icon="inbox" title={say(T_BL_SCREEN_UI.thisShipmentWasCancelled)} sub={say(T_BL_SCREEN_UI.nothingMoreIsNeededFrom)} /></Card>);
  if (link.failed === "link_done") return frame(<Card><Empty icon="inbox" title={say(linkDoneWords().title)} sub={say(linkDoneWords().sub)} /></Card>);
  if (link.failed === "link_withdrawn") { const w = withdrawnWords(); return frame(<Card><Empty icon="inbox" title={say(w.title)} sub={say(w.sub)} /></Card>); }
  if (link.failed === "link_declined") { const w = declinedLinkWords(); return frame(<Card><Empty icon="inbox" title={say(w.title)} sub={say(w.sub)} /></Card>); }
  if (link.failed === "link_closed") return frame(<Card><Empty icon="inbox" title={say(T_BL_SCREEN_UI.thisLinkNoLongerWorks)} sub={say(T_BL_SCREEN_UI.youAreNoLongerOn)} /></Card>);

  if (!req || !s || !org || !person || !item || item.owner !== org.id && billIssuer(s) !== org.id) return frame(<Card><Empty icon="inbox" title={say(T_BL_SCREEN_UI.thisLinkIsNotValid)} sub={say(T_BL_SCREEN_UI.itMayHaveExpiredOr)} /></Card>);
  return frame(<>
    <Link href={back.href} className="-mt-2 mb-2 inline-flex items-center gap-1.5 py-2 text-[13px] text-muted hover:text-fg"><ArrowLeft className="size-4" />{back.label}</Link>
    {draftBill(s) && (billIssuedOnce(s) || s.billKind === "ebl") ? <Editor key={`${billStage(s)}-${billVersion(s)}`} s={s} st={st} org={org.id} person={person} />
      : s.billKind === "ebl" ? <Start s={s} st={st} org={org.id} person={person.id} /> : <ToRequest href={back.href} />}
  </>);
}

/** Starting the eBL: Sila's form, pre-filled from the file (in the live product it opens straight away). */
function Start({ s, st, org, person }: { s: Shipment; st: State; org: string; person: string }) {
  const say = useSay();
  const started = useRef(false);
  useEffect(() => {
    if (!LIVE || started.current) return;
    started.current = true;
    startBl({ org, person }, s.id, "form");
  }, [org, person, s.id]);
  return (
    <div className="mx-auto max-w-[760px]">
      <h1 className="title text-[24px] sm:text-[28px]">{say(blStartWords(st, s))}</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-muted">{say(SEA_BILL_SCREEN.preFilled)}</p>
      {!LIVE && <button onClick={() => startBl({ org, person }, s.id, "form")} className={cx(btn.primary, "mt-6")}><FilePen className="size-4" />{say(T_BL_SCREEN_UI.fillInTheForm)}</button>}
    </div>
  );
}

/** Not an eBL, or nothing to amend: back to the request, where the bill is uploaded. */
function ToRequest({ href }: { href: string }) {
  const router = useRouter();
  useEffect(() => { router.replace(href); }, [router, href]);
  return <Loading />;
}

/** The draft, its check by the shipper, and issuing it. */
function Editor({ s, st, org, person }: { s: Shipment; st: State; org: string; person: Me["person"] }) {
  const { L, lang } = useT();
  const tx = useTx(), say = useSay();
  const bl = draftBill(s)!, stage = billStage(s);
  // the forms it may be issued in, with what each means (bl-page.ts blKinds)
  const kinds = blKinds(s, !!bl.toOrder, bl.consignee);
  const [f, setF] = useState<BlForm>(bl);
  // the draft the server made from the whole file (this browser sees only the issuer's part of it, so the one started
  // here can lack the shipper's packing list) is the form, until the issuer edits it
  const edited = useRef(false);
  useEffect(() => { if (!edited.current) setF(bl); }, [bl]);
  const kindOf = (k: BlKind) => ({ name: say(kinds[k].name), hint: say(kinds[k].hint) });
  // the forms it may be issued in, and the one the deal suggests (bl-page.ts blForms)
  const { offered, suggested } = blForms(st, { ...s, bl }, org);
  const [kind, setKind] = useState<BlKind>(bl.kind ?? suggested);
  // issuing signs Sila's eBL Rulebook for the issuer's company too, once a version (eBL Rulebook, 2.2)
  const needsRulebook = !rulebookAccepted(st.orgs[org]);
  const rulebookField = useRulebookField(st.orgs[org]);
  const [sign, setSign] = useState(false);
  const [saved, setSaved] = useState(false);
  // issuing before the shipper approved the draft: the issuer's call, recorded on the file
  const [early, setEarly] = useState(false);
  // declining an amendment the holder asked: its reason (eBL Rulebook, 11.3)
  const [decline, setDecline] = useState<string | null>(null);
  // the agent at the port of discharge, who issues the delivery order: the line's, or a forwarder abroad's (a forwarder
  // in Russia issues its house bill's itself)
  const [agent, setAgent] = useState<string | NewParty | undefined>(undefined);
  // the day on board as the issuer states it at issue: the draft's, unless the goods went on board another day
  const [boardDay, setBoardDay] = useState(bl.onBoard ? homeDay(bl.onBoard) : "");
  const boarded = boardDay ? onDay(bl.onBoard || s.etd, boardDay) : bl.onBoard;
  const asksAgent = LIVE && agentToName(s) && !(bl.house && isHome(st.orgs[org].country));
  const actor = { org, person: person.id };
  const set = (p: Partial<BlForm>) => { edited.current = true; setF((x) => ({ ...x, ...p })); setSaved(false); };
  const bw = blIssueWords(st, { ...s, bl }, org);
  const amending = billAmending(s);
  const editable = issuesTheBill(s, actor) && billDraftOpen(s);
  // the approved draft as it will be issued: with the day on board the issuer states at issue
  const shown = !editable && !amending && boarded !== bl.onBoard ? { ...f, onBoard: boarded ?? f.onBoard } : f;
  const ok = blComplete(f);
  const eblBlocked = say(bw.eblBlocked);
  const pay = paymentOf(s);

  // the page as its model lays it out (bl-page.ts blIssuePage): what it is, where the draft stands, issuing it, the form,
  // the bill as it will be issued; each said once
  const page = blIssuePage(st, { ...s, bl }, org, { early, offered, suggested, pay: pay?.k });

  const draw = (b: PageBlock) => {
    switch (b.id) {
      case "the heading": return (<>
        {b.title && <h1 className="title text-[22px] sm:text-[26px]">{say(b.title)} <span className="ltr font-mono text-[15px] font-normal text-muted">{bl.number}</span></h1>}
        <p className="mt-1 text-[13.5px] text-muted"><span className="ltr font-mono">{s.id}</span> · {L(s.goods)}</p>
      </>);
      case "where it stands": return (<>
        {b.line && <Card className={cx("px-5 py-4 text-[13.5px]", stage === "changes" ? "border-warn/40" : stage === "approved" ? "border-ok/40" : "")}>{tidy(say(b.line))}</Card>}
        {stage === "checking" && !early && <button onClick={() => setEarly(true)} className={btn.secondary}>{say(bw.early)}</button>}
        {amending && billAmendAsked(s) && (decline === null
          ? <button onClick={() => setDecline("")} className={btn.secondary}>{say(T_BL_SCREEN_UI.declineTheAmendment)}</button>
          : <Card className="space-y-2 px-5 py-4">
              <label htmlFor="bl-decline" className="block text-[13px] font-medium">{say(T_BL_SCREEN_UI.whyYouDeclineIt)}</label>
              <textarea id="bl-decline" rows={2} value={decline} onChange={(x) => setDecline(x.target.value)} className={field} />
              <p className="text-[12px] text-muted">{say(T_BL_SCREEN_UI.theBillStandsAsIssued)}</p>
              <div className="flex gap-2"><button disabled={!decline.trim()} onClick={() => { endBlAmendment(actor, s.id, decline); setDecline(null); }} className={btn.primary}>{say(T_BL_SCREEN_UI.decline)}</button><button onClick={() => setDecline(null)} className={btn.secondary}>{say(UI.cancel)}</button></div>
            </Card>)}
      </>);
      case "issue it": return (
        <Card>
          <BlockHeader title={b.title} sub={b.line} />
          <div className="space-y-2 px-5 py-4">
            {(b.rows ?? []).map((r) => {
              const k = r.key as BlKind, off = r.kind === "blocked";
              return (
                <label key={k} className={cx("flex items-start gap-3 rounded-xl border px-4 py-3 text-[13px]", off ? "cursor-not-allowed opacity-60" : "cursor-pointer", kind === k ? "border-sea-400 bg-white ring-2 ring-sea-400/15" : "border-line bg-surface-solid/60")}>
                  <input type="radio" name="bl-kind" disabled={off} checked={kind === k} onChange={() => setKind(k)} className="mt-0.5 accent-sea-500" />
                  <span><span className="block font-semibold">{say(r.heading)}{r.kind === "suggested" ? <span className="font-normal text-muted"> · {say(T_BL_SCREEN_UI.suggested)}</span> : null}</span>{r.line && <span className="text-muted">{say(r.line)}</span>}</span>
                </label>
              );
            })}
            {asksAgent && <div className="pt-2"><AgentPicker id="bl-agent" mode="sea" s={s} value={agent} onChange={setAgent} st={st} title={say(SEA_BILL_SCREEN.dischargeAgent)} /></div>}
            {kind === "ebl" && <RulebookNote org={st.orgs[org]} className="pt-1 text-[12.5px] text-muted" />}
            {/* the day the goods actually went on board: the draft's day was planned (UCP 600 Art. 20(a)(ii)) */}
            {!amending && <div className="pt-2"><label className={label} htmlFor="bl-onboard-at">{say(T_BL_SCREEN_UI.shippedOnBoard)}</label>
              <DayInput id="bl-onboard-at" value={boardDay} onChange={(e) => setBoardDay(e.target.value)} className={field} /></div>}
            <button disabled={(kind === "ebl" && !!eblBlocked) || !partyOk(agent) || !onBoardYet({ onBoard: boarded })} onClick={() => setSign(true)} className={cx(btn.primary, "mt-2 w-full")}>{say(T_BL_SCREEN_UI.signAndIssue)}</button>
            {!onBoardYet({ onBoard: boarded }) && <p className="text-[12.5px] text-muted">{say(bw.onBoard(boarded!))}</p>}
          </div>
        </Card>
      );
      case "the form": return (
        <Card className="p-5">
          <BlFields f={shown} set={set} s={s} st={st} readOnly={!editable} titleFixed={amending} />
          {editable && (
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-5">
              <button onClick={() => { saveBl(actor, s.id, blEdits(f)); setSaved(true); }} className={btn.secondary}>{saved ? say(T_BL_SCREEN_UI.saved) : say(T_BL_SCREEN_UI.save)}</button>
              {amending
                ? <button disabled={!ok} onClick={() => { saveBl(actor, s.id, blEdits(f)); setSign(true); }} className={btn.primary}>{say(bw.reissue)}</button>
                : <button disabled={!ok} onClick={() => { saveBl(actor, s.id, blEdits(f)); sendBlForCheck(actor, s.id); }} className={btn.primary}><Send className="size-4" />{say(bw.send)}</button>}
              {!ok && <span className="text-[12.5px] text-muted">{say(SEA_BILL_SCREEN.firstNeeds)}</span>}
            </div>
          )}
        </Card>
      );
      case "the bill as issued": return (<>
        {b.title && <div className="mb-2 text-[13px] font-semibold">{say(b.title)}</div>}
        <BlPaper f={shown} st={st} kind={stage === "approved" || early ? kind : bl.kind ?? kind} />
      </>);
    }
  };
  // (the heading over the page; the bill as it will be issued beside the rest)
  const drawn = (where: "top" | "main" | "side") => page.filter((b) => b.shown && (b.id === "the heading" ? "top" : b.id === "the bill as issued" ? "side" : "main") === where).map((b) => <Fragment key={b.id}>{draw(b)}</Fragment>);
  return (
    <>
      {/* the page as its model lays it out */}
      {drawn("top")}
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,480px)]">
        <div className="min-w-0 space-y-5">{drawn("main")}</div>
        <div className="xl:sticky xl:top-6 xl:self-start">{drawn("side")}</div>
      </div>
      <SignDrawer open={sign} onClose={() => setSign(false)} tone="company" act={() => signedAct("issueBl", s.id, amending ? bl.kind ?? kind : kind, needsRulebook, asksAgent ? agent : undefined, !amending && boarded !== bl.onBoard ? boarded : undefined)}
        signer={{ name: person.name, role: person.role, org: st.orgs[org].name, unnamed: person.unnamed, country: st.orgs[org].country }}
        title={say(bw.signTitle(kind))}
        fields={[{ label: say(T_BL_SCREEN_UI.number), value: bl.number, mono: true }, { label: say(T_BL_SCREEN_UI.shipment), value: s.id, mono: true }, { label: say(T_BL_SCREEN_UI.issuedAs), value: kindOf(amending ? bl.kind ?? kind : kind).name }, ...(!amending && stage !== "approved" ? [{ label: say(T_BL_SCREEN_UI.draft), value: say(bw.notApproved) }] : []), { label: say(T_BL_SCREEN_UI.to), value: L(st.orgs[bl.shipper]?.name ?? { en: "" }) }, { label: say(SEA_BILL_FIELDS.vessel), value: `${f.vessel} · ${f.voyage}` }, ...(!amending && boarded ? [{ label: say(T_BL_SCREEN_UI.shippedOnBoard), value: fmtDate(boarded, lang) }] : []), ...(kind === "ebl" ? rulebookField : [])]}
        confirmLabel={amending ? say(T_BL_SCREEN_UI.reissue) : say(T_BL_SCREEN_UI.issue)}
        onSigned={(a) => runSigned(actor, a)} />
    </>
  );
}

