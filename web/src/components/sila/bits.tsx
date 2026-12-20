"use client";
import { said } from "@/lib/sila/msg";
import { BANK_DOCS } from "@/lib/sila/bank";
import { spellOut } from "@/lib/sila/spell";
import Link from "next/link";
import { useCallback, useSyncExternalStore } from "react";
import { CircleAlert, FileText, Plane, Ship, TrainFront, Truck, type LucideIcon } from "lucide-react";
import { type Bi, type Lang, tidy } from "@/lib/i18n";
import { COUNTRY, ITEM_STATE, OVERDUE, postName } from "@/lib/sila/catalog";
import { gateOf, hasArrived, isAsk, isOverdue, kybNeed, leavesFrom } from "@/lib/sila/engine";
import { arrivalWord } from "@/lib/sila/arrival";
import type { ChecklistItem, Me, Mode, Org, Shipment, State } from "@/lib/sila/types";
import { throughBanks } from "@/lib/sila/types";
import { KYB_STATUS, kybStatus } from "@/lib/sila/kyb";
import { awaitsVerification, papersWhy } from "@/lib/sila/policy";
import { fileBadge, fileRow } from "@/lib/sila/list-page";
import { useSila } from "@/lib/sila/store";
import { useMe } from "@/lib/sila/me";
import { dateFormat, fmtDate, homeAt, homeDay, relDays } from "@/lib/format";
import { useT } from "../i18n-provider";
import { Badge, cx, DayInput, Flag } from "../ui";
import { HOME } from "@/lib/sila/home";
import { roleOn } from "@/lib/sila/parties-card";
import { stillToName } from "@/lib/sila/participants";
import { journeySteps } from "@/lib/sila/journey";
import { BITS_UI } from "@/lib/sila/shell-ui";
import { stillNeededWords } from "@/lib/sila/org-words";
import { amendmentAsked, rowChecked, rowStage, sentBack, sentBackBy, toSend } from "@/lib/sila/rows";

// A clock that ticks once a minute, so renders stay pure (React compiler) and "overdue" stays current.
const minute = () => Math.floor(Date.now() / 60_000) * 60_000;
let nowCache = minute();
function subscribeNow(cb: () => void) {
  const t = setInterval(() => { nowCache = minute(); cb(); }, 30_000);
  return () => clearInterval(t);
}
/** A sentence with references in it ("CL-2026-0871", "EUR", an e-mail address), as written. */
export function WithRefs({ text }: { text: string; numbered?: boolean }) {
  return <>{text}</>;
}

export function useNow() {
  return useSyncExternalStore(subscribeNow, () => nowCache, () => nowCache);
}
/** The same minute clock, read once: for counts worked out outside a component (menu badges). */
export const nowMinute = () => nowCache;

/** Not for now: it can't be sent yet, or it isn't asked yet (item-words.ts notYet). */
export { notYet } from "@/lib/sila/item-words";

export { correctable, onlyArrivalDate, submitOpen, submitRefusal, submitWhy } from "@/lib/sila/plan";

export const MODE_ICON: Record<Mode, LucideIcon> = { sea: Ship, air: Plane, land: Truck, rail: TrainFront };

/** "in 3 days", "2 days ago", "today" */
export const rel = (iso: string | undefined, lang: Lang, now = nowCache) => relDays(iso, lang, now);
/** The arrival day said from today at the file's post (arrival.ts arrivalWord), the day "arrived" is read by: a file at
 * Vladivostok that has arrived there is never "tomorrow" by Moscow's day (manual run, broker desk, 20 December). */
export const relArrival = (s: { eta?: string; post?: string }, lang: Lang, now = nowCache) => (s.eta ? arrivalWord(s.eta, lang, now, s.post) : relDays(undefined, lang, now));

/**
 * What a company accepts in registering or opening its account, and where its people's data is said to go, before any
 * of it is collected (Data Privacy Protection Regulation No. 26 of 2024). `act`: the button's own verb.
 */
export function TermsLine({ act, className }: { act: "register" | "account"; className?: string }) {
  const say = useSay();
  return (
    <p className={cx("text-[12.5px] text-muted", className)}>
      {act === "register" ? say(BITS_UI.byRegisteringYourCompanyAccepts) : say(BITS_UI.byCreatingTheAccountYour)}
      <Link href="/terms/" target="_blank" className="font-medium text-accent-text">{say(BITS_UI.generalTermsAndConditions)}</Link>
      {say(BITS_UI.andYouConfirmYouHave)}
      <Link href="/privacy/" target="_blank" className="font-medium text-accent-text">{say(BITS_UI.privacyPolicy)}</Link>.
    </p>
  );
}

export function useTx() {
  const { lang } = useT();
  // a name that ends in a full stop ("Pvt. Ltd.") at the end of a sentence doesn't get a second one; a body's
  // initials are spelled out the first time a text uses them (spell.ts). The same function while the language stays,
  // so a screen's effect that uses it runs once, not on every render (the account page asked the server for its lists
  // dozens of times a second: the gap audit of 7 November)
  return useCallback((en: string, ru?: string) => (lang === "ru" && ru !== undefined ? tidy(ru) : tidy(spellOut(en))), [lang]);
}
/** A sentence the rules core says about a file (its words functions), laid out as useTx lays out its own. */
export function useSay() {
  const tx = useTx();
  return useCallback((w: Bi | undefined) => (w ? tx(w.en, w.ru) : ""), [tx]);
}

/** What a button still waits for, said beside it as the register page does, never a button that does nothing: one line, "Still needed: …". */
export function StillNeeded({ items, className }: { items: (string | false | undefined)[]; className?: string }) {
  const say = useSay();
  const left = items.filter((x): x is string => !!x);
  return left.length ? <p role="status" className={cx("text-[12.5px] text-warn", className)}>{say(stillNeededWords(left))}</p> : null;
}

/**
 * The day an officer gives for an answer, with what it asks for: the asker's to set (no rule sets one for it), so it is
 * optional, and without one the request has no due date. `value` is a day (YYYY-MM-DD); `byOf` turns it into the time.
 */
export function AnswerBy({ value, onChange, id }: { value: string; onChange: (v: string) => void; id: string }) {
  const say = useSay();
  return (
    <label htmlFor={id} className="inline-flex items-center gap-2 text-[12.5px] text-muted">
      {say(BITS_UI.answerByIfYouSet)}
      <DayInput id={id} min={homeDay(nowCache)} value={value} onChange={(e) => onChange(e.target.value)} className="ltr rounded-md border border-line-strong bg-surface-solid px-2 py-1 text-[12.5px] text-fg outline-none focus:border-sea-400" />
    </label>
  );
}
export const byOf = (day: string) => (day ? homeAt(day, "09:00") : undefined);

/** A file's stage as the importer's side reads it, as its model has it (list-page.ts fileBadge). */
export function StageBadge({ s, className }: { s: Shipment; className?: string }) {
  const { L } = useT();
  const x = fileBadge(useSila(), s);
  return <Badge tone={x.tone} className={className}>{L(x.text)}</Badge>;
}

/** Where a company off the importer's side stands on a file, by its own step on it (list-page.ts fileBadge). */
export function PartBadge({ s, me, className }: { s: Shipment; me: Me; className?: string }) {
  const { L } = useT();
  const x = fileBadge(useSila(), s, me, useNow());
  return <Badge tone={x.tone} className={className}>{L(x.text)}</Badge>;
}

/**
 * The shipment's journey, the way people think of it: opened, shipped, arrived, declared, released, each with its date.
 * A step is done when the file shows it (the transport document is in, the declaration number is recorded) or, for
 * shipping and arrival, when its date has passed. A date that passed without the step happening shows as late.
 */
export function Journey({ s }: { s: Shipment }) {
  const { lang } = useT();
  const now = useNow();
  const st = useSila();
  const day = (iso?: string) => (iso ? dateFormat(HOME.locale[lang], { day: "numeric", month: "short", timeZone: HOME.timeZone }).format(new Date(iso)) : "");
  const t = (en: string, ru?: string) => (lang === "ru" && ru !== undefined ? ru : en);
  // (the stages and their names from the rules core, the walks' reading too: journey.ts)
  const steps = journeySteps(st, s, now).map((x) => ({ label: x.label[lang], when: day(x.at), done: x.done, late: x.late }));
  const cur = steps.findIndex((x) => !x.done);
  return (
    <ol className="grid grid-cols-4 gap-1.5 sm:gap-2" aria-label={t("Journey", "Маршрут поставки")}>
      {steps.map((x, i) => (
        <li key={i} className="min-w-0">
          <div className={cx("h-1 rounded-full", x.done ? "bg-sea-500" : i === cur ? (x.late ? "bg-warn" : "bg-sea-300") : "bg-line-strong")} />
          <div className={cx("mt-1.5 truncate text-[12px] leading-tight sm:text-[12.5px]", i === cur ? "font-semibold text-fg" : x.done ? "text-muted" : "text-faint")}>{x.label}</div>
          {x.when && <div className={cx("truncate text-[12px] leading-tight", x.late ? "font-medium text-warn" : "text-faint")}>{x.when}</div>}
        </li>
      ))}
    </ol>
  );
}

export function Progress({ s, className }: { s: Shipment; className?: string }) {
  // (its documents checked, as the list's model counts them: list-page.ts fileRow)
  const { done, total, bad } = fileRow(useSila(), s).checked;
  return (
    <div className={cx("flex items-center gap-2.5", className)}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
        <div className={cx("h-full rounded-full", bad ? "bg-bad" : done === total ? "bg-ok" : "bg-sea-500")} style={{ width: `${(done / Math.max(1, total)) * 100}%` }} />
      </div>
      <span className="text-[12px] tabular-nums text-muted">{done}/{total}</span>
    </div>
  );
}

export function RouteLine({ s, compact }: { s: Shipment; compact?: boolean }) {
  const { L, lang } = useT();
  const Icon = MODE_ICON[s.mode];
  return (
    // (never wider than the row it sits in, there beside the file's stage: a long place is cut short, not the page widened)
    <div className={cx("flex min-w-0 max-w-full flex-wrap items-center gap-x-1.5 gap-y-1 text-muted", compact ? "text-[12.5px]" : "text-[13.5px]")}>
      <Icon className="size-4 shrink-0 text-faint" strokeWidth={1.75} />
      <span className="min-w-0 max-w-full truncate">{L(leavesFrom(s))}</span>
      <span className="inline-block text-faint">→</span>
      {/* the arrival runs on after a comma, so a line that wraps never starts with a separator (the icon says the mode) */}
      <span className="min-w-0 max-w-full truncate">{L(postName(s.post))}{!compact && s.eta ? (",") : ""}</span>
      {!compact && s.eta && <span className="text-faint">{lang === "ru" ? (hasArrived(s) ? "прибыло" : "прибывает") : hasArrived(s) ? "arrived" : "arrives"} {fmtDate(s.eta, lang)} ({arrivalWord(s.eta, lang, nowCache, s.post)})</span>}
    </div>
  );
}

export function ItemBadge({ it, arrives, quiet }: { it: ChecklistItem; arrives?: string; quiet?: boolean }) {
  const { L } = useT();
  const say = useSay();
  const now = useNow();
  if (isOverdue(it, now) && toSend(it)) return <Badge tone={OVERDUE.tone}>{L(OVERDUE.label)}</Badge>;
  // customs (given the arrival date): a document not in yet is missing, except the delivery order, which the shipping
  // agent only issues once the goods land, and an agency's release, given on the declaration
  if (arrives && toSend(it)) return gateOf(it) === "release"
    ? <Badge tone="neutral">{say(BITS_UI.afterTheDeclaration)}</Badge>
    : it.type === "DO" && new Date(arrives).getTime() > now
      ? <Badge tone="neutral">{say(BITS_UI.afterArrival)}</Badge>
      : <Badge tone="warn">{say(BITS_UI.notInYet)}</Badge>;
  // `quiet`: where a heading or the row's own button already says it's still to come, only a real status shows
  if (quiet && toSend(it)) return null;
  // a credit in force with an amendment asked of its bank: it stands as issued until an amendment is accepted
  if (amendmentAsked(it)) return <Badge tone="warn">{say(BITS_UI.amendmentAsked)}</Badge>;
  // sent back by someone (the importer, the broker, the bank) rather than flagged by a check: say so (a credit is
  // amended, never corrected)
  if (sentBack(it) && sentBackBy(it)) return it.type === "LC" ? <Badge tone="warn">{say(BITS_UI.amendmentAsked)}</Badge> : <Badge tone="bad">{say(BITS_UI.returnedForCorrection)}</Badge>;
  // a bank's own paper (the credit it issued) isn't Sila's to check: it is in, as the bank issued it
  if (rowChecked(it) && BANK_DOCS.includes(it.type)) return <span className="text-[12px] text-muted">{say(BITS_UI.in)}</span>;
  // nor a document asked beyond the checklist: no check reads it, it is received (the owner, 9 November)
  if (rowChecked(it) && isAsk(it)) return <span className="text-[12px] text-muted">{say(BITS_UI.received)}</span>;
  // an agency's release applied for: with the agency now, not waiting to be submitted
  return <Badge tone={ITEM_STATE[rowStage(it)].tone}>{L(ITEM_STATE[rowStage(it)].label)}</Badge>;
}

// where a credit's latest amendment stands (doc-words.ts)
export { amendmentNote } from "@/lib/sila/doc-words";

// the tag on a document customs or an agency asked for (item-words.ts)
export { questionTag } from "@/lib/sila/item-words";

/** A mark next to a company that isn't fully verified: amber while checks are still to make, red when on hold or refused. */
export function TrustMark({ org, className }: { org?: Org; className?: string }) {
  const { L } = useT();
  const me = useMe();
  const status = kybStatus(org);
  // how far Sila's own verification of a company has got is for the companies dealing with it, not customs or an agency
  if (!org || status === "verified" || me?.ws === "customs" || me?.ws === "agency") return null;
  // a company no file asks to verify isn't marked for it: only a hold or a refusal shows then
  if (status !== "hold" && status !== "refused" && !(me && (kybNeed(me.st, org.id) || awaitsVerification(me.st, org.id) || papersWhy(me.st, org.id)))) return null;
  return <CircleAlert className={cx("size-3.5 shrink-0", status === "hold" || status === "refused" ? "text-bad" : "text-warn", className)} aria-label={L(KYB_STATUS[status])} role="img" />;
}

/** A party by name, or "You" for the company looking; its verification mark when it isn't verified. */
function partyName(o: Org | undefined, self: string | undefined, L: (b: Bi) => string, lang: Lang) {
  return o && o.id === self ? (said(lang, "shell.you")) : L(o?.short ?? { en: "—", ru: "—" });
}
/** A party by name that opens its profile (`onParty`), where one is shown. */
function PartyName({ o, self, onParty }: { o?: Org; self?: string; onParty?: (id: string) => void }) {
  const { L, lang } = useT();
  const name = partyName(o, self, L, lang);
  return o && onParty && o.id !== self
    ? <button type="button" onClick={() => onParty(o.id)} className="text-start underline decoration-sea-300 underline-offset-2 hover:text-sea-600">{name}</button>
    : <>{name}</>;
}

/**
 * One side of a shipment: who sends it and from where (with the origin's flag), or who receives it in Russia and where
 * it lands (with the transport). `self` is the company looking, shown as "You".
 */
export function ShipSide({ s, st, side, self, extra, onParty }: { s: Shipment; st: Pick<State, "orgs">; side: "from" | "to"; self?: string; extra?: React.ReactNode; onParty?: (id: string) => void }) {
  const { L } = useT();
  const Icon = MODE_ICON[s.mode];
  // (a further supplier, whose view leaves the first supplier's place empty, sends its own goods: view.ts strangersLeft)
  const o = st.orgs[side === "from" ? s.exporter || (self && s.suppliers?.includes(self) ? self : "") : s.importer];
  return (
    <div className="min-w-0 text-[12px]">
      <div className="flex min-w-0 items-start gap-1 text-[12.5px] font-medium leading-snug text-fg"><span className="min-w-0 break-words"><PartyName o={o} self={self} onParty={onParty} /></span>{o?.id !== self && <TrustMark org={o} className="mt-0.5" />}</div>
      <div className="mt-0.5 flex min-w-0 items-start gap-1.5 text-muted">
        {side === "from" ? <Flag cc={s.origin.from ?? s.origin.country} /> : <Icon className="size-3.5 shrink-0 text-faint" strokeWidth={1.75} />}
        <span className="min-w-0 break-words">{side === "from" ? L(leavesFrom(s)) : L(postName(s.post))}</span>
      </div>
      {extra}
    </div>
  );
}

/** The two sides of a shipment side by side, one arrow between. `extra` goes under the receiving side, e.g. the broker. */
export function FromTo({ s, st, self, extra, onParty }: { s: Shipment; st: Pick<State, "orgs">; self?: string; extra?: React.ReactNode; onParty?: (id: string) => void }) {
  return (
    <div className="mt-1.5 grid max-w-[32rem] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-x-3">
      <ShipSide s={s} st={st} side="from" self={self} onParty={onParty} />
      <span aria-hidden className="inline-block pt-px text-[12px] text-faint">→</span>
      <ShipSide s={s} st={st} side="to" self={self} extra={extra} onParty={onParty} />
    </div>
  );
}

/** The two sides in one line, for narrow lists: "Ningbo Everbright Lighting → You". */
export function PartiesLine({ s, st, self, className }: { s: Pick<Shipment, "exporter" | "importer"> & Partial<Pick<Shipment, "suppliers">>; st: Pick<State, "orgs">; self?: string; className?: string }) {
  const { L, lang } = useT();
  const exp = st.orgs[s.exporter || (self && s.suppliers?.includes(self) ? self : "")], imp = st.orgs[s.importer];
  return (
    <span className={cx("flex min-w-0 flex-wrap items-center gap-x-1.5 text-[12.5px] leading-snug text-muted", className)}>
      <span className="inline-flex items-center gap-1">{partyName(exp, self, L, lang)}{exp?.id !== self && <TrustMark org={exp} />}</span>
      {/* the arrow travels with the receiver, so a wrapped line starts "→ …" */}
      <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block text-faint">→</span>{partyName(imp, self, L, lang)}</span>
    </span>
  );
}

/** A company by its short name, with its country's flag (unless the line already says where) and its verification mark. */
export function OrgLine({ org, className, flag = true }: { org?: Org; className?: string; flag?: boolean }) {
  const { L } = useT();
  if (!org) return <span className={className}>—</span>;
  return (
    // (max-w-full: a long name is cut short to the space it has, never widens a phone's page, 7 November)
    <span className={cx("inline-flex min-w-0 max-w-full items-center gap-1.5", className)}>
      {flag && <Flag cc={org.country} />}
      <span className="truncate">{L(org.short)}</span>
      <TrustMark org={org} />
    </span>
  );
}

/**
 * Who's on the file: its two sides (the sender and origin, the receiver and port), then the others who work on it,
 * each by role. `self` is the company looking, shown as "You".
 */
export function Parties({ s, st, self, onParty }: { s: Shipment; st: State; self?: string; onParty?: (id: string) => void }) {
  const { L } = useT();
  // the others who work on it, each once by its role on the file (parties-card.ts roleOn): a forwarder that also
  // handles the arrival, or a line that is its own agent, is one row
  const ids = [...(s.suppliers ?? []).filter((o) => o !== self || !!s.exporter), s.forwarder, s.line, s.agent, s.broker,
    throughBanks(s) ? s.bank : undefined];
  const shown = [...new Set(ids)].filter((id): id is string => !!id && !!st.orgs[id]).map((id): [string, string] => [L(roleOn(st, s, id)), id]);
  // the parts the file's acts call for that no company is named in yet, and who names each (participants.ts)
  const toName = stillToName(st, s, self);
  return (
    <div>
      <FromTo s={s} st={st} self={self} onParty={onParty} />
      {shown.length + toName.length > 0 && (
        <dl className="mt-3.5 space-y-1.5 border-t border-line pt-3 text-[12.5px]">
          {shown.map(([k, id]) => (
            <div key={`${k}-${id}`} className="flex min-w-0 items-baseline gap-3">
              <dt className="w-28 shrink-0 text-muted">{k}</dt>
              <dd className="flex min-w-0 items-center gap-1 font-medium text-fg"><span className="min-w-0 break-words"><PartyName o={st.orgs[id!]} self={self} onParty={onParty} /></span>{id !== self && <TrustMark org={st.orgs[id!]} />}</dd>
            </div>
          ))}
          {toName.map((w) => (
            <div key={`to-name-${w.label.en}`} className="flex min-w-0 items-baseline gap-3">
              <dt className="w-28 shrink-0 text-muted">{L(w.label)}</dt>
              <dd className="min-w-0 break-words text-muted">{L(w.line)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

export function DocIcon({ className }: { className?: string }) {
  return <FileText className={cx("size-4 text-sea-600", className)} strokeWidth={1.6} />;
}

export function countryName(cc: string, L: (b: Bi) => string) {
  return COUNTRY[cc] ? L(COUNTRY[cc]) : cc;
}
