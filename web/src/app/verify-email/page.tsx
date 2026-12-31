"use client";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/live/api";
import { AuthPage, Done, Problem, problemText, useSay, useTx } from "@/components/live/auth";
import { useT } from "@/components/i18n-provider";
import { withLang } from "@/lib/live/session";
import { btn, cx } from "@/components/ui";
import { accountBackWords, emailNowWords } from "@/lib/sila/org-words";
import { A_VERIFY_EMAIL_UI } from "@/lib/sila/account-ui";
import { UI } from "@/lib/sila/ui-words";

function Inner() {
  const tx = useTx(), say = useSay();
  const { lang } = useT();
  const params = useSearchParams();
  const token = params.get("token") ?? "", change = params.get("change") ?? "", revert = params.get("revert") ?? "";
  const [failure, setProblem] = useState<string | null>(null);
  // (a link opened without its code says so at once, rather than waiting for ever: PS-08)
  const problem = failure ?? (!token && !change && !revert ? problemText(new ApiError(404, "link_not_found"), tx) : null);
  const [moved, setMoved] = useState<string | null>(null);
  const [back, setBack] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<string | null>(null);
  const [signedIn, setIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const once = useRef(false);
  // the old address taking the account back: on a press, never by opening the link alone
  const takeBack = () => {
    setBusy(true); setProblem(null);
    api<{ email: string }>("POST", "/api/auth/email/revert", { token: revert })
      .then((r) => setBack(r.email))
      .catch((e) => setProblem(problemText(e, tx)))
      .finally(() => setBusy(false));
  };
  useEffect(() => {
    if (once.current || (!token && !change)) return;
    once.current = true;
    // a person's new address (from their account): theirs from now on
    if (change) {
      api<{ email: string }>("POST", "/api/auth/email/confirm", { token: change })
        .then((r) => setMoved(r.email))
        .catch((e) => setProblem(e instanceof ApiError && e.code === "email_taken" ? say(A_VERIFY_EMAIL_UI.anotherSilaAccountUsesThis) : problemText(e, tx)));
      return;
    }
    // confirmed: said so, then on to Keycloak's sign-in, the address filled in (a first-time run went straight to the
    // sign-in with nothing saying the address was confirmed, 7 November)
    // (the link opens the session itself where it can: straight in, no second password; US-20)
    api<{ signIn: string; signedIn?: boolean }>("POST", "/api/auth/verify", { token })
      .then((r) => { const to = withLang(r.signIn, lang); setConfirmed(to); setIn(!!r.signedIn); setTimeout(() => window.location.assign(to), r.signedIn ? 1200 : 2500); })
      .catch((e) => setProblem(problemText(e, tx)));
  }, [token, change, tx, say, lang]);
  if (revert) return (
    <AuthPage title={say(A_VERIFY_EMAIL_UI.takeYourAccountBack)}>
      {back ? <Done title={say(accountBackWords(back))}><p className="mt-0.5 text-muted">{say(A_VERIFY_EMAIL_UI.everySessionWasSignedOut)}</p></Done>
        : <>
          <p className="text-[13.5px] text-muted">{say(A_VERIFY_EMAIL_UI.yourSilaSignInE)}</p>
          <button type="button" disabled={busy} onClick={takeBack} className={cx(btn.primary, "mt-4")}>{busy && <Loader2 className="size-4 animate-spin" />}{say(A_VERIFY_EMAIL_UI.takeTheAccountBack)}</button>
          <Problem text={problem} />
        </>}
    </AuthPage>
  );
  return (
    <AuthPage title={say(A_VERIFY_EMAIL_UI.confirmingYourEMail)}>
      {confirmed ? <><Done title={say(A_VERIFY_EMAIL_UI.yourEMailIsConfirmed)}><p className="mt-0.5 text-muted">{say(signedIn ? A_VERIFY_EMAIL_UI.openingYourWorkspace : A_VERIFY_EMAIL_UI.signInToContinue)}</p></Done><a href={confirmed} className={cx(btn.primary, "mt-4")}>{say(signedIn ? A_VERIFY_EMAIL_UI.continueOn : UI.signIn)}</a></>
        : moved ? <><Done title={say(emailNowWords(moved))}><p className="mt-0.5 text-muted">{say(A_VERIFY_EMAIL_UI.signInWithItFrom)}</p></Done><p className="mt-4 text-[13px]"><Link href="/account/" className="font-medium text-accent-text">{say(A_VERIFY_EMAIL_UI.openYourAccount)}</Link></p></>
        : problem ? <><Problem text={problem} /><p className="mt-4 text-[13px]"><Link href="/login/" className="font-medium text-accent-text">{say(UI.signIn)}</Link></p></>
        : <p className="inline-flex items-center gap-2 text-[13px] text-muted"><Loader2 className="size-4 animate-spin" />{say(A_VERIFY_EMAIL_UI.oneMoment)}</p>}
    </AuthPage>
  );
}
export default function VerifyEmail() { return <Suspense fallback={<main className="min-h-screen bg-ice" />}><Inner /></Suspense>; }
