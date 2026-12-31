"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { AlertCircle, ArrowRight, CircleCheck, Eye, EyeOff, Loader2 } from "lucide-react";
import { useSession } from "@/lib/auth";
import { api, ApiError } from "@/lib/live/api";
import { passwordSignIn, signInUrl, withLang } from "@/lib/live/session";
import { useT } from "@/components/i18n-provider";
import type { Bi } from "@/lib/i18n";
import { Logo } from "@/components/logo";
import { LangToggle } from "@/components/lang-toggle";
import { btn, cx, field, label } from "@/components/ui";
import { domainOnlyWords, weakPasswordWords } from "@/lib/sila/org-words";
import { A_AUTH_UI } from "@/lib/sila/account-ui";
import { UI } from "@/lib/sila/ui-words";

// Live mode's account screens: confirming an e-mail, a forgotten password, an invitation, and where Keycloak's
// sign-in sends people back with a reason (docs/adr/0015). Plain, short, one thing per screen.

export function useTx() {
  const { lang } = useT();
  // (the same function while the language stays: the account page's effects that use it run once)
  return useCallback((en: string, ru?: string) => (lang === "ru" && ru !== undefined ? ru : en), [lang]);
}
/** A sentence the rules core says (its words functions), in the reader's language. */
export function useSay() {
  const tx = useTx();
  return useCallback((w: Bi) => tx(w.en, w.ru), [tx]);
}

/** The server's password rules (server/src/auth/passwords.ts), in Russian. */
const WEAK_RU: Record<string, string> = {
  "at least 12 characters": "не менее 12 символов",
  "at most 200 characters": "не более 200 символов",
  "not one character repeated": "не из одного повторяющегося символа",
  "not your e-mail name": "не совпадающий с именем в адресе электронной почты",
  "not a common password": "не из числа распространенных паролей",
};
/** What the server's refusal means, in words. */
export function problemText(e: unknown, tx: (en: string, ru?: string) => string): string {
  const say = (w: { en: string; ru?: string }) => tx(w.en, w.ru);
  const code = e instanceof ApiError ? e.code : "network";
  const detail = e instanceof ApiError ? e.message : "";
  switch (code) {
    case "email_not_verified": return say(A_AUTH_UI.confirmYourEMailAddress);
    case "too_many_attempts": return say(A_AUTH_UI.tooManyAttemptsWaitA);
    case "disabled": return say(A_AUTH_UI.thisAccountIsSwitchedOff);
    case "weak_password": return tx(weakPasswordWords(detail, WEAK_RU[detail]).en, weakPasswordWords(detail, WEAK_RU[detail]).ru);
    case "email_taken": return say(A_AUTH_UI.anAccountWithThisE);
    case "link_expired": case "invitation_expired": return say(A_AUTH_UI.thisLinkHasExpiredOr);
    case "licence_needed": return say(A_AUTH_UI.giveTheLicenceNumberThe);
    case "company_exists": return say(A_AUTH_UI.companyAlreadyOnSila);
    case "customs_code_needed": return say(A_AUTH_UI.giveTheCompanySCustoms);
    case "invitation_kind": return say(A_AUTH_UI.thisInvitationIsForAnother);
    case "already_claimed": return say(A_AUTH_UI.thisCompanyAlreadyHasAn);
    case "invalid": return say(A_AUTH_UI.someDetailsAreMissingOr);
    // asking to join customs from a head's link (join/page.tsx)
    case "link_not_found": return say(A_AUTH_UI.thisLinkIsnTRight);
    case "join_closed": return say(A_AUTH_UI.thisLinkNoLongerOpens);
    case "join_expired": return say(A_AUTH_UI.thisLinkHasExpiredOr2);
    case "join_domain_only": return tx(domainOnlyWords(detail).en, domainOnlyWords(detail).ru);
    case "already_on_team": return say(A_AUTH_UI.someoneThereAlreadyHasThis);
    case "join_waiting": return say(A_AUTH_UI.youHaveAlreadyAskedThe);
    case "join_full": return say(A_AUTH_UI.tooManyAreWaitingOn);
    case "network": case "unavailable": return say(A_AUTH_UI.silaCanTBeReached);
    default: return detail || say(A_AUTH_UI.somethingWentWrongTryAgain);
  }
}

export function Problem({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-bad/25 bg-bad-soft px-3.5 py-3 text-[13px] text-bad">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />{text}
    </div>
  );
}

export function Done({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-ok/25 bg-ok-soft px-3.5 py-3 text-[13px] text-fg">
      <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" /><div><div className="font-semibold">{title}</div>{children}</div>
    </div>
  );
}

export function PasswordField({ id, name, auto, value, onChange }: { id: string; name?: string; auto: "current-password" | "new-password"; value?: string; onChange?: (v: string) => void }) {
  const [show, setShow] = useState(false);
  const say = useSay();
  return (
    <div className="relative">
      <input id={id} name={name ?? id} type={show ? "text" : "password"} autoComplete={auto} required className={cx(field, "pe-11")}
        {...(onChange ? { value: value ?? "", onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value) } : {})} />
      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? say(A_AUTH_UI.hidePassword) : say(A_AUTH_UI.showPassword)}
        className="absolute inset-y-0 end-0 flex items-center px-3.5 text-faint hover:text-fg">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
    </div>
  );
}

/** Why Keycloak's sign-in came back without a session (routes/oidc.ts sends the reason). */
function signInProblem(code: string, tx: (en: string, ru?: string) => string) {
  const say = (w: { en: string; ru?: string }) => tx(w.en, w.ru);
  switch (code) {
    case "email_not_verified": return say(A_AUTH_UI.confirmYourEMailAddress);
    case "no_account": return say(A_AUTH_UI.thereSNoSilaAccount);
    case "second_factor_needed": return say(A_AUTH_UI.yourWorkAtSilaNeeds);
    case "sign_in_expired": return say(A_AUTH_UI.thatSignInTookToo);
    case "sign_in_unavailable": return say(A_AUTH_UI.signInIsnTAvailable);
    default: return say(A_AUTH_UI.signInDidnTFinish);
  }
}

/**
 * Live mode's sign-in: Keycloak's page, in Sila's look (docs/adr/0015). Signed out, the browser goes straight there;
 * when Keycloak sent it back with a reason, the reason shows here with a way to try again.
 */
/** Nothing to subscribe to: whether the page has mounted is all that is read (useSyncExternalStore). */
const noop = () => () => {};

export function LiveLoginForm({ passwordForm }: { passwordForm?: React.ReactNode }) {
  const tx = useTx(), say = useSay();
  const { lang } = useT();
  const s = useSession();
  // the platform's accounts sign in here with a password while Keycloak isn't set up: no Keycloak to go to
  const [byPassword, setByPassword] = useState<boolean | undefined>(undefined);
  useEffect(() => { void passwordSignIn().then(setByPassword); }, []);
  const [error] = useState(() => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("error")));
  // an account just deleted (account page): said, and nobody is taken to the sign-in
  const [deleted] = useState(() => (typeof window === "undefined" ? false : new URLSearchParams(window.location.search).get("deleted") === "1"));
  const [email, setEmail] = useState("");
  const [resent, setResent] = useState(false);
  // the page is built ahead without the address's question: the first render matches it, what it says comes after
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  useEffect(() => {
    if (byPassword === false && s === null && !error && !deleted) window.location.replace(signInUrl({ lang }));
  }, [byPassword, s, error, deleted, lang]);

  if (byPassword && passwordForm) return <>{passwordForm}</>;
  if (mounted && deleted) return <Done title={say(A_AUTH_UI.yourAccountIsDeleted)}>{say(A_AUTH_UI.yourSignInAndE)}</Done>;
  if (!mounted || !error) return <p className="flex items-center gap-2 text-[13px] text-muted"><Loader2 className="size-4 animate-spin" />{say(A_AUTH_UI.openingTheSignIn)}</p>;
  return (
    <div className="w-full space-y-4">
      <Problem text={signInProblem(error, tx)} />
      {error === "email_not_verified" && (resent
        ? <p className="text-[12.5px] text-muted">{say(A_AUTH_UI.ifThereSAnAccount)}</p>
        : <form className="flex flex-wrap items-end gap-2" onSubmit={async (e) => { e.preventDefault(); await api("POST", "/api/auth/verify/resend", { email: email.trim() }).catch(() => {}); setResent(true); }}>
            <div className="min-w-[200px] flex-1"><label htmlFor="resend-email" className={label}>{say(A_AUTH_UI.yourEMailAddress)}</label>
              <input id="resend-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required className={cx(field, "ltr")} /></div>
            <button type="submit" className={btn.secondary}>{say(A_AUTH_UI.sendTheLinkAgain)}</button>
          </form>)}
      <a href={signInUrl({ lang })} className={cx(btn.primary, "group w-full py-2.5")}>
        {say(UI.signIn)}<ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
      </a>
      <Link href="/forgot-password/" className="block text-[12.5px] font-medium text-accent-text">{say(A_AUTH_UI.forgotYourPassword)}</Link>
    </div>
  );
}

/** After an account step that ends in signing in (confirming the address, a new password, an invitation). */
export function SignInNext({ href, label: text }: { href: string; label?: string }) {
  const say = useSay();
  const { lang } = useT();
  return (
    <a href={withLang(href, lang)} className={cx(btn.primary, "group w-full py-2.5")}>
      {text ?? say(UI.signIn)}<ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
    </a>
  );
}

/** A plain page for one account task: the logo, the language, and a card. */
export function AuthPage({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  const { lang } = useT();
  return (
    <main className="min-h-screen bg-ice text-fg">
      <header className="relative z-30 border-b border-line bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-[60px] max-w-[1200px] items-center gap-3 px-4 sm:px-8">
          <Link href="/" aria-label="Sila"><Logo lang={lang} size="sm" /></Link>
          <LangToggle wrap="ms-auto" className="rounded-lg text-muted hover:bg-surface-2" />
        </div>
      </header>
      <div className="mx-auto max-w-md px-4 pb-16 pt-12 sm:px-0">
        <div className="rise rounded-2xl border border-line bg-surface-solid p-6 shadow-[0_24px_60px_-30px_rgb(6_18_42/0.35)] sm:p-8">
          <h1 className="title text-[22px] text-fg">{title}</h1>
          {sub && <p className="mt-1.5 text-[13.5px] text-muted">{sub}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </main>
  );
}
