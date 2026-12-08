"use client";
import { useEffect, useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { useSay, useTx } from "@/components/sila/bits";
import { btn, Card, CardHeader, cx, field, More, Switch } from "@/components/ui";
import { fmtDate, fmtWhen } from "@/lib/format";
import type { Bi } from "@/lib/i18n";
import { api, ApiError } from "@/lib/live/api";
import { LIVE } from "@/lib/mode";
import { CONNECTIONS, type Access, type ConnectionState } from "@/lib/sila/connections";
import { checkLabel, lineOf } from "@/lib/sila/monitoring";
import { chainCountsWords, chainKeysWords, chainRefusedWords, chainStateWords, chainSums, type ChainStatus, mailConnectedOnWords, mailConnectedWords, mailCountsWords, mailProposedWords, mailSendsWords, type MailStatus, mailStatusWords, mailTextGoneWords, mailWaiting, type SentMail, sourcesAwayWords, sourcesOnTimeWords } from "@/lib/sila/platform-words";
import { L_PLATFORM_UI } from "@/lib/sila/library-ui";

// What Sila does by itself, and whether it keeps up (the admin's platform health page): how its e-mail goes out, the
// public chain, every job by area, and the sources it isn't fed by yet.

/** How Sila's e-mail goes out: the account it sends from (connected once, on Google's page), and what is waiting. */
export function MailCard() {
  const say = useSay();
  const [m, setM] = useState<MailStatus | null>(null);
  // why an approval was refused
  const [refused, setRefused] = useState<string | null>(null);
  // back from Google's consent page: how connecting the account went
  const [result] = useState<string | null>(() => (typeof window === "undefined" ? null : new URLSearchParams(location.search).get("mail")));
  useEffect(() => {
    if (!LIVE) return;
    api<MailStatus>("GET", "/api/admin/mail").then(setM).catch(() => {});
  }, []);
  if (!LIVE || !m) return null;
  const account = m.gmail?.account, proposed = m.gmail?.proposed;
  const waiting = mailWaiting(m);
  const approve = () => { setRefused(null); return api<unknown>("POST", "/api/admin/gmail/approve").then(() => api<MailStatus>("GET", "/api/admin/mail")).then(setM)
    .catch((e: unknown) => setRefused(e instanceof ApiError && e.reason ? say(e.reason) : e instanceof Error ? e.message : String(e))); };
  return (
    <Card>
      <CardHeader title={say(L_PLATFORM_UI.eMail)}
        sub={say(mailSendsWords(m))}
        action={m.gmail?.ready ? <a href="/api/admin/gmail/start" className={cx(account ? btn.secondary : btn.primary, "shrink-0 px-2.5 py-1.5 text-[12.5px]")}>{account ? say(L_PLATFORM_UI.connectAnother) : say(L_PLATFORM_UI.connectGmail)}</a> : undefined} />
      <div className="px-5 py-3.5 text-[12.5px] text-muted">
        {say(mailCountsWords(m))}
        {account && <span className="text-faint"> · {say(mailConnectedOnWords(account.at))}</span>}
        {m.lastError && waiting > 0 && !account && <div className="mt-1 text-bad">{m.lastError}</div>}
        {result === "connected" && account && <div role="status" className="mt-1 text-ok">{say(mailConnectedWords(m))}</div>}
        {proposed && <div role="status" className="mt-1 text-warn">{say(mailProposedWords(proposed.email))}
          {!proposed.mine && <button type="button" onClick={approve} className={cx(btn.secondary, "ms-2 px-2.5 py-1 text-[12px]")}>{say(L_PLATFORM_UI.approve)}</button>}
          {refused && <div role="alert" className="mt-1 text-bad">{refused}</div>}</div>}
        {result === "refused" && <div role="alert" className="mt-1 text-bad">{say(L_PLATFORM_UI.googleSPageWasnT)}</div>}
        {result === "failed" && <div role="alert" className="mt-1 text-bad">{say(L_PLATFORM_UI.googleDidnTAcceptThe)}</div>}
        <div className="mt-2"><More show={say(L_PLATFORM_UI.showRecentEMails)} hide={say(L_PLATFORM_UI.hideRecentEMails)}><RecentMail /></More></div>
      </div>
    </Card>
  );
}

/** The last fifty e-mails, or those to one address: whether each went, and why not. In a sandbox, the e-mail itself. */
function RecentMail() {
  const say = useSay();
  const { lang } = useT();
  const [to, setTo] = useState("");
  const [list, setList] = useState<SentMail[] | null>(null);
  useEffect(() => {
    const t = setTimeout(() => api<SentMail[]>("GET", `/api/admin/mail/recent?to=${encodeURIComponent(to.trim())}`).then(setList).catch(() => setList([])), to ? 300 : 0);
    return () => clearTimeout(t);
  }, [to]);
  return (
    <div className="mb-2 space-y-2">
      <input value={to} onChange={(e) => setTo(e.target.value)} placeholder={say(L_PLATFORM_UI.searchByAddress)} aria-label={say(L_PLATFORM_UI.searchByAddress)} className={cx(field, "ltr max-w-sm")} />
      {list && !list.length && <div>{say(L_PLATFORM_UI.noEMails)}</div>}
      <ul className="divide-y divide-line">
        {list?.map((m) => (
          <li key={m.id} className="py-1.5">
            <details>
              <summary className="cursor-pointer list-none">
                <span className="text-fg">{m.subject}</span>
                <span className="block"><span className="ltr">{m.to}</span> · {fmtWhen(m.sent ?? m.at, lang)} · <span className={m.status === "sent" ? "text-ok" : m.status === "pending" || m.status === "sending" ? "" : "text-warn"}>{say(mailStatusWords(m))}</span></span>
              </summary>
              {m.text ? <pre dir="auto" className="mt-1.5 whitespace-pre-wrap break-words rounded-lg bg-surface-2 p-2.5 font-sans text-[12px] text-fg">{linked(m.text)}</pre>
                : <div className="mt-1 text-faint">{say(mailTextGoneWords(m.id))}</div>}
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** An e-mail's text with its links to open. */
const linked = (text: string) => text.split(/(https?:\/\/\S+)/g).map((p, i) => (/^https?:\/\//.test(p) ? <a key={i} href={p} target="_blank" rel="noreferrer" className="text-accent-text underline">{p}</a> : p));


/** The public chain (docs/adr/0022): recorded now, published once a network is connected; and where it stands. */
export function ChainCard() {
  const say = useSay();
  const [c, setC] = useState<ChainStatus | null>(null);
  useEffect(() => { if (LIVE) api<ChainStatus>("GET", "/api/admin/chain").then(setC).catch(() => {}); }, []);
  if (!LIVE || !c) return null;
  const { failed } = chainSums(c);
  return (
    <Card>
      <CardHeader title={say(L_PLATFORM_UI.publicChain)}
        sub={say(chainStateWords(c))} />
      <div className="space-y-1 px-5 py-3.5 text-[12.5px] text-muted">
        <div>{say(chainCountsWords(c))}</div>
        {c.connected && <div>{say(chainKeysWords(c))}</div>}
        {c.relayer && <div>{say(L_PLATFORM_UI.relayer)} <span className="ltr font-mono text-[11.5px]">{c.relayer.address.slice(0, 10)}…</span>{c.relayer.balance && <> · {c.relayer.balance} {c.network?.currency ?? ""}</>}</div>}
        {failed > 0 && <div className="text-bad">{say(chainRefusedWords(failed))}</div>}
      </div>
    </Card>
  );
}

/** A check of the server's own running, by its name ("outbox:mail") in words. */
export function checkName(n: string, L: (b: Bi) => string) {
  return L(checkLabel(n));
}

export type Ops = { ok: boolean; at: string; checks: { name: string; ok: boolean; waiting?: boolean; detail: Bi; }[] };

/**
 * Everything Sila does by itself, by area (the rules and regulations it checks against, what it knows of every party,
 * its reference data, its own running), each as the server sees it, what is behind first; then the sources it should be
 * fed by that it can't read yet, with what connecting each takes.
 */
export function System() {
  const { L, lang } = useT();
  const tx = useTx(), say = useSay();
  const [s, setS] = useState<Ops | null>(null);
  const [problem, setProblem] = useState("");
  useEffect(() => { api<Ops>("GET", "/api/ops").then(setS).catch((e: Error) => setProblem(e.message)); }, []);
  const name = (n: string) => checkName(n, L);
  const AREAS: { title: [string, string]; of: (n: string) => boolean }[] = [
    { title: ["Rules and regulations", "Правила и нормативные акты"], of: (n) => n.startsWith("regulation") || n === "reference:tariff" || n === "reference:rules" },
    { title: ["Know your customer and anti-money laundering", "Идентификация клиентов и ПОД/ФТ"], of: (n) => n.startsWith("sanctions") || n === "diligence" || n === "verification" || n.startsWith("registry") || n === "reference:country-risk" },
    { title: ["Reference data", "Справочные данные"], of: (n) => n === "reference:fx" || n === "benchmarks" },
    { title: ["Sila's own running", "Работа платформы"], of: (n) => n.startsWith("outbox") || n.startsWith("ledger") || n === "storage" },
  ];
  const all = s?.checks ?? [];
  // the government sources the regulation watcher reads on time fold to one line (a source behind stays listed)
  const source = (n: string) => lineOf(n) === "regulation:sources";
  const [sources, setSources] = useState(false);
  const row = (c: Ops["checks"][number], label = name(c.name)) => (
    <li key={c.name} className="flex items-start gap-3 px-5 py-3">
      {c.ok ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" /> : <CircleAlert className="mt-0.5 size-4 shrink-0 text-bad" />}
      <div className="min-w-0"><div className="text-[13.5px] font-semibold">{label}</div><div className="text-[12px] text-muted">{L(c.detail)}</div></div>
    </li>
  );
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title={say(L_PLATFORM_UI.whatSilaDoesByItself)} sub={s ? (s.ok ? say(L_PLATFORM_UI.everythingIsKeepingUp) : say(L_PLATFORM_UI.somethingIsBehind)) + ` · ${fmtDate(s.at, lang, true)}` : undefined} />
        {problem && <p role="alert" className="px-5 pt-3 text-[12.5px] text-bad">{problem}</p>}
        {AREAS.map((a) => {
          const checks = all.filter((c) => a.of(c.name)).sort((x, y) => Number(x.ok) - Number(y.ok));
          if (!checks.length) return null;
          return (
            <div key={a.title[0]} className="border-b border-line last:border-b-0">
              <h3 className="bg-surface-2 px-5 py-2 text-[12.5px] font-semibold text-muted">{tx(a.title[0], a.title[1])}</h3>
              <ul className="divide-y divide-line">
                {checks.filter((c) => !c.ok || !source(c.name)).map((c) => row(c))}
                {checks.some((c) => c.ok && c.waiting && source(c.name)) && (() => {
                  const away = checks.filter((c) => c.ok && c.waiting && source(c.name));
                  return (
                    <li key="away">
                      <div className="flex items-start gap-3 px-5 py-3">
                        <CircleAlert className="mt-0.5 size-4 shrink-0 text-warn" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[13.5px] font-semibold">{say(L_PLATFORM_UI.regulationWatcher)}</div>
                          <div className="text-[12px] text-muted">{say(sourcesAwayWords(away.length))}</div>
                        </div>
                      </div>
                    </li>
                  );
                })()}
                {checks.some((c) => c.ok && !c.waiting && source(c.name)) && (() => {
                  const fine = checks.filter((c) => c.ok && !c.waiting && source(c.name));
                  return (
                    <li key="sources">
                      <div className="flex items-start gap-3 px-5 py-3">
                        <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[13.5px] font-semibold">{say(L_PLATFORM_UI.regulationWatcher)}</div>
                          <div className="text-[12px] text-muted">{say(sourcesOnTimeWords(fine.length))}</div>
                        </div>
                        <button onClick={() => setSources(!sources)} className="shrink-0 text-[12.5px] font-medium text-accent-text hover:underline">{sources ? say(L_PLATFORM_UI.hideThem) : say(L_PLATFORM_UI.showThem)}</button>
                      </div>
                      {sources && <ul className="divide-y divide-line border-t border-line bg-surface-2/40">{fine.map((c) => row(c))}</ul>}
                    </li>
                  );
                })()}
              </ul>
            </div>
          );
        })}
      </Card>
      <ConnectionsCard />
    </div>
  );
}

type ConnectionRow = { id: string; state: ConnectionState; switchable: boolean; on: boolean; switched?: { on: boolean; by: string; at: string }; checks?: { waiting?: boolean }[] };
const STATE_ORDER: ConnectionState[] = ["behind", "waiting-russia", "off", "needs-access", "reading"];
const STATE_WORDS: Record<ConnectionState, Bi> = { reading: L_PLATFORM_UI.stateReading, behind: L_PLATFORM_UI.stateBehind, off: L_PLATFORM_UI.stateOff,
  "waiting-russia": L_PLATFORM_UI.stateWaitingRussia, "needs-access": L_PLATFORM_UI.stateNeedsAccess };
const ACCESS_WORDS: Record<Access, Bi> = { open: L_PLATFORM_UI.accessOpen, russia: L_PLATFORM_UI.accessRussia, key: L_PLATFORM_UI.accessKey,
  agreement: L_PLATFORM_UI.accessAgreement, subscription: L_PLATFORM_UI.accessSubscription, account: L_PLATFORM_UI.accessAccount };

/**
 * Every source Sila's checks and signals are fed by (QA RF-06), what needs attention first: behind, waiting for Russia,
 * switched off, waiting for access; the ones reading open on demand. Sila's admin switches the ones Sila reads itself.
 */
export function ConnectionsCard() {
  const { L, lang } = useT();
  const say = useSay();
  const [rows, setRows] = useState<ConnectionRow[] | null>(null);
  const [problem, setProblem] = useState("");
  useEffect(() => { api<{ connections: ConnectionRow[] }>("GET", "/api/admin/connections").then((r) => setRows(r.connections)).catch((e: Error) => setProblem(e.message)); }, []);
  const turn = (id: string, on: boolean) => api<{ connections: ConnectionRow[] }>("POST", `/api/admin/connections/${id}`, { on }).then((r) => { setProblem(""); setRows(r.connections); })
    .catch((e: unknown) => setProblem(e instanceof ApiError && e.reason ? say(e.reason) : e instanceof Error ? e.message : String(e)));
  const sorted = (rows ?? []).slice().sort((a, b) => STATE_ORDER.indexOf(a.state) - STATE_ORDER.indexOf(b.state));
  const row = (r: ConnectionRow) => {
    const c = CONNECTIONS.find((x) => x.id === r.id);
    if (!c) return null;
    return (
      <li key={r.id} className="flex items-start gap-3 px-5 py-3">
        <div className="min-w-0 flex-1">
          <div className="text-[13.5px] font-semibold">{L(c.name)} <span className={cx("ms-1 text-[12px] font-medium", r.state === "reading" ? "text-ok" : r.state === "behind" ? "text-bad" : "text-warn")}>{L(STATE_WORDS[r.state])}</span></div>
          <div className="text-[12.5px] text-muted">{L(c.gives)}</div>
          <div className="mt-0.5 text-[12px] text-faint">{L(ACCESS_WORDS[c.access])}{c.needs && r.state !== "reading" ? <> · {L(c.needs)}</> : null}{(r.checks ?? []).some((x) => x.waiting) ? <> · {say(sourcesAwayWords((r.checks ?? []).filter((x) => x.waiting).length))}</> : null}</div>
          {r.switched && <div className="mt-0.5 text-[12px] text-faint">{say(r.switched.on ? L_PLATFORM_UI.switchedOn : L_PLATFORM_UI.switchedOff)} · {fmtWhen(r.switched.at, lang)}</div>}
        </div>
        {r.switchable && <Switch checked={r.on} onChange={(on) => void turn(r.id, on)} label={`${say(L_PLATFORM_UI.switchConnection)}: ${L(c.name)}`} />}
      </li>
    );
  };
  const attention = sorted.filter((r) => r.state !== "reading"), reading = sorted.filter((r) => r.state === "reading");
  return (
    <Card>
      <CardHeader title={say(L_PLATFORM_UI.connections)} count={CONNECTIONS.length} sub={say(L_PLATFORM_UI.connectionsSub)} />
      {problem && <p role="alert" className="px-5 pt-3 text-[12.5px] text-bad">{problem}</p>}
      <ul className="divide-y divide-line">{attention.map(row)}</ul>
      {reading.length > 0 && (
        <div className="border-t border-line px-5 py-3">
          <More show={say(L_PLATFORM_UI.showReading)} hide={say(L_PLATFORM_UI.hideReading)}><ul className="-mx-5 mb-2 divide-y divide-line">{reading.map(row)}</ul></More>
        </div>
      )}
    </Card>
  );
}
