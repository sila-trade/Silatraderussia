"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/live/api";
import type { Me } from "@/lib/sila/me";
import { canOpenJoinLink, joinAsksFor, joinLinkOpen } from "@/lib/sila/policy";
import { closeJoinLink, decideJoin, isLive, openJoinLink } from "@/lib/sila/store";
import { useT } from "../i18n-provider";
import { btn, Card, CardHeader, cx, field, label, Select, useConfirm } from "../ui";
import { useSay } from "./bits";
import { ShareLink } from "./share-link";
import { askedJoinWords, joinLinkWords, joinShareWords, refuseWho, sentToWords } from "@/lib/sila/org-words";
import { A_JOIN_LINK_UI } from "@/lib/sila/account-ui";
import { listIn } from "@/lib/i18n";

const DAYS = [1, 3, 7, 14, 30];

/**
 * Anyone at customs invites colleagues (the owner, 1 November): a link to pass on (copied, through the device's share
 * sheet, or e-mailed by Sila), open for some days, from addresses at one domain if they give one. Whoever opens it gives
 * a name and confirms their address; each ask then waits here for a head to approve (Sila invites them to set their
 * sign-in) or refuse. No post is assumed: who joins may work at headquarters. Nobody joins customs from a link alone.
 */
export function JoinCards({ me }: { me: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  const [confirming, ask] = useConfirm();
  const [days, setDays] = useState(7);
  const [domain, setDomain] = useState("");
  const [got, setGot] = useState<{ id: string; url: string }>();
  // (the link is made here first, then on the server: its address is asked for once the server has it)
  const [making, setMaking] = useState(false);
  const [emails, setEmails] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ sent: string[]; skipped: { email: string; why: string }[] } | { error: string }>();
  const where = L(me.org.short);
  const link = me.org.joins?.links.find((l) => l.by === me.person.id && joinLinkOpen(l));
  const linkId = link?.id;
  const asks = joinAsksFor(me.st, me.actor);
  const inviter = (id: string) => { const by = me.org.joins?.links.find((l) => l.id === id)?.by; return by ? (by === me.person.id ? say(A_JOIN_LINK_UI.you) : L(me.st.people[by]?.name ?? { en: "", ar: "", ru: "" })) : ""; };
  // the link's address, made again by the server whenever it's asked for (never stored); in the demo, its id
  useEffect(() => {
    let on = true;
    if (!linkId || making) return;
    const asked = isLive() ? api<{ url: string }>("GET", "/api/customs/join-link").then((r) => r.url).catch(() => undefined) : Promise.resolve(`${location.origin}/join/?t=${linkId}`);
    asked.then((u) => { if (on && u) setGot({ id: linkId, url: u }); });
    return () => { on = false; };
  }, [linkId, making]);
  const url = got && got.id === linkId ? got.url : undefined;
  if (!canOpenJoinLink(me.st, me.actor)) return null;
  const domainOk = !domain.trim() || /^@?([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(domain.trim());
  const list = [...new Set(emails.split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean))];
  const listOk = list.length > 0 && list.length <= 20 && list.every((x) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x));
  const why = (w: string) => w === "join_domain_only" ? say(A_JOIN_LINK_UI.notAtTheLinkS) : w === "already_on_team" ? say(A_JOIN_LINK_UI.alreadyAtCustoms) : w === "join_waiting" ? say(A_JOIN_LINK_UI.alreadyAsking) : say(A_JOIN_LINK_UI.todaySInvitationsAreUsed);
  const send = async () => {
    setSending(true); setResult(undefined);
    try {
      const r = isLive() ? await api<{ sent: string[]; skipped: { email: string; why: string }[] }>("POST", "/api/customs/join-link/send", { emails: list, lang }) : { sent: list, skipped: [] };
      setResult(r); if (r.sent.length) setEmails("");
    } catch { setResult({ error: say(A_JOIN_LINK_UI.silaCouldnTSendThem) }); }
    setSending(false);
  };
  const make = async () => { setMaking(true); try { await openJoinLink(me.actor, { days, ...(domain.trim() ? { domain: domain.trim() } : {}) }); } finally { setMaking(false); } };
  return (
    <>
      {asks.length > 0 && (
        <Card className="mb-6">
          <CardHeader title={say(A_JOIN_LINK_UI.askingToJoin)} count={asks.length} sub={say(A_JOIN_LINK_UI.fromLinksYourColleaguesSent)} />
          <ul className="divide-y divide-line">
            {asks.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                <div className="min-w-0 flex-1 basis-56">
                  <div className="text-[13.5px] font-medium">{x.name}{x.title ? <span className="font-normal text-muted"> · {x.title}</span> : null}</div>
                  <div className="text-[12.5px] text-muted"><span className="ltr">{x.email}</span> · {say(askedJoinWords(x.at, me.org.joins?.links.find((l) => l.id === x.link)?.by === me.person.id ? "you" : inviter(x.link) || undefined))}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => decideJoin(me.actor, x.id, true)} className={btn.primary}>{say(A_JOIN_LINK_UI.approve)}</button>
                  <button onClick={() => ask({ title: say(refuseWho(x.name)), body: say(A_JOIN_LINK_UI.silaTellsThemByE), confirm: say(A_JOIN_LINK_UI.refuse), danger: true, run: () => decideJoin(me.actor, x.id, false) })}
                    className={btn.ghost}>{say(A_JOIN_LINK_UI.refuse)}</button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card className="mb-6">
        <CardHeader title={say(A_JOIN_LINK_UI.inviteColleagues)} sub={link
          ? say(joinLinkWords(where, link))
          : say(joinLinkWords(where))} />
        <div className="px-5 py-4">
          {link ? (<>
            <div className="flex flex-wrap items-center gap-3">
              {url && <ShareLink url={url} title={say(joinShareWords(where, url).title)} chat={say(joinShareWords(where, url).chat)} />}
              <button onClick={() => ask({ title: say(A_JOIN_LINK_UI.switchTheLinkOff), body: say(A_JOIN_LINK_UI.itStopsOpeningAsksAlready), confirm: say(A_JOIN_LINK_UI.switchOff), danger: true, run: () => closeJoinLink(me.actor, link.id) })}
                className="text-[12.5px] font-medium text-muted hover:text-danger">{say(A_JOIN_LINK_UI.switchOff)}</button>
            </div>
            <div className="mt-4 max-w-xl">
              <label className={label} htmlFor="join-emails">{say(A_JOIN_LINK_UI.orSilaEMailsIt)}</label>
              <div className="flex flex-wrap gap-2">
                <input id="join-emails" value={emails} onChange={(e) => setEmails(e.target.value)} placeholder={link.domain ? `name@${link.domain}, …` : "name@example.com, …"} className={cx(field, "ltr min-w-0 flex-1 basis-60")} />
                <button disabled={!listOk || sending} onClick={send} className={btn.secondary}>{say(A_JOIN_LINK_UI.send)}</button>
              </div>
              <p className="mt-1 text-[12px] text-muted">{say(A_JOIN_LINK_UI.upTo20AddressesEach)}</p>
              {result && ("error" in result ? <p role="alert" className="mt-2 text-[12.5px] text-danger">{result.error}</p> : <p role="status" className="mt-2 text-[12.5px]">
                {result.sent.length > 0 && say(sentToWords(result.sent))}
                {result.skipped.length > 0 && <span className="text-muted"> {say(A_JOIN_LINK_UI.notSent)}: {listIn(result.skipped.map((x) => `${x.email} (${why(x.why)})`), "en", { and: false })}</span>}</p>)}
            </div>
          </>) : (
            <div className="grid max-w-xl gap-3 sm:grid-cols-2">
              <div><label className={label} htmlFor="join-days">{say(A_JOIN_LINK_UI.openFor)}</label>
                <Select id="join-days" value={days} onChange={(e) => setDays(Number(e.target.value))} className={field}>
                  {DAYS.map((d) => <option key={d} value={d}>{lang === "ar" ? (d === 1 ? "يوم واحد" : `${d} ${d <= 10 ? "أيام" : "يوماً"}`) : `${d} day${d === 1 ? "" : "s"}`}</option>)}
                </Select></div>
              <div><label className={label} htmlFor="join-domain">{say(A_JOIN_LINK_UI.onlyAddressesAtOptional)}</label>
                <input id="join-domain" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="customs.gov.kw" className={cx(field, "ltr")} />
                {!domainOk && <p className="mt-1 text-[12px] text-danger">{say(A_JOIN_LINK_UI.aDomainLikeCustomsGov)}</p>}</div>
              <div className="sm:col-span-2"><button disabled={!domainOk} onClick={make} className={btn.primary}>{say(A_JOIN_LINK_UI.makeTheLink)}</button></div>
            </div>
          )}
        </div>
      </Card>
      {confirming}
    </>
  );
}
