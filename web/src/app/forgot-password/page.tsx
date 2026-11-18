"use client";
import Link from "next/link";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/live/api";
import { AuthPage, Done, Problem, problemText, useTx } from "@/components/live/auth";
import { btn, cx, field, label } from "@/components/ui";
import { A_FORGOT_PASSWORD_UI } from "@/lib/sila/account-ui";
import { useSay } from "@/components/sila/bits";

export default function ForgotPassword() {
  const tx = useTx(), say = useSay();
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true); setProblem(null);
    try { await api("POST", "/api/auth/password/forgot", { email: String(new FormData(e.currentTarget).get("email") ?? "").trim() }); setSent(true); }
    catch (err) { setProblem(problemText(err, tx)); }
    setPending(false);
  };
  return (
    <AuthPage title={say(A_FORGOT_PASSWORD_UI.setANewPassword)} sub={say(A_FORGOT_PASSWORD_UI.silaEMailsYouA)}>
      {sent ? <Done title={say(A_FORGOT_PASSWORD_UI.checkYourEMail)}><p className="mt-1 text-muted">{say(A_FORGOT_PASSWORD_UI.ifAnAccountUsesThat)}</p></Done> : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Problem text={problem} />
          <div><label htmlFor="email" className={label}>{say(A_FORGOT_PASSWORD_UI.eMail)}</label><input id="email" name="email" type="email" autoComplete="username" required autoFocus className={cx(field, "ltr")} /></div>
          <button type="submit" disabled={pending} className={cx(btn.primary, "w-full py-2.5")}>{pending && <Loader2 className="size-4 animate-spin" />}{say(A_FORGOT_PASSWORD_UI.sendTheLink)}</button>
        </form>
      )}
      <p className="mt-5 text-[13px]"><Link href="/login/" className="font-medium text-accent-text">{say(A_FORGOT_PASSWORD_UI.backToSignIn)}</Link></p>
    </AuthPage>
  );
}
