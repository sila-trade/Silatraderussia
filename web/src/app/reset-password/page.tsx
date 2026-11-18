"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/live/api";
import { AuthPage, Done, PasswordField, Problem, problemText, SignInNext, useTx } from "@/components/live/auth";
import { btn, cx, label } from "@/components/ui";
import { A_RESET_PASSWORD_UI } from "@/lib/sila/account-ui";
import { useSay } from "@/components/sila/bits";

function Inner() {
  const tx = useTx(), say = useSay();
  const token = useSearchParams().get("token") ?? "";
  const [done, setDone] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("password") !== f.get("again")) return setProblem(say(A_RESET_PASSWORD_UI.theTwoPasswordsAreDifferent));
    setPending(true); setProblem(null);
    try { setDone((await api<{ signIn: string }>("POST", "/api/auth/password/reset", { token, password: String(f.get("password")) })).signIn); }
    catch (err) { setProblem(problemText(err, tx)); }
    setPending(false);
  };
  return (
    <AuthPage title={say(A_RESET_PASSWORD_UI.setANewPassword)} sub={say(A_RESET_PASSWORD_UI.atLeast12CharactersEvery)}>
      {done ? <div className="space-y-4"><Done title={say(A_RESET_PASSWORD_UI.passwordChanged)} /><SignInNext href={done} /></div> : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Problem text={problem} />
          <div><label htmlFor="password" className={label}>{say(A_RESET_PASSWORD_UI.newPassword)}</label><PasswordField id="password" auto="new-password" /></div>
          <div><label htmlFor="again" className={label}>{say(A_RESET_PASSWORD_UI.again)}</label><PasswordField id="again" auto="new-password" /></div>
          <button type="submit" disabled={pending || !token} className={cx(btn.primary, "w-full py-2.5")}>{pending && <Loader2 className="size-4 animate-spin" />}{say(A_RESET_PASSWORD_UI.saveThePassword)}</button>
        </form>
      )}
    </AuthPage>
  );
}
export default function ResetPassword() { return <Suspense fallback={<main className="min-h-screen bg-ice" />}><Inner /></Suspense>; }
