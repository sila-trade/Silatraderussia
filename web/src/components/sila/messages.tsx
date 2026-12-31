"use client";
import { said } from "@/lib/sila/msg";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUp, Check, CheckCheck, FileText, Link2, MessageSquarePlus, Search, X } from "lucide-react";
import { fmtTime, fmtWhen, homeAt, homeDay } from "@/lib/format";
import { type Bi, type Lang, initialsOf } from "@/lib/i18n";
import { docOn } from "@/lib/sila/catalog";
import { hash, partiesOf, stage } from "@/lib/sila/engine";
import { messageable } from "@/lib/sila/policy";
import type { Me } from "@/lib/sila/me";
import { byLink, messagesBetween, readMessages, sendMessage } from "@/lib/sila/store";
import { fileHref as hrefOf, GENERAL } from "@/lib/sila/actions";
import { OPERATOR } from "@/lib/sila/gov";
import type { DocType, Message, Org, Shipment } from "@/lib/sila/types";
import { hasJoined } from "@/lib/sila/roles";
import { useT } from "../i18n-provider";
import { btn, Card, cx, Empty, Modal } from "../ui";
import { useNow, useSay } from "./bits";
import { messageToWords, noMessagesWords, peopleAtWords, startWithWords } from "@/lib/sila/talk-words";

/** The files an organisation is a party to. */
const partyTo = (s: Shipment, org: string) => partiesOf(s).includes(org);

export type Contact = { org: Org; files: Shipment[]; last?: Message; unread: number; client: boolean };

/**
 * Who can be messaged: a company on Sila, or one working from a request link (a supplier, a forwarder, a shipping
 * agent), which reads and answers on its link and hears of a new message by e-mail. On a file: its link to that file.
 */
import { reachable } from "@/lib/sila/plan";
export { reachable };

import { fileContacts } from "@/lib/sila/plan";
import { leftWords } from "@/lib/sila/link-words";
export { fileContacts };


// ------------------------------------------------------------------ avatar

const TINTS = ["bg-ice-100 text-sea-600", "bg-ok-soft text-ok", "bg-mark-soft text-mark", "bg-warn-soft text-warn", "bg-bad-soft text-bad", "bg-info-soft text-navy-700"];

/** Initials in a soft circle, the same tint for the same person or company everywhere. */
export function Avatar({ id, name, className }: { id: string; name: Bi; className?: string }) {
  const { L } = useT();
  const initials = initialsOf(L(name));
  const tint = TINTS[parseInt(hash(id).slice(0, 6), 16) % TINTS.length];
  return <span aria-hidden className={cx("grid shrink-0 place-items-center rounded-full font-semibold", tint, className ?? "size-9 text-[12.5px]")}>{initials}</span>;
}

// ------------------------------------------------------------------ the conversation

type Ctx = { shipment?: string; type?: DocType };
type Group = { day?: string; mine: boolean; by: string; ctx?: Ctx; msgs: Message[] };
const ctxKey = (c?: Ctx) => (c && (c.shipment || c.type) ? `${c.shipment ?? ""}|${c.type ?? ""}` : "");

/** Messages in runs: one sender, close in time, about the same thing. A day line and a "what it's about" line only when they change. */
function groupsOf(msgs: Message[], mine: string, oneFile: boolean): Group[] {
  const out: Group[] = [];
  let lastDay = "", lastCtx = "";
  for (const m of msgs) {
    const day = homeDay(m.at);
    const ctx: Ctx = { shipment: oneFile ? undefined : m.shipment, type: m.type };
    const key = ctxKey(ctx);
    const prev = out[out.length - 1];
    const prevMsg = prev?.msgs[prev.msgs.length - 1];
    const join = prev && day === lastDay && prev.by === m.by && key === lastCtx && new Date(m.at).getTime() - new Date(prevMsg!.at).getTime() < 15 * 60_000;
    if (join) { prev.msgs.push(m); continue; }
    out.push({ day: day !== lastDay ? day : undefined, mine: m.from === mine, by: m.by, ctx: key && key !== lastCtx ? ctx : undefined, msgs: [m] });
    if (day !== lastDay) lastDay = day;
    lastCtx = key;
  }
  return out;
}

/** "Today", "Yesterday", "30 Sept". */
function dayLabel(day: string, lang: Lang, now: number) {
  if (day === homeDay(now)) return said(lang, "shell.today");
  if (day === homeDay(now - 864e5)) return said(lang, "shell.yesterday");
  return fmtWhen(homeAt(day, "12:00"), lang, now, false);
}

/** What a run of messages is about: the file (in the inbox) and the document. */
function CtxChip({ ctx, me }: { ctx: Ctx; me: Me }) {
  const { L } = useT();
  const s = ctx.shipment ? me.st.shipments.find((x) => x.id === ctx.shipment) : undefined;
  const body = <><FileText className="size-3.5 shrink-0" />{s && <><span className="ltr shrink-0 whitespace-nowrap font-mono">{s.id}</span><span className="truncate">{L(s.goods)}</span></>}{s && ctx.type && <span aria-hidden className="shrink-0">·</span>}{ctx.type && <span className="min-w-0 truncate">{L(s ? docOn(s, ctx.type, "short") : docOn(s, ctx.type))}</span>}</>;
  const cls = "mb-1 inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-surface-solid px-2.5 py-1 text-[12px] text-muted";
  return s ? <Link href={hrefOf(me.ws, s.id)} className={cx(cls, "hover:border-sea-300 hover:text-fg")}>{body}</Link> : <span className={cls}>{body}</span>;
}

/** Pick the file (in the inbox) and the document a message is about, from a small menu above the box. */
function LinkMenu({ files, file, setFile, types, setType, oneFile }: {
  files: Shipment[]; file: string; setFile: (v: string) => void; types: DocType[]; setType: (v: DocType | "") => void; oneFile: boolean;
}) {
  const { L } = useT();
  const say = useSay();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  if (!files.length && !types.length) return <span />;
  const item = "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[13px] text-fg hover:bg-surface-2";
  return (
    <div ref={ref}>
      <button type="button" onClick={() => setOpen(!open)} className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium transition", open ? "bg-ice-100 text-fg" : "text-muted hover:bg-surface-2 hover:text-fg")}>
        <Link2 className="size-4" />{oneFile ? say(MESSAGES_UI.linkADocument) : say(MESSAGES_UI.linkAFile)}
      </button>
      {open && (
        <div className="rise absolute bottom-full start-0 z-20 mb-2 max-h-80 w-[min(360px,100%)] overflow-y-auto rounded-xl border border-line bg-surface-solid p-1.5 shadow-2xl">
          {!oneFile && files.length > 0 && (
            <>
              <div className="px-2.5 pb-1 pt-1.5 text-[12px] font-medium text-muted">{say(MESSAGES_UI.files)}</div>
              {files.map((s) => (
                <button key={s.id} type="button" onClick={() => { setFile(s.id); setType(""); if (!s.checklist.length) setOpen(false); }} className={cx(item, file === s.id && "bg-ice-100")}>
                  <FileText className="size-4 shrink-0 text-faint" /><span className="min-w-0 flex-1 truncate">{L(s.goods)}</span><span className="ltr shrink-0 font-mono text-[12px] text-faint">{s.id}</span>
                </button>
              ))}
            </>
          )}
          {types.length > 0 && (
            <>
              <div className="px-2.5 pb-1 pt-2 text-[12px] font-medium text-muted">{say(MESSAGES_UI.documentsInThisFile)}</div>
              {types.map((t) => (
                <button key={t} type="button" onClick={() => { setType(t); setOpen(false); }} className={item}>
                  <span className="min-w-0 flex-1 truncate">{L(docOn(files.find((x) => x.id === file), t))}</span>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * One conversation with a person at another company (`person`, else whoever there last wrote to this person, else its
 * admin; any of its people may be picked): only the two of them read it. With Sila's team (a desk), from a request link
 * (its answer goes to whoever wrote to it), or with a company working from a link, the conversation is the companies'.
 * On one file when `shipment` is set (`GENERAL`: about no file), otherwise across every file shared with them (each run
 * of messages names its file). Messages are kept with the record; documents go into the file.
 */
export function Thread({ me, other, person: asked, shipment, files, types, className }: {
  me: Me; other: string; person?: string; shipment?: string; files?: Shipment[]; types?: DocType[]; className?: string;
}) {
  const general = shipment === GENERAL;
  const { L, lang } = useT();
  const say = useSay();
  const now = useNow();
  const [text, setText] = useState("");
  const [file, setFile] = useState("");
  const [type, setType] = useState<DocType | "">("");
  const list = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const o = me.st.orgs[other];
  const self = me.person.id;
  // the people there one writes to (none at Sila's desk, on a request link, or at a company working from a link)
  const people = other === OPERATOR || me.org.id === OPERATOR || me.via || !o || byLink(me.st, other) ? []
    : Object.values(me.st.people).filter((p) => p.org === other && hasJoined(p)).sort((x, y) => Number(!!y.admin) - Number(!!x.admin) || L(x.name).localeCompare(L(y.name)));
  // and those gone from it whom this person wrote with: their conversation stays to read, written to no more
  const talked = new Set(me.st.messages.filter((m) => (m.from === other && m.to === me.org.id && m.toPerson === self) || (m.from === me.org.id && m.to === other && m.by === self && !!m.toPerson))
    .map((m) => (m.from === other ? m.by : m.toPerson)));
  const gone = people.length ? Object.values(me.st.people).filter((p) => p.org === other && !!p.left && talked.has(p.id)) : [];
  const chips = [...people, ...gone];
  const [chosen, setChosen] = useState<string>();
  const lastFrom = me.st.messages.filter((m) => m.from === other && m.to === me.org.id && m.toPerson === self).sort((x, y) => y.at.localeCompare(x.at))[0]?.by;
  const to = chips.find((p) => p.id === (chosen ?? asked)) ?? chips.find((p) => p.id === lastFrom) ?? people[0];
  // with a person: what the two of them wrote to each other (and what was written to the companies before)
  const msgs = messagesBetween(me.st, me.org.id, other, shipment)
    .filter((m) => !to || !m.toPerson || (m.by === self && m.toPerson === to.id) || (m.by === to.id && m.toPerson === self));
  const unread = msgs.some((m) => m.to === me.org.id && !m.read);
  const oneFile = !!shipment && !general;
  const toName = to ? L(to.name) : L(o?.short ?? { en: "", ru: "" });

  useEffect(() => { if (unread) readMessages({ org: me.org.id, person: self }, other, shipment, to?.id); }, [unread, me.org.id, self, other, shipment, to?.id]);
  useEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [msgs.length, other, shipment]);
  useEffect(() => { const el = box.current; if (!el) return; el.style.height = "auto"; el.style.height = `${Math.min(el.scrollHeight, 168)}px`; }, [text]);

  const send = () => {
    const v = text.trim();
    if (!v) return;
    sendMessage(me.actor, other, { en: v }, (general ? undefined : shipment) ?? (file || undefined), type || undefined, to?.id);
    setText(""); setType("");
  };
  const openFiles = (files ?? []).filter((s) => !["declared", "cancelled"].includes(stage(s)));
  // a cancelled file's conversation is kept as it is
  const thisFile = oneFile ? me.st.shipments.find((s) => s.id === shipment) : undefined;
  const shut = !!thisFile && stage(thisFile) === "cancelled";
  // (a conversation Sila takes no more messages in: the two no longer work together on the file, a bank's part ended)
  const ended = !shut && other !== OPERATOR && me.org.id !== OPERATOR && !messageable(me.st, me.org.id, other, oneFile ? thisFile : undefined);
  const linked = (general ? undefined : shipment) ?? file;
  const linkedFile = linked ? me.st.shipments.find((s) => s.id === linked) : undefined;
  const docTypes = oneFile ? (types ?? []) : linkedFile ? [...new Set(linkedFile.checklist.map((i) => i.type))] : [];
  const groups = groupsOf(msgs, me.org.id, oneFile);
  const lastMine = [...msgs].reverse().find((m) => m.from === me.org.id);
  const name = (b?: Bi) => L(b ?? { en: "", ru: "" });

  return (
    <div className={cx("flex min-h-0 flex-col", className)}>
      {/* who at the company: one conversation each, read only by the two people in it */}
      {chips.length > 1 && (
        <div className="scroll-row flex shrink-0 gap-1.5 overflow-x-auto border-b border-line px-3 py-2 sm:px-4" role="tablist" aria-label={say(peopleAtWords(name(o?.short)))}>
          {chips.map((p) => (
            <button key={p.id} type="button" role="tab" aria-selected={p.id === to?.id} onClick={() => setChosen(p.id)}
              className={cx("flex shrink-0 items-center gap-2 rounded-full py-1 pe-3 ps-1 text-[12.5px] transition", p.id === to?.id ? "bg-ice-100 font-medium text-fg" : "text-muted hover:bg-surface-2")}>
              <Avatar id={p.id} name={p.name} className="size-6 text-[10px]" />
              <span dir="auto" className="max-w-[12rem] truncate">{L(p.name)}</span>
              {p.left && <span className="text-faint">{say(MESSAGES_UI.left)}</span>}
            </button>
          ))}
        </div>
      )}
      <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-2 sm:px-5">
        {msgs.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center px-6 py-10 text-center">
            {to ? <Avatar id={to.id} name={to.name} className="size-12 text-[15px]" /> : o && <Avatar id={o.id} name={o.short} className="size-12 text-[15px]" />}
            {shut ? <p className="mt-3 text-[14px] font-medium text-fg">{say(noMessagesWords(toName))}</p> : <>
            <p className="mt-3 text-[14px] font-medium text-fg">{say(startWithWords(toName))}</p>
            {to && <p className="mt-0.5 text-[12.5px] text-muted">{[to.role && L(to.role), L(o?.short ?? { en: "", ru: "" })].filter(Boolean).join(" · ")}</p>}
            <p className="mt-1 max-w-xs text-[12.5px] text-muted">{say(MESSAGES_UI.documentsGoIntoTheFile)}</p></>}
          </div>
        )}
        {groups.map((g) => {
          const person = me.st.people[g.by];
          const teammate = g.mine && g.by !== me.person.id;
          return (
            <div key={g.msgs[0].id}>
              {g.day && <div className="py-3 text-center text-[12px] font-medium text-faint">{dayLabel(g.day, lang, now)}</div>}
              <div className={cx("mt-2.5 flex items-end gap-2", g.mine && "justify-end")}>
                {!g.mine && <Avatar id={g.by} name={person?.name ?? o?.short ?? { en: "", ru: "" }} className="mb-5 size-7 text-[10.5px]" />}
                <div className={cx("flex min-w-0 max-w-[85%] flex-col sm:max-w-[72%]", g.mine ? "items-end" : "items-start")}>
                  {(!g.mine || teammate) && <div className="mb-1 px-1 text-[12px] text-muted">{name(person?.name ?? me.st.orgs[g.msgs[0].from]?.short)}</div>}
                  {g.ctx && <CtxChip ctx={g.ctx} me={me} />}
                  <div className={cx("flex flex-col gap-0.5", g.mine ? "items-end" : "items-start")}>
                    {g.msgs.map((m, i) => (
                      <div key={m.id} className={cx("whitespace-pre-line break-words rounded-[18px] px-3.5 py-2 text-[14px] leading-[1.45]",
                        g.mine ? cx("bg-sea-600 text-white rounded-ee-md", i > 0 && "rounded-se-md") : cx("bg-ice-100 text-fg rounded-es-md", i > 0 && "rounded-ss-md"))}>
                        <span dir="auto" className="block">{L(m.text)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-1 flex items-center gap-1 px-1 text-[12px] text-faint">
                    {fmtTime(g.msgs[g.msgs.length - 1].at, lang)}
                    {g.msgs.includes(lastMine!) && (lastMine!.read
                      ? <><CheckCheck className="size-3.5 text-sea-500" /><span className="sr-only">{say(MESSAGES_UI.read)}</span></>
                      : <><Check className="size-3.5" /><span className="sr-only">{say(MESSAGES_UI.sent)}</span></>)}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {to?.left && o ? <p className="border-t border-line px-5 py-3 text-center text-[12.5px] text-muted">{L(leftWords(to.name, o.short).note)}</p>
        : ended ? <p className="border-t border-line px-5 py-3 text-center text-[12.5px] text-muted">{say(MESSAGES_UI.thisConversationIsKeptYou)}</p>
        : shut ? <p className="border-t border-line px-5 py-3 text-center text-[12.5px] text-muted">{say(MESSAGES_UI.theFileIsClosedAnd)}</p> : (
      <div className="border-t border-line p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:p-3">
        <div className="relative rounded-2xl border border-line-strong bg-surface-solid transition focus-within:border-sea-400 focus-within:ring-4 focus-within:ring-sea-400/15">
          {((!oneFile && linkedFile) || type) && (
            <div className="flex flex-wrap gap-1.5 px-2.5 pt-2.5">
              {!oneFile && linkedFile && (
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-ice-100 py-1 pe-1 ps-2.5 text-[12px] text-fg">
                  <FileText className="size-3.5 shrink-0 text-sea-600" /><span className="ltr font-mono text-[12px]">{linkedFile.id}</span><span className="truncate">{L(linkedFile.goods)}</span>
                  <button type="button" onClick={() => { setFile(""); setType(""); }} className="rounded-full p-0.5 text-muted hover:bg-white hover:text-fg" aria-label={say(MESSAGES_UI.remove)}><X className="size-3.5" /></button>
                </span>
              )}
              {type && (
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-ice-100 py-1 pe-1 ps-2.5 text-[12px] text-fg">
                  <span className="truncate">{L(docOn(linkedFile, type))}</span>
                  <button type="button" onClick={() => setType("")} className="rounded-full p-0.5 text-muted hover:bg-white hover:text-fg" aria-label={say(MESSAGES_UI.remove)}><X className="size-3.5" /></button>
                </span>
              )}
            </div>
          )}
          <textarea ref={box} value={text} onChange={(e) => setText(e.target.value)} rows={1}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
            placeholder={say(messageToWords(toName))} aria-label={say(messageToWords(toName))} style={{ outline: "none" }}
            className="block w-full resize-none bg-transparent px-3.5 pb-1 pt-2.5 text-[14px] text-fg outline-none placeholder:text-faint max-sm:text-[16px]" />
          <div className="flex items-center justify-between gap-2 px-1.5 pb-1.5">
            <LinkMenu files={openFiles} file={file} setFile={setFile} types={docTypes} setType={setType} oneFile={oneFile} />
            <button type="button" onClick={send} disabled={!text.trim()} aria-label={say(MESSAGES_UI.send)}
              className="grid size-8 place-items-center rounded-full bg-sea-600 text-white transition hover:bg-sea-500 disabled:bg-surface-2 disabled:text-faint">
              <ArrowUp className="size-4" strokeWidth={2.25} />
            </button>
          </div>
        </div>
      </div>)}
    </div>
  );
}

// ------------------------------------------------------------------ the inbox

// the companies this organisation can write to, and its folders of conversations (inbox.ts)
import { contactsOf, foldersFound, foldersOf, partyOpen, roleIn, unreadIn, type Folder } from "@/lib/sila/inbox";
import { usePages } from "./pages";
import { MESSAGES_UI } from "@/lib/sila/messages-ui";
export { contactsOf, foldersOf };

/** A folder's row: the shipment (its reference and goods) or "General", the latest message, and how many are unread. */
function FolderRow({ f, me, active, href }: { f: Folder; me: Me; active: boolean; href: string }) {
  const { L, lang } = useT();
  const say = useSay();
  const now = useNow();
  const who = f.last ? (f.last.from === me.org.id ? say(MESSAGES_UI.you) : L(me.st.orgs[f.last.from]?.short ?? { en: "", ru: "" })) : "";
  const preview = f.last ? `${who}: ${L(f.last.text)}` : f.parties.map((o) => L(o.short)).join(say(MESSAGES_UI.text));
  return (
    <Link href={href} className={cx("flex items-start gap-3 rounded-xl px-2.5 py-2.5 transition", active ? "bg-ice-100" : "hover:bg-surface-2")}>
      <FileText className="mt-0.5 size-5 shrink-0 text-sea-600" strokeWidth={1.6} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={cx("min-w-0 truncate text-[14px] text-fg", f.unread ? "font-semibold" : "font-medium")}>
            {f.s ? <><span className="ltr font-mono text-[13px]">{f.s.id}</span> · {L(f.s.goods)}</> : say(MESSAGES_UI.general)}
          </span>
          {f.last && <span className={cx("shrink-0 text-[12px]", f.unread ? "font-medium text-sea-600" : "text-faint")}>{fmtWhen(f.last.at, lang, now, false)}</span>}
        </span>
        <span className="mt-0.5 flex items-center gap-2">
          <span className={cx("min-w-0 flex-1 truncate text-[13px]", f.unread ? "text-fg" : "text-muted")}>{preview}</span>
          {f.unread > 0 && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-sea-600 px-1.5 text-[12px] font-semibold tabular-nums text-white">{f.unread}</span>}
        </span>
      </span>
    </Link>
  );
}

/**
 * Messages, by folder: each shipment's conversations together (its parties, one at a time), and the general folder.
 * The folders on the left with what is unread; the open one on the right. On a phone they are separate screens.
 * `base` is this page's path; `file` picks the folder, `other` the party in it.
 */
export function Inbox({ me, base, file, other, person }: { me: Me; base: string; file?: string; other?: string; person?: string }) {
  const { L } = useT();
  const say = useSay();
  const [q, setQ] = useState("");
  const [writing, setWriting] = useState(false);
  const folders = foldersOf(me, file === GENERAL ? other : undefined, file);
  const sel = folders.find((f) => f.id === file);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const mine = me.org.id;
  // found by the file, the goods, a company in it or a message's text; the unread alone on demand; in pages (inbox.ts
  // foldersFound, the owner, c34)
  const found = foldersFound(me.st, mine, folders, q, unreadOnly, MESSAGES_UI.general);
  const { shown, top, pager } = usePages(found, `${q}|${unreadOnly}`);
  const unreadFrom = (f: Folder, org: string) => unreadIn(me.st, mine, f, org);
  // the party open in the folder, and what each party is (inbox.ts partyOpen, roleIn)
  const party = sel && partyOpen(me, sel, other);
  // the companies to write to about no shipment (Sila's team writes to whoever asks it, from Help)
  const contacts = mine === OPERATOR ? [] : contactsOf(me);
  const role = (s: Shipment | undefined, id: string) => L(roleIn(me.st, mine, s, id));

  if (folders.length === 0 && !contacts.length) return <Card><Empty icon="inbox" title={say(MESSAGES_UI.noConversationsYet)} sub={mine === OPERATOR ? say(MESSAGES_UI.whatCompaniesAskFromHelp) : say(MESSAGES_UI.eachShipmentHasItsOwn)} /></Card>;
  return (
    <Card className={cx("grid grid-cols-[minmax(0,1fr)] overflow-hidden lg:h-[calc(100svh-150px)] lg:min-h-[540px] lg:grid-cols-[360px_minmax(0,1fr)]",
      sel && "max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:top-[61px] max-lg:z-10 max-lg:grid-rows-[minmax(0,1fr)] max-lg:rounded-none max-lg:border-x-0 max-lg:border-b-0 max-lg:bg-surface-solid")}>
      <aside className={cx("flex min-h-0 flex-col border-line lg:border-e", sel && "max-lg:hidden")}>
        <div className="flex items-center gap-2 p-3">
          <label className="relative block min-w-0 flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={say(MESSAGES_UI.search)} aria-label={say(MESSAGES_UI.searchShipmentsAndParties)} style={{ outline: "none" }}
              className="w-full rounded-xl bg-surface-2 py-2 pe-3 ps-9 text-[13.5px] text-fg outline-none transition placeholder:text-faint focus:bg-surface-solid focus:ring-2 focus:ring-sea-400/30 max-sm:text-[16px]" />
          </label>
          {contacts.length > 0 && <button onClick={() => setWriting(true)} className={cx(btn.secondary, "shrink-0 px-3 py-2 text-[13px]")}><MessageSquarePlus className="size-4" />{say(MESSAGES_UI.newMessage)}</button>}
        </div>
        <div role="radiogroup" aria-label={say(MESSAGES_UI.show)} className="flex gap-1 px-3 pb-2 text-[12.5px]">
          {([false, true] as const).map((u) => <button key={String(u)} role="radio" aria-checked={unreadOnly === u} onClick={() => setUnreadOnly(u)}
            className={cx("rounded-lg px-2.5 py-1 font-medium", unreadOnly === u ? "bg-ice-100 text-fg" : "text-muted hover:bg-surface-2")}>{say(u ? MESSAGES_UI.unread : MESSAGES_UI.all)}</button>)}
        </div>
        <nav ref={top} aria-label={say(MESSAGES_UI.folders)} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1.5 pb-2">
          {shown.map((f) => <div key={f.id} data-row><FolderRow f={f} me={me} active={f.id === file} href={`${base}?file=${f.id}`} /></div>)}
          {shown.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-muted">{q.trim() || unreadOnly ? say(MESSAGES_UI.noMatches) : say(MESSAGES_UI.noConversationsYet)}</p>}
        </nav>
        {pager}
      </aside>
      {sel && party ? (
        <section className="flex min-h-0 flex-col">
          <header className="border-b border-line px-3 py-2.5 sm:px-4">
            <div className="flex items-center gap-3">
              <Link href={base} className="-ms-1 rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg lg:hidden" aria-label={say(MESSAGES_UI.allFolders)}><ArrowLeft className="size-5" /></Link>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14.5px] font-semibold text-fg">{sel.s ? <><span className="ltr font-mono text-[13.5px]">{sel.s.id}</span> · {L(sel.s.goods)}</> : say(MESSAGES_UI.general)}</div>
                {sel.s && <div className="truncate text-[12px] text-muted">{L(me.st.orgs[sel.s.exporter]?.short ?? { en: "", ru: "" })} → {L(me.st.orgs[sel.s.importer]?.short ?? { en: "", ru: "" })}</div>}
              </div>
              {sel.s && <Link href={hrefOf(me.ws, sel.s.id)} className={cx(btn.ghost, "shrink-0 px-2.5 py-1.5 text-[12.5px]")}>{say(MESSAGES_UI.openTheShipment)}</Link>}
            </div>
            {/* the parties in this folder, one conversation each */}
            <div className="scroll-row -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1" role="tablist" aria-label={say(MESSAGES_UI.parties)}>
              {sel.parties.map((o) => {
                const n = unreadFrom(sel, o.id);
                return (
                  <Link key={o.id} role="tab" aria-selected={o.id === party.id} href={`${base}?file=${sel.id}&with=${o.id}`}
                    className={cx("flex shrink-0 items-center gap-2 rounded-xl py-1.5 pe-3 ps-1.5 transition", o.id === party.id ? "bg-ice-100" : "hover:bg-surface-2")}>
                    <Avatar id={o.id} name={o.short} className="size-7 text-[11px]" />
                    <span className="min-w-0">
                      <span dir="auto" className={cx("block truncate text-[13px] text-fg", n ? "font-semibold" : "font-medium")}>{L(o.short)}</span>
                      <span className="block text-[12px] text-muted">{role(sel.s, o.id)}</span>
                    </span>
                    {n > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sea-600 px-1.5 text-[12px] font-semibold tabular-nums text-white">{n}</span>}
                  </Link>
                );
              })}
            </div>
          </header>
          <Thread key={sel.id + party.id + (person ?? "")} me={me} other={party.id} person={party.id === other ? person : undefined} shipment={sel.s?.id ?? GENERAL}
            files={sel.s ? undefined : me.st.shipments.filter((s) => partyTo(s, mine) && partyTo(s, party.id))}
            types={sel.s ? [...new Set(sel.s.checklist.map((i) => i.type))] : undefined} className="flex-1" />
        </section>
      ) : (
        <div className="grid place-items-center max-lg:hidden">
          <p className="text-[13px] text-muted">{mine === OPERATOR ? say(MESSAGES_UI.chooseAConversation) : say(MESSAGES_UI.chooseAShipment)}</p>
        </div>
      )}
      {/* write to someone at a company you work with, about no shipment: only the two of you read it */}
      <Modal open={writing} onClose={() => setWriting(false)} title={say(MESSAGES_UI.newMessage)}>
        <p className="mb-1 text-[13px] text-muted">{say(MESSAGES_UI.thePeopleAtTheCompanies)}</p>
        {contacts.map((o) => {
          const team = Object.values(me.st.people).filter((p) => p.org === o.id && hasJoined(p)).sort((x, y) => Number(!!y.admin) - Number(!!x.admin) || L(x.name).localeCompare(L(y.name)));
          return team.length > 0 && (
            <section key={o.id} className="mt-3">
              <h3 className="px-1 text-[12.5px] text-muted"><span dir="auto" className="font-medium text-fg">{L(o.short)}</span> · {role(undefined, o.id)}</h3>
              <ul className="-mx-2 mt-1">
                {team.map((p) => (
                  <li key={p.id}>
                    <Link href={`${base}?file=${GENERAL}&with=${o.id}&person=${p.id}`} onClick={() => setWriting(false)} className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-surface-2">
                      <Avatar id={p.id} name={p.name} className="size-8 text-[12px]" />
                      <span className="min-w-0">
                        <span dir="auto" className="block truncate text-[14px] font-medium text-fg">{L(p.name)}</span>
                        {p.role && L(p.role) && <span dir="auto" className="block truncate text-[12px] text-muted">{L(p.role)}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </Modal>
    </Card>
  );
}
