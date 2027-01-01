"use client";
import { said } from "@/lib/sila/msg";
import Link from "next/link";
import { Children, createElement, Fragment, isValidElement, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Archive, BarChart3, Building2, CalendarClock, CalendarDays, FilePlus2, Files, House, Inbox, LayoutDashboard, type LucideIcon,
  ArrowLeft, ChevronDown, MessageSquareText, Package, Send, ShieldCheck, Users, X,
} from "lucide-react";
import type { Tone } from "@/lib/labels";
import { useT } from "./i18n-provider";

/** Classes joined; a later width (w-*, per variant) replaces an earlier one, so `cx(field, "w-auto")` is narrow. */
export function cx(...c: (string | false | null | undefined)[]) {
  const all = c.filter(Boolean).join(" ").split(/\s+/).filter(Boolean);
  const group = (k: string) => { const m = /^((?:[a-z0-9-]+:)*)(w-|min-w-|max-w-)/.exec(k); return m ? m[1] + m[2] : undefined; };
  return all.filter((k, i) => { const g = group(k); return !g || !all.slice(i + 1).some((x) => group(x) === g); }).join(" ");
}

const TONES: Record<Tone, string> = {
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  info: "bg-info-soft text-info",
  mark: "bg-mark-soft text-mark",
  neutral: "bg-surface-2 text-muted",
};

export function Badge({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[12px] font-medium", TONES[tone], className)}>
      {children}
    </span>
  );
}

/** Line icons by semantic name, so call sites say what a thing is, not which glyph it uses. */
export const ICON: Record<string, LucideIcon> = {
  compass: House, overview: LayoutDashboard, queue: Package, drafts: FilePlus2, documents: Files, archive: Archive,
  contacts: Users, company: Building2, tenants: Building2, inbox: MessageSquareText, verify: ShieldCheck,
  filings: CalendarClock, stats: BarChart3, sent: Send, health: BarChart3,
};
export const iconOf = (name: string): LucideIcon => ICON[name] ?? Inbox;

export function Card({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  return <div id={id} className={cx("glass min-w-0 rounded-xl shadow-[0_1px_2px_rgb(6_18_42/0.05),0_8px_24px_-18px_rgb(6_18_42/0.2)]", className)}>{children}</div>;
}

/**
 * Details on demand: a summary stays on screen and the rest opens with one press ("Show all 6 checks"). Long lists,
 * evidence and legal references go behind it, so a card leads with what matters.
 */
export function More({ show, hide, children, className }: { show: React.ReactNode; hide: React.ReactNode; children: React.ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {open && children}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={cx("inline-flex items-center gap-1 text-[12.5px] font-medium text-accent-text hover:underline", className)}>
        {open ? hide : show}<ChevronDown className={cx("size-3.5 transition", open && "rotate-180")} />
      </button>
    </>
  );
}

/** An on/off setting, named by `label` (the text beside it says what it does). */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cx("relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition disabled:opacity-50", checked ? "bg-accent" : "bg-line-strong")}>
      <span className={cx("inline-block size-4 rounded-full bg-white shadow-sm transition-transform", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
    </button>
  );
}

export function CardHeader({ title, action, sub, count }: { title: React.ReactNode; action?: React.ReactNode; sub?: React.ReactNode; count?: number }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-line px-5 py-3.5">
      {/* (on a phone an action beside a long line drops below it, instead of squeezing it into a column) */}
      <div className="min-w-0 flex-1 basis-40">
        <h2 className="text-[15px] font-semibold text-fg">{title}{count !== undefined && <span className="ms-2"><bdi className="font-normal tabular-nums text-faint">{count}</bdi></span>}</h2>
        {sub && <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, sub, actions, crumb }: { title: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode; crumb?: React.ReactNode }) {
  return (
    <div className="rise mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {crumb && <div className="mb-1 text-[13px] text-muted">{crumb}</div>}
        <h1 className="title text-[22px] text-fg sm:text-[26px]">{title}</h1>
        {sub && <p className="mt-1.5 max-w-3xl text-[14px] leading-relaxed text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const TONE_TEXT: Record<Tone, string> = { ok: "text-ok", warn: "text-warn", bad: "text-bad", info: "text-info", mark: "text-mark", neutral: "text-muted" };

export function Stat({ label, value, hint, tone, href }: { label: React.ReactNode; value: React.ReactNode; hint?: React.ReactNode; tone?: Tone; href?: string }) {
  const body = (
    <>
      <div className="text-[13px] font-medium text-muted">{label}</div>
      <div className="title mt-1.5 text-[26px] tabular-nums text-fg sm:text-[28px]">{value}</div>
      {hint && <div className={cx("mt-1 text-[12.5px]", tone ? TONE_TEXT[tone] : "text-muted")}>{hint}</div>}
    </>
  );
  // with somewhere to go: the whole card opens the list it counts
  return href
    ? <Card className="transition hover:border-line-strong"><Link href={href} className="block rounded-[inherit] p-4 sm:p-5">{body}</Link></Card>
    : <Card className="p-4 sm:p-5">{body}</Card>;
}

const base = "inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-[13.5px] font-medium transition max-sm:min-h-11 disabled:cursor-not-allowed disabled:opacity-45";
export const btn = {
  primary: cx(base, "bg-accent text-accent-fg shadow-[0_1px_2px_rgb(6_18_42/0.2)] hover:bg-accent-hover"),
  secondary: cx(base, "border border-line-strong bg-surface-solid text-fg hover:bg-ice-50"),
  ghost: cx(base, "px-3 text-muted hover:bg-surface-2 hover:text-fg"),
  danger: cx(base, "border border-bad/30 bg-bad-soft text-bad hover:border-bad/60"),
  ok: cx(base, "bg-ok text-white hover:opacity-90"),
};

/** Larger buttons for the public site's heroes and calls to action (44px+ tap targets on phones). */
const baseLg = "inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-[15px] font-medium transition max-sm:min-h-12";
export const btnLg = {
  primary: cx(baseLg, "bg-accent text-accent-fg shadow-[0_1px_2px_rgb(6_18_42/0.2)] hover:bg-accent-hover"),
  secondary: cx(baseLg, "border border-line-strong bg-surface-solid text-fg hover:bg-ice-50"),
};

export const field = "block w-full max-w-full rounded-lg border border-line-strong bg-surface-solid px-3 py-2 text-[13.5px] max-sm:text-[16px] text-fg outline-none transition placeholder:text-faint focus:border-sea-400 focus:ring-4 focus:ring-sea-400/15";
export const label = "mb-1.5 block text-[12px] font-medium text-muted";

const dayShown = (iso: string) => (/^\d{4}-\d\d-\d\d$/.test(iso) ? `${iso.slice(8)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : "");
/** "09.12.2026" (also with "/", "-" or a space between) as the day "2026-12-09"; none for anything that is not a real day. */
const dayRead = (t: string) => {
  // (a day pasted or filled as "2026-12-09" is taken as it is: the live suites fill the fields so)
  const m = /^(\d{1,2})[.\s/-](\d{1,2})[.\s/-](\d{4})$/.exec(t.trim()), y = /^(\d{4})-(\d\d)-(\d\d)$/.exec(t.trim());
  if (!m && !y) return "";
  const iso = y ? y[0] : `${m![3]}-${m![2].padStart(2, "0")}-${m![1].padStart(2, "0")}`, d = new Date(`${iso}T00:00:00Z`);
  return !isNaN(+d) && d.toISOString().slice(0, 10) === iso ? iso : "";
};
/**
 * A day typed and shown as DD.MM.YYYY whatever the browser's language is (a native date input follows the browser's, so
 * "12/09/2026" reads as December or September by the phone it is on). Stands where `<input type="date">` stood: `value`
 * and what `onChange` is given are the day as "YYYY-MM-DD", "" while it is not a whole real day.
 * shortcut: `min` and `max` are not enforced here (a native input never refused them either), the callers' rules decide.
 */
export function DayInput({ value, onChange, className, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & { value: string; onChange: (e: { target: { value: string } }) => void }) {
  const { lang } = useT();
  const [draft, setDraft] = useState<string | null>(null);
  const day = (value ?? "").slice(0, 10);
  // what is being typed stays as typed until it is a whole day, and gives way to a day set from outside (autofill)
  const text = draft !== null && dayRead(draft) === day ? draft : dayShown(day);
  // (a typed day has no picker to hold it to its bounds: one before `min` or after `max` is marked, as a date field marks it)
  const out = !!day && ((!!rest.min && day < String(rest.min).slice(0, 10)) || (!!rest.max && day > String(rest.max).slice(0, 10)));
  const bad = (draft !== null && draft.trim() !== "" && !dayRead(draft)) || out;
  // (typed as ДД.ММ.ГГГГ, or chosen on the calendar beside it: the browser's own, kept out of sight, gives the day; the
  // owner, c58, c73)
  const pick = useRef<HTMLInputElement>(null);
  const inline = /(^|\s)w-(auto|\d)/.test(className ?? "");
  return (
    <span className={cx("relative", inline ? "inline-block" : "block")}>
    <input {...rest} type="text" data-day="" inputMode="numeric" autoComplete="off" maxLength={10} value={text} placeholder={said(lang, "shell.dayFormat")} aria-invalid={bad || undefined}
      className={cx(className, "pe-9", bad && "border-bad!")}
      onChange={(e) => {
        const t = e.target.value, next = t.length > text.length && /^\d\d(\.\d\d)?$/.test(t) ? `${t}.` : t;
        setDraft(next);
        onChange({ target: { value: dayRead(next) } });
      }}
      onBlur={(e) => { if (draft !== null && dayRead(draft)) setDraft(null); rest.onBlur?.(e); }} />
    <input ref={pick} type="date" tabIndex={-1} aria-hidden value={day} min={rest.min} max={rest.max} disabled={rest.disabled}
      onChange={(e) => { setDraft(null); onChange({ target: { value: e.target.value } }); }}
      className="pointer-events-none absolute bottom-0 end-0 size-px opacity-0" />
    {/* (the calendar is a pointer's shortcut: the day is typed in the field, which is what a keyboard, a screen reader
        and a form's own buttons know; out of the accessibility tree, so it is never taken for the form's button) */}
    {!rest.disabled && !rest.readOnly && <button type="button" tabIndex={-1} aria-hidden title={said(lang, "shell.openCalendar")}
      onClick={() => { try { pick.current?.showPicker(); } catch { pick.current?.focus(); } }}
      className="absolute inset-y-0 end-1 my-auto grid h-7 w-7 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-fg"><CalendarDays className="size-4" /></button>}
    </span>
  );
}

/** A column's heading; `end` for a column of amounts or counts, set to the end as its figures are. */
export function Th({ children, className, end }: { children?: React.ReactNode; className?: string; end?: boolean }) {
  return <th className={cx("px-4 py-2.5 text-[12.5px] font-medium text-muted", end ? "text-end" : "text-start", className)}>{children}</th>;
}
export function Td({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <td className={cx("px-4 py-3.5 align-middle text-[13.5px]", className)}>{children}</td>;
}

export function Flag({ cc }: { cc: string }) {
  const f = cc.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
  return <span aria-hidden className="text-base leading-none">{f}</span>;
}

/** Tabs that filter a list (shipments by stage, documents sent or received): the same underlined look as a view's TabBar, in place rather than sticky. */
export function Tabs<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { value: T; label: React.ReactNode; count?: number }[]; label?: string }) {
  // the tab shown is in sight, on a phone too where the row scrolls (a list that opens on its archive): the row scrolls
  // sideways to it, the page doesn't move
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = row.current, el = r?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!r || !el) return;
    const a = el.getBoundingClientRect(), b = r.getBoundingClientRect();
    if (a.left < b.left) r.scrollBy({ left: a.left - b.left - 8 });
    else if (a.right > b.right) r.scrollBy({ left: a.right - b.right + 8 });
  }, [value]);
  return (
    <div className="border-b border-line">
      <div ref={row} role="tablist" aria-label={label} className="scroll-row -mb-px flex gap-1 overflow-x-auto">
        {/* a tab with nothing in it isn't shown: the first (the whole list) and the one in view stay (the owner, c11) */}
        {items.filter((it, i) => it.count !== 0 || i === 0 || it.value === value).map((it) => (
          <button key={it.value} role="tab" aria-selected={value === it.value} onClick={() => onChange(it.value)}
            className={cx("inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-[13.5px] font-medium transition",
              value === it.value ? "border-navy-800 text-fg" : "border-transparent text-muted hover:text-fg")}>
            {it.label}
            {it.count !== undefined && <span className="min-w-5 rounded-full bg-surface-2 px-1.5 text-center text-[12px] font-semibold tabular-nums text-muted">{it.count}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * The tab a view is on, kept in the address (#tab) so a link, a notification or the back button opens it. Until one is
 * picked it shows `start` (or the first tab), which can depend on data that arrives after the first render. `go` also
 * brings the tab bar back into view when the page was scrolled past it.
 */
export function useHashTab<T extends string>(tabs: readonly T[], start?: T) {
  const [picked, setPicked] = useState<string | undefined>(() => (typeof window === "undefined" ? undefined : window.location.hash.slice(1) || undefined));
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = () => setPicked(window.location.hash.slice(1) || undefined);
    // a link inside the app renders the page before the address carries its #tab; read it again once mounted
    on();
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const tab = picked && (tabs as readonly string[]).includes(picked) ? (picked as T) : start ?? tabs[0];
  const go = (t: T) => {
    setPicked(t);
    history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${t}`);
    const top = bar.current ? bar.current.getBoundingClientRect().top + window.scrollY - 61 : 0;
    if (window.scrollY > top) window.scrollTo({ top });
  };
  return { tab, go, bar };
}

/**
 * Underlined tabs across the top of a view (a file, the broker's clients, customs posts). Sticks under the app's
 * top bar and scrolls sideways on phones. Counts can carry a tone for what needs attention.
 */
export function TabBar<T extends string>({ label, value, onChange, items, barRef, back }: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: React.ReactNode; count?: number; tone?: "warn" | "bad" | "mark" }[];
  barRef?: React.Ref<HTMLDivElement>;
  /** the list the view was opened from: on a phone, a way back that stays on screen as the view scrolls */
  back?: { href: string; label: string };
}) {
  const row = useRef<HTMLDivElement>(null);
  const { lang } = useT();
  // the row scrolls sideways on phones: bring the chosen tab into view when it changes (or a link opened it), and again
  // when the tabs change width (a font arriving, a count appearing)
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const bring = () => {
      const tab = el.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!tab) return;
      const r = el.getBoundingClientRect(), t = tab.getBoundingClientRect();
      if (t.left < r.left) el.scrollLeft -= r.left - t.left + 16;
      else if (t.right > r.right) el.scrollLeft += t.right - r.right + 16;
    };
    bring();
    const ro = new ResizeObserver(bring);
    for (const c of Array.from(el.children)) ro.observe(c);
    return () => ro.disconnect();
  }, [value, lang]);
  return (
    <div ref={barRef} className="sticky top-[61px] z-10 -mx-4 mb-6 flex items-stretch border-b border-line bg-bg/92 px-4 backdrop-blur-xl sm:-mx-8 sm:px-8 print:hidden">
      {back && <Link href={back.href} aria-label={back.label} title={back.label} className="-ms-2 me-1 flex shrink-0 items-center rounded-lg px-2 text-muted hover:text-fg lg:hidden"><ArrowLeft className="size-5" /></Link>}
      <div ref={row} role="tablist" aria-label={label} className="scroll-row -mb-px flex min-w-0 flex-1 gap-1 overflow-x-auto">
        {items.map((t) => (
          <button key={t.value} role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
            className={cx("inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-3 text-[13.5px] font-medium transition",
              value === t.value ? "border-navy-800 text-fg" : "border-transparent text-muted hover:text-fg")}>
            {t.label}
            {t.count !== undefined && <span className={cx("min-w-5 rounded-full px-1.5 text-center text-[12px] font-semibold tabular-nums",
              t.tone === "bad" ? "bg-bad-soft text-bad" : t.tone === "warn" ? "bg-warn-soft text-warn" : t.tone === "mark" ? "bg-mark-soft text-mark" : "bg-surface-2 text-muted")}>{t.count}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Keyboard behaviour for anything that sits on top of the page (a dialog, a drawer, the phone menu): it takes focus
 * when it opens, Tab stays inside it, and focus goes back where it was when it closes. Escape is the caller's.
 */
export function useFocusTrap(ref: React.RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    const before = document.activeElement as HTMLElement | null;
    const stops = () => Array.from(el.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
      .filter((x) => x.getClientRects().length > 0);
    // the panel itself, not its first field: no keyboard popping up on a phone
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const list = stops();
      if (!list.length) { e.preventDefault(); return; }
      const first = list[0], last = list[list.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === first || at === el || !el.contains(at))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || !el.contains(at))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); if (before?.isConnected) before.focus({ preventScroll: true }); };
  }, [active, ref]);
}

/**
 * An overlay drawn on the screen, not inside the page: a fixed element inside a frosted card (backdrop-filter) or
 * an animated one (transform) is placed and clipped by that card, which on a phone left a panel inside a card.
 */
export function Layer({ children }: { children: React.ReactNode }) {
  return typeof document === "undefined" ? null : createPortal(children, document.body);
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean | "page" }) {
  const { lang } = useT();
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  useFocusTrap(panel, open);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <Layer>
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-navy-950/55 backdrop-blur-sm" onClick={onClose} />
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal aria-labelledby={id} className={cx("rise relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-xl bg-surface-solid text-fg shadow-2xl outline-none sm:rounded-xl", wide === "page" ? "sm:max-w-4xl lg:max-w-6xl" : wide ? "sm:max-w-4xl" : "sm:max-w-lg")}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id={id} className="text-[15px] font-semibold">{title}</h2>
          <button onClick={onClose} className="-me-2 rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-fg" aria-label={said(lang, "shell.close")}><X className="size-4" /></button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {/* (on a phone the note beside the buttons stands on a line of its own, the buttons under it) */}
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4 max-sm:[&>p]:w-full max-sm:[&>span]:w-full">{footer}</div>}
      </div>
    </div>
    </Layer>
  );
}

type Ask = { title: string; body?: string; confirm: string; danger?: boolean; run: () => void };
/** A confirmation inside the page, in the reader's language, instead of the browser's: `ask(...)` opens it; the action runs on confirm. */
export function useConfirm() {
  const [q, setQ] = useState<Ask | null>(null);
  const { lang } = useT();
  const node = (
    <Modal open={!!q} onClose={() => setQ(null)} title={q?.title ?? ""}
      footer={<><button onClick={() => setQ(null)} className={btn.ghost}>{said(lang, "shell.cancel")}</button><button onClick={() => { q?.run(); setQ(null); }} className={q?.danger ? btn.danger : btn.primary}>{q?.confirm}</button></>}>
      {q?.body && <p className="text-[13.5px] leading-relaxed text-muted">{q.body}</p>}
    </Modal>
  );
  return [node, setQ] as const;
}

export function Empty({ icon, title, sub, action }: { icon: string; title: React.ReactNode; sub?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-surface-2 text-faint">{createElement(iconOf(icon), { className: "size-5", strokeWidth: 1.75 })}</span>
      <div className="mt-3 text-[14.5px] font-semibold">{title}</div>
      {sub && <p className="mt-1 max-w-sm text-[13px] text-muted">{sub}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** The values a select's options carry, as the browser reads them (an option without a value, its text). */
function optionValues(children: ReactNode): string[] {
  return Children.toArray(children).flatMap((c) => {
    if (!isValidElement(c)) return [];
    const p = c.props as { value?: unknown; children?: ReactNode };
    if (c.type === Fragment) return optionValues(p.children);
    if (c.type !== "option") return [];
    return [p.value !== undefined ? String(p.value) : typeof p.children === "string" ? p.children : ""];
  });
}
/** What a select shows when its value is none of its options. */
const UNSET = "\u2014";
/**
 * A choice from a list: every select in the app is this one (server/scripts/check-facts.mjs, hand-selects). Its value
 * reads as chosen only when one of its options carries it; otherwise it reads unset, never as the first option, which
 * the browser shows in its place (manual run E2: "Correct the details" showed the brokerage that had just declined the
 * shipment as its broker, the shipment having none).
 */
export function Select({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  if (!("value" in props) || props.multiple) return <select {...props}>{children}</select>;
  const v = props.value === undefined || props.value === null ? "" : String(props.value);
  return <select {...props} value={v}>{!optionValues(children).includes(v) && <option value={v} disabled>{UNSET}</option>}{children}</select>;
}
