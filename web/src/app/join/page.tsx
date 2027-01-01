"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { Bi } from "@/lib/i18n";
import { api, ApiError } from "@/lib/live/api";
import { AuthPage, Done, Problem, problemText, useTx, useSay } from "@/components/live/auth";
import { useT } from "@/components/i18n-provider";
import { btn, cx, field, label, Select } from "@/components/ui";
import { addressesAtWords, askToJoinWords, linkWorksUntilWords, openWithinWords } from "@/lib/sila/org-words";
import { A_JOIN_UI } from "@/lib/sila/account-ui";
import { AD_DESKS_UI } from "@/lib/sila/admin-ui";
import { CUSTOMS_POSITIONS } from "@/lib/sila/roles";
import { UI } from "@/lib/sila/ui-words";

type Link = { org: Bi; domain: string | null; until: string; email?: string };

/**
 * Asking to join customs from a head's link: name and work address, then the address confirmed from Sila's e-mail
 * (?confirm=), and the ask waits for a head of the post. Nobody joins from the link alone.
 */
function Inner() {
  const tx = useTx(), say = useSay();
  const { L, lang } = useT();
  const q = useSearchParams();
  const t = q.get("t") ?? "", confirm = q.get("confirm") ?? "", invite = q.get("invite") ?? "";
  const [link, setLink] = useState<Link | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState("");
  const [asked, setAsked] = useState(false);
  const once = useRef("");
  useEffect(() => {
    const key = confirm ? `c:${confirm}` : invite ? `i:${invite}` : t ? `t:${t}` : "";
    // (a link opened without its code says so at once: PS-08)
    if (!key) { if (!once.current) { once.current = "-"; setProblem(problemText(new ApiError(404, "link_not_found"), tx)); } return; }
    if (once.current === key) return;
    once.current = key;
    if (confirm) api("POST", "/api/join/confirm", { token: confirm }).then(() => setAsked(true)).catch((e) => setProblem(problemText(e, tx)));
    else if (invite) api<Link>("GET", `/api/join/invited?token=${encodeURIComponent(invite)}`).then(setLink).catch((e) => setProblem(problemText(e, tx)));
    else api<Link>("GET", `/api/join?t=${encodeURIComponent(t)}`).then(setLink).catch((e) => setProblem(problemText(e, tx)));
  }, [t, confirm, invite, tx]);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    setPending(true); setProblem(null);
    const name = String(f.get("name") ?? "").trim(), title = String(f.get("title") ?? "").trim();
    try {
      // invited by e-mail, the address is proven: the ask goes straight to the head
      if (invite) { await api("POST", "/api/join/invited", { token: invite, name, ...(title ? { title } : {}), lang }); setAsked(true); }
      else { await api("POST", "/api/join", { t, name, email, ...(title ? { title } : {}), lang }); setSent(email); }
    } catch (err) { setProblem(problemText(err, tx)); }
    setPending(false);
  };
  if (confirm || asked) return (
    <AuthPage title={say(A_JOIN_UI.yourRequestToJoin)}>
      <Problem text={problem} />
      {asked && <Done title={say(A_JOIN_UI.yourAskIsSent)}>
        <p className="mt-1">{say(A_JOIN_UI.itWaitsForAHead)}</p>
      </Done>}
      {!asked && !problem && <p className="inline-flex items-center gap-2 text-[13px] text-muted"><Loader2 className="size-4 animate-spin" />{say(A_JOIN_UI.oneMoment)}</p>}
    </AuthPage>
  );
  return (
    <AuthPage title={link ? say(askToJoinWords(L(link.org))) : say(A_JOIN_UI.askToJoin)}
      sub={link ? link.email ? say(A_JOIN_UI.giveYourNameAndA)
        : say(A_JOIN_UI.silaSendsALinkTo) : undefined}>
      <Problem text={problem} />
      {sent ? (
        <Done title={say(A_JOIN_UI.checkYourEMail)}>
          <p className="mt-1">{say(openWithinWords(sent))}</p>
        </Done>
      ) : link && (
        <form onSubmit={submit} className="mt-4 space-y-4">
          <div><label htmlFor="name" className={label}>{say(UI.yourName)}</label><input id="name" name="name" required minLength={2} maxLength={200} autoComplete="name" className={field} /></div>
          <div><label htmlFor="email" className={label}>{say(A_JOIN_UI.workEMail)}</label>
            {link.email ? <input id="email" name="email" type="email" value={link.email} readOnly className={cx(field, "ltr bg-surface-2")} />
              : <input id="email" name="email" type="email" required autoComplete="email" placeholder={link.domain ? `name@${link.domain}` : undefined} className={cx(field, "ltr")} />}
            {link.domain && !link.email && <p className="mt-1 text-[12px] text-muted">{say(addressesAtWords(link.domain))}</p>}</div>
          {/* (an officer's position from the Service's own list, as a head gives it: c42) */}
          <div><label htmlFor="title" className={label}>{say(A_JOIN_UI.jobTitleOptional)}</label>
            <Select id="title" name="title" defaultValue="" className={field}>
              <option value="">{say(AD_DESKS_UI.choosePosition)}</option>
              {Object.entries(CUSTOMS_POSITIONS).map(([k, x]) => <option key={k} value={k}>{L(x)}</option>)}
            </Select></div>
          <button type="submit" disabled={pending} className={cx(btn.primary, "w-full py-2.5")}>{pending && <Loader2 className="size-4 animate-spin" />}{say(A_JOIN_UI.sendTheAsk)}</button>
          <p className="text-[12px] text-faint">{say(linkWorksUntilWords(link.until))}</p>
        </form>
      )}
      {!link && !problem && <p className="inline-flex items-center gap-2 text-[13px] text-muted"><Loader2 className="size-4 animate-spin" />{say(A_JOIN_UI.oneMoment)}</p>}
    </AuthPage>
  );
}
export default function Join() { return <Suspense fallback={<main className="min-h-screen bg-ice" />}><Inner /></Suspense>; }
