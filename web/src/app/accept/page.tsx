"use client";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { Bi } from "@/lib/i18n";
import { api, ApiError } from "@/lib/live/api";
import { withLang } from "@/lib/live/session";
import { AuthPage, PasswordField, Problem, problemText, useTx, useSay } from "@/components/live/auth";
import { useT } from "@/components/i18n-provider";
import { btn, cx, label } from "@/components/ui";
import { existingAccountWords, joinOrgWords, setPasswordForWords } from "@/lib/sila/org-words";
import { A_ACCEPT_UI } from "@/lib/sila/account-ui";
import { UI } from "@/lib/sila/ui-words";

type Invite = { kind: "colleague" | "client" | "broker"; email: string; name?: Bi | null; org: Bi | null; existing?: boolean };

/** An invitation: a colleague added to a company (or a post, or an agency) sets a password, then signs in. */
function Inner() {
  const tx = useTx(), say = useSay();
  const { L, lang } = useT();
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [invite, setInvite] = useState<Invite | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  // the invitation is read once: asked again after it was accepted, it is gone
  const asked = useRef("");
  useEffect(() => {
    // (a link opened without its code says so at once, rather than "one moment" for ever: PS-08)
    if (!token) { if (!asked.current) { asked.current = "-"; setProblem(problemText(new ApiError(404, "link_not_found"), tx)); } return; }
    if (asked.current === token) return;
    asked.current = token;
    api<Invite>("GET", `/api/auth/invite?token=${encodeURIComponent(token)}`)
      .then((i) => (i.kind === "client" || i.kind === "broker" ? router.replace(`/register/?invite=${encodeURIComponent(token)}`) : setInvite(i)))
      .catch((e) => setProblem(problemText(e, tx)));
  }, [token, router, tx]);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!invite?.existing && f.get("password") !== f.get("again")) return setProblem(say(A_ACCEPT_UI.theTwoPasswordsAreDifferent));
    setPending(true); setProblem(null);
    try {
      const r = await api<{ signIn: string }>("POST", "/api/auth/invite/accept", { token, lang, ...(invite?.existing ? {} : { password: String(f.get("password")) }) });
      // on to Keycloak's sign-in, the address filled in
      window.location.assign(withLang(r.signIn, lang));
    } catch (err) { setProblem(problemText(err, tx)); setPending(false); }
  };
  return (
    <AuthPage title={invite?.org ? say(joinOrgWords(L(invite.org))) : say(A_ACCEPT_UI.yourInvitation)}
      sub={invite ? (invite.existing ? say(existingAccountWords(invite.email)) : say(setPasswordForWords(invite.email))) : undefined}>
      <Problem text={problem} />
      {invite && (
        <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
          {!invite.existing && <>
            {/* the account's username, for a browser's password manager to save with the new password */}
            <input type="email" name="username" autoComplete="username" value={invite.email} readOnly hidden />
            <div><label htmlFor="password" className={label}>{say(A_ACCEPT_UI.password)}</label><PasswordField id="password" auto="new-password" /></div>
            <div><label htmlFor="again" className={label}>{say(A_ACCEPT_UI.again)}</label><PasswordField id="again" auto="new-password" /></div>
          </>}
          <button type="submit" disabled={pending} className={cx(btn.primary, "w-full py-2.5")}>{pending && <Loader2 className="size-4 animate-spin" />}{say(A_ACCEPT_UI.accept)}</button>
          <p className="text-[12.5px] text-muted">{say(A_ACCEPT_UI.acceptingConsents)} <Link href="/consent/" target="_blank" className="font-medium text-accent-text">{say(A_ACCEPT_UI.consentToProcessing)}</Link>.</p>
        </form>
      )}
      {!invite && !problem && <p className="inline-flex items-center gap-2 text-[13px] text-muted"><Loader2 className="size-4 animate-spin" />{say(A_ACCEPT_UI.oneMoment)}</p>}
      {problem && <p className="mt-4 text-[13px]"><Link href="/login/" className="font-medium text-accent-text">{say(UI.signIn)}</Link></p>}
    </AuthPage>
  );
}
export default function Accept() { return <Suspense fallback={<main className="min-h-screen bg-ice" />}><Inner /></Suspense>; }
