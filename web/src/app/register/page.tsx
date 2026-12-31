"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, BriefcaseBusiness, Building2, type LucideIcon } from "lucide-react";
import { enterAs, HOME, useSession } from "@/lib/auth";
import { registerCompany, useSila } from "@/lib/sila/store";
import { useT } from "@/components/i18n-provider";
import { Logo } from "@/components/logo";
import { LangToggle } from "@/components/lang-toggle";
import { btn, Card, cx, field, label } from "@/components/ui";
import { LIVE } from "@/lib/mode";
import { api } from "@/lib/live/api";
import { Done, PasswordField, Problem, problemText } from "@/components/live/auth";
import type { Bi } from "@/lib/i18n";
import { TermsLine, WithRefs } from "@/components/sila/bits";
import { appointedYouWords, confirmLinkSentWords, invitedBrokerageWords, invitedToAppointWords, invitedYouAsBrokerWords, passwordForWords, passwordShortWords, stillNeededWords } from "@/lib/sila/org-words";
import { innGiven, validOgrn } from "@/lib/sila/parties";
import { DOC } from "@/lib/sila/catalog";
import { deskOfKind } from "@/lib/sila/policy";
import { A_REGISTER_UI } from "@/lib/sila/account-ui";
import { UI } from "@/lib/sila/ui-words";

type Kind = "trading" | "broker";

/**
 * Registration for the companies that work in Sila, in two steps: the company and the person who signs for it here;
 * then, signed in, the company's papers (FinishRegistering), given once and kept on its account. A trading company or a
 * customs brokerage starts work once they are in, while Sila checks them. Customs officers don't register: the head of
 * their post gives them access.
 */
export default function Register() {
  return <Suspense fallback={<main className="min-h-screen bg-ice" />}><Inner /></Suspense>;
}

function Inner() {
  const s = useSession();
  const { L, lang } = useT();
  const router = useRouter();
  const tx = (en: string, ru?: string) => (lang === "ru" && ru !== undefined ? ru : en);
  const say = (w: { en: string; ru?: string }) => tx(w.en, w.ru);
  // an invitation: the company a broker (its client) or an importer (its broker) created, waiting to be completed
  const st = useSila();
  const params = useSearchParams();
  const invite = params.get("invite") ?? "";
  // a link for one kind of company ("Register your brokerage"): straight to its form
  const asked: Kind | "" = params.get("kind") === "broker" ? "broker" : params.get("kind") === "trading" ? "trading" : "";
  // live mode: the invitation is a token, and the server says which company it is for and who invited it
  const [liveInv, setLiveInv] = useState<{ kind: string; email: string; org: Bi | null; orgName: Bi | null; by: Bi | null; signed?: boolean } | null>(null);
  const [invState, setInvState] = useState<"loading" | "ok" | "bad">(LIVE && invite ? "loading" : "ok");
  useEffect(() => {
    if (!LIVE || !invite) return;
    api<{ kind: string; email: string; org: Bi | null; orgName: Bi | null; by: Bi | null; signed?: boolean }>("GET", `/api/auth/invite?token=${encodeURIComponent(invite)}`)
      .then((r) => {
        if (r.kind !== "client" && r.kind !== "broker") { setInvState("bad"); return; }
        setLiveInv(r); setInvState("ok"); setKind(r.kind === "broker" ? "broker" : "trading");
        setF((x) => ({ ...x, name: x.name || r.orgName?.en || "", email: x.email || r.email }));
      })
      .catch(() => setInvState("bad"));
  }, [invite]);
  const inv = LIVE ? (liveInv ? { id: "", name: liveInv.orgName ?? { en: liveInv.email }, email: liveInv.email, kind: liveInv.kind === "broker" ? "broker" : "trading" } : undefined)
    : invite && st.orgs[invite] && !st.orgs[invite].member && (st.orgs[invite].kind === "trading" || st.orgs[invite].kind === "broker") ? st.orgs[invite] : undefined;
  // who invited: the broker of an invited client, or the importer of an invited broker
  const by = LIVE || !inv ? undefined : inv.kind === "broker" ? st.orgs[st.mandates.find((m) => m.broker === inv.id && m.state === "pending")?.importer ?? ""]
    : st.orgs[st.mandates.find((m) => m.importer === inv.id && m.state === "pending")?.broker ?? ""];
  // the kind the link decides (an invitation's, or the one asked for): no choosing then
  const fixed: Kind | "" = inv ? (inv.kind === "broker" ? "broker" : "trading") : asked;
  const [kind, setKind] = useState<Kind | "">(fixed);
  // (a brokerage invited by its e-mail alone goes by it until it names itself here: no name filled in for it)
  const [f, setF] = useState({ name: inv && inv.name.en !== inv.email ? inv.name.en : "", cr: "", city: "", email: inv?.email ?? "", licence: "", customsCode: "", person: "", role: "", personEmail: "" });
  const [consent, setConsent] = useState(false);
  const [pw, setPw] = useState({ a: "", b: "" });
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  useEffect(() => { if (!LIVE && s === null) router.replace("/login/"); }, [s, router]);
  if (!LIVE && !s) return <main className="min-h-screen bg-ice" />;

  // the papers the next step asks for (parties.ts partyPapers): the state register's extract, the signatory's authority, and
  // for a customs representative its entry in the register
  const needs = kind === "broker"
    ? [say(DOC.CR.name), say(A_REGISTER_UI.customsBrokerLicenceGeneralAdministration), say(DOC.SIG.name)]
    : [say(DOC.CR.name), say(DOC.SIG.name)];
  // what's still missing, said beside the button rather than a button that does nothing
  const missing = [
    !kind && say(A_REGISTER_UI.theKindOfCompany),
    !f.name.trim() && say(A_REGISTER_UI.theCompanySLegalName),
    !f.cr.trim() ? say(A_REGISTER_UI.theCommercialRegistrationNumber) : !validOgrn(f.cr) && say(A_REGISTER_UI.aValidOgrn),
    f.city.trim().length < 2 && say(A_REGISTER_UI.theRegisteredAddress),
    kind === "broker" && !f.licence.trim() && say(A_REGISTER_UI.theCustomsBrokerLicenceNumber),
    !!kind && (!f.customsCode.trim() ? say(A_REGISTER_UI.theCustomsCode) : !innGiven(f.customsCode) && say(A_REGISTER_UI.aValidInn)),
    !f.email.includes("@") && say(A_REGISTER_UI.theCompanyEMail),
    // (the section names the authorised signatory for either kind of company: never "the head", by-hand review 29 Nov)
    !f.person.trim() && say(A_REGISTER_UI.theSignatorySName),
    !f.personEmail.includes("@") && say(A_REGISTER_UI.theirEMail),
    // (their consent to the processing of their personal data, 152-ФЗ ст. 9; audit R2-06)
    !consent && say(A_REGISTER_UI.theConsent),
    LIVE && pw.a.length < 12 && say(passwordShortWords(pw.a.length)),
    LIVE && pw.a.length >= 12 && pw.a !== pw.b && say(A_REGISTER_UI.theSamePasswordAgain),
  ].filter((x): x is string => !!x);
  const ok = missing.length === 0;
  const submitLive = async () => {
    setPending(true); setProblem(null);
    try {
      await api("POST", "/api/auth/register", { kind, company: { name: f.name, cr: f.cr, city: f.city, email: f.email, licence: f.licence, customsCode: f.customsCode }, person: { name: f.person, role: f.role, email: f.personEmail }, consent, password: pw.a, invite: invite || undefined, lang });
      setSent(true);
    } catch (e) { setProblem(problemText(e, tx)); }
    setPending(false);
  };
  const submit = async () => {
    const r = await registerCompany({ kind: kind as Kind, name: f.name, cr: f.cr, city: f.city, email: f.email, licence: f.licence, customsCode: f.customsCode, person: { name: f.person, role: f.role, email: f.personEmail }, consent }, inv?.id);
    const ws = deskOfKind(kind as Kind);
    if (!r) return;
    enterAs(ws, r.org, r.person);
    // signed in: the company's papers next (the workspace asks for them before anything else), then, invited by a
    // broker, signing its appointment
    router.push(inv && kind === "trading" ? "/trade/partners/" : HOME[ws]);
  };
  const choice = (k: Kind, Icon: LucideIcon, title: string, desc: string) => (
    <button onClick={() => setKind(k)} className={cx("flex items-start gap-3 rounded-xl border px-4 py-4 text-start transition", kind === k ? "border-sea-400 bg-white shadow-[0_8px_24px_-16px_rgb(6_18_42/0.35)] ring-2 ring-sea-400/20" : "border-line bg-surface-solid/60 hover:border-line-strong")}>
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent-soft text-sea-600"><Icon className="size-[18px]" strokeWidth={1.75} /></span>
      <span><span className="block text-[14.5px] font-semibold text-fg">{title}</span><span className="mt-0.5 block text-[12.5px] text-muted">{desc}</span></span>
    </button>
  );
  // (the person's e-mail is the account's username: a browser's password manager pairs it with the new password below)
  const input = (k: keyof typeof f, lab: string, opts: { ltr?: boolean; placeholder?: string } = {}) => (
    <div><label className={label} htmlFor={`r-${k}`}>{lab}</label><input id={`r-${k}`} value={f[k]} onChange={(e) => set({ [k]: e.target.value })} placeholder={opts.placeholder}
      {...(k === "personEmail" ? { type: "email", name: "username", autoComplete: "username" } : k === "email" ? { type: "email" } : {})} className={cx(field, opts.ltr && "ltr")} /></div>
  );

  return (
    <main className="min-h-screen bg-ice text-fg">
      <header className="relative z-30 border-b border-line bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-[60px] max-w-[880px] items-center gap-3 px-4 sm:px-8">
          <Logo lang={lang} size="sm" />
          <LangToggle wrap="ms-auto" className="rounded-lg text-muted hover:bg-surface-2" />
        </div>
      </header>
      <div className="mx-auto max-w-[880px] px-4 pb-16 pt-8 sm:px-8">
        <Link href={LIVE ? "/login/" : "/workspaces/"} className="-mt-2 mb-2 inline-flex items-center gap-1.5 py-2 text-[13px] text-muted hover:text-fg"><ArrowLeft className="size-4" />{LIVE ? say(UI.signIn) : say(A_REGISTER_UI.workspaces)}</Link>
        <h1 className="title text-[24px] sm:text-[28px]">{fixed === "broker" ? say(A_REGISTER_UI.registerYourBrokerage) : say(A_REGISTER_UI.registerYourCompany)}</h1>
        {/* (no line for who registers when nobody invited: the owner, c44 and c95) */}
        {(fixed === "broker" || fixed === "trading") && <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted">{fixed === "broker" ? say(A_REGISTER_UI.yourCompanySPapersCome) : say(A_REGISTER_UI.yourCompanySPapersCome2)}</p>}

        {inv && by && inv.kind !== "broker" && <p className="mt-4 rounded-xl border border-sea-200 bg-white px-4 py-3 text-[13.5px] leading-relaxed">{say(invitedToAppointWords(L(by.name)))}</p>}
        {inv && by && inv.kind === "broker" && <p className="mt-4 rounded-xl border border-sea-200 bg-white px-4 py-3 text-[13.5px] leading-relaxed">{say(invitedBrokerageWords(L(by.name), L(inv.name), L(by.short)))}</p>}
        {LIVE && liveInv && liveInv.kind !== "broker" && <p className="mt-4 rounded-xl border border-sea-200 bg-white px-4 py-3 text-[13.5px] leading-relaxed">{liveInv.by
          ? say(invitedToAppointWords(L(liveInv.by)))
          : say(A_REGISTER_UI.yourCustomsBrokerInvitedYou)}</p>}
        {LIVE && liveInv && liveInv.kind === "broker" && <p className="mt-4 rounded-xl border border-sea-200 bg-white px-4 py-3 text-[13.5px] leading-relaxed">{liveInv.by && liveInv.signed
          // signed as it invited the brokerage: the appointment waits for its answer once it has registered
          ? say(appointedYouWords(L(liveInv.by)))
          : liveInv.by
          ? say(invitedYouAsBrokerWords(L(liveInv.by)))
          : say(A_REGISTER_UI.aClientInvitedYouTo)}</p>}
        {LIVE && invite && invState === "bad" && <p className="mt-4 rounded-xl border border-line bg-white px-4 py-3 text-[13.5px] leading-relaxed">{say(A_REGISTER_UI.thisInvitationLinkIsNo)}</p>}
        {sent ? <Card className="mt-6 p-5 sm:p-6"><Done title={say(A_REGISTER_UI.checkYourEMail)}><p className="mt-1 text-muted"><WithRefs text={say(confirmLinkSentWords(f.personEmail))} /></p>
          <ul className="mt-2 list-disc space-y-1 ps-5 text-[13px] text-fg">{needs.map((n) => <li key={n}>{n}</li>)}</ul></Done></Card> :
        <Card className="mt-6 space-y-6 p-5 sm:p-6">
          {!fixed && invState !== "loading" && (
            <section>
              <h2 className="text-[16px] font-semibold">{say(A_REGISTER_UI.whatKindOfCompany)}</h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {choice("trading", Building2, say(A_REGISTER_UI.tradingCompany), say(A_REGISTER_UI.youImportGoodsOpenShipments))}
                {choice("broker", BriefcaseBusiness, say(A_REGISTER_UI.customsBrokerage), say(A_REGISTER_UI.youClearGoodsForClients))}
              </div>
            </section>
          )}

          {kind && <>
            <section>
              <h2 className="text-[16px] font-semibold">{say(A_REGISTER_UI.theCompany)}</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">{input("name", say(A_REGISTER_UI.legalNameAsOnThe))}</div>
                {input("cr", say(A_REGISTER_UI.commercialRegistrationNumber), { ltr: true, placeholder: "1027700000000" })}
                {/* (a customs representative's number in the register; an importer needs no licence to import) */}
                {kind === "broker" && input("licence", say(A_REGISTER_UI.customsBrokerLicenceNumber), { ltr: true })}
                {input("customsCode", say(A_REGISTER_UI.customsCodeFromRegisteringWith), { ltr: true })}
                {input("email", say(A_REGISTER_UI.companyEMail), { ltr: true })}
                <div className="sm:col-span-2">{input("city", say(A_REGISTER_UI.registeredAddressAsOnThe), { placeholder: say(A_REGISTER_UI.block2Street21Building) })}</div>
              </div>
            </section>
            <section>
              <h2 className="text-[16px] font-semibold">{kind === "broker" ? say(A_REGISTER_UI.theLicensedBroker) : say(A_REGISTER_UI.whoSignsForTheCompany)}</h2>
              <p className="mt-1 text-[13px] text-muted">{kind === "broker" ? say(A_REGISTER_UI.theyApproveDeclarationsAndRun) : say(A_REGISTER_UI.theySignForTheCompany)}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {input("person", say(A_REGISTER_UI.fullName))}
                {input("role", say(A_REGISTER_UI.role), { placeholder: kind === "broker" ? say(A_REGISTER_UI.licensedBroker) : say(A_REGISTER_UI.generalManager) })}
                {input("personEmail", say(A_REGISTER_UI.eMail), { ltr: true })}
              </div>
            </section>
            {LIVE && <section>
              <h2 className="text-[16px] font-semibold">{say(A_REGISTER_UI.yourPassword)}</h2>
              <p className="mt-1 text-[13px] text-muted">{say(passwordForWords(f.personEmail))}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div><label htmlFor="r-pw" className={label}>{say(A_REGISTER_UI.password)}</label><PasswordField id="r-pw" auto="new-password" value={pw.a} onChange={(v) => setPw((x) => ({ ...x, a: v }))} /></div>
                <div><label htmlFor="r-pw2" className={label}>{say(A_REGISTER_UI.again)}</label><PasswordField id="r-pw2" auto="new-password" value={pw.b} onChange={(v) => setPw((x) => ({ ...x, b: v }))} /></div>
              </div>
            </section>}
            <section>
              <h2 className="text-[16px] font-semibold">{say(A_REGISTER_UI.nextYourCompanySPapers)}</h2>
              <p className="mt-1 text-[13px] text-muted">{LIVE ? say(A_REGISTER_UI.onceYouVeConfirmedYour) : say(A_REGISTER_UI.straightAfterThisBeforeAnything)}</p>
              <ul className="mt-3 list-disc space-y-1 ps-5 text-[13px] text-fg">{needs.map((n) => <li key={n}>{n}</li>)}</ul>
            </section>
            {/* (the signatory's consent to the processing of their personal data, its own document: 152-ФЗ ст. 9; audit R2-06, audit 3 BS-09) */}
            <label className="flex items-start gap-2.5 text-[13px] text-fg">
              <input id="r-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-sea-600" />
              <span>{say(A_REGISTER_UI.iConsent)} <a href="/consent/" target="_blank" className="text-sea-700 underline underline-offset-2">{say(A_REGISTER_UI.consentToProcessing)}</a></span>
            </label>
            {LIVE && <Problem text={problem} />}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <button disabled={!ok || pending} onClick={LIVE ? submitLive : submit} className={btn.primary}>{say(A_REGISTER_UI.registerAndStart)}</button>
              {!ok && <p className="w-full text-[12.5px] text-warn">{say(stillNeededWords(missing))}</p>}
              <TermsLine act="register" className="w-full" />
            </div>
          </>}
        </Card>}
      </div>
    </main>
  );
}
