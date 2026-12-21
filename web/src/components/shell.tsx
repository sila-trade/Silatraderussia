"use client";
import { said } from "@/lib/sila/msg";
import { openFindings } from "@/lib/sila/diligence";
import { alertsOf, turnedDown, verifyingWords } from "@/lib/sila/kyb";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  Activity,
  Archive, ArrowLeft, ArrowLeftRight, BarChart3, Bell, BookOpen, Building2, Check, ChevronDown, FilePlus2, Files, FolderOpen, House,
  Eye, Inbox, Landmark, LayoutDashboard, LifeBuoy, Lightbulb, ListChecks, LogOut, type LucideIcon, Menu, MessageSquareText, MessagesSquare, Package, Radar, RotateCcw, ScanSearch, ShieldBan, ShieldCheck,
  SlidersHorizontal, UserCog, Users, UsersRound, Wallet, X,
} from "lucide-react";
import { unpaidInvoices } from "@/lib/sila/finance";
import { FINANCE_UI } from "@/lib/sila/finance-ui";
import { canManageFinances, canSeeBalance } from "@/lib/sila/policy";
import { chooseWorkspace, enterAs, logout, PERSONAS, useSession } from "@/lib/auth";
import { LIVE, SHOWING } from "@/lib/mode";
import { currentMe, subscribeMe } from "@/lib/live/session";
import { endPreview, usePreview } from "@/lib/live/preview";
import { fmtDate } from "@/lib/format";
import { type Bi, inLangOf, initialsOf } from "@/lib/i18n";
import { POSTS } from "@/lib/sila/catalog";
import { isHome } from "@/lib/sila/home";
import { customsQuestions, DAY, reviewStands } from "@/lib/sila/engine";
import { agenciesAct, agenciesOn, helpOn, inSandbox } from "@/lib/sila/env";
import { type Me } from "@/lib/sila/me";
import { partnersName, teamOf, titleOf } from "@/lib/sila/roles";
import { joined, markRead, noticesFor, unreadFor } from "@/lib/sila/store";
import type { Ws } from "@/lib/sila/types";
import { useT } from "./i18n-provider";
import { LangToggle } from "./lang-toggle";
import { Logo } from "./logo";
import { nowMinute } from "./sila/bits";
import { HelpButton } from "./sila/help";
import { Suggestions } from "./sila/suggestions";
import { isOpenForCustoms, ownPosts } from "./sila/customs";
import { agencyFiles, deskTab, takesMeasures } from "@/lib/sila/agency";
import type { Words } from "@/lib/sila/plan";
import { liveFiles, needsYou } from "./sila/overview";
import { requestsOf, shipmentsAskedOf, toAppointAlone } from "./sila/appoint";
import { FinishRegistering } from "./sila/finish-registering";
import { atCustoms, awaitsVerification, papersMissing, registersPapers, reviewQueue } from "@/lib/sila/policy";
import { seatWords } from "@/lib/sila/org-words";
import { cx, useFocusTrap } from "./ui";
import { PERIODS } from "@/lib/sila/periods";
import { papersTurnedWords } from "@/lib/sila/org-words";
import { SHELL_UI } from "@/lib/sila/shell-ui";
import { useSay } from "@/components/sila/bits";
import { SHELL_NAV_UI } from "@/lib/sila/shell-ui";
import { questionOpen } from "@/lib/sila/rows";

/** `also`: other paths this item stands for (a client's profile belongs to the desk) */
type Item = { href: string; label: Bi | ((me: Me) => Bi); icon: LucideIcon; count?: (me: Me, w: Words) => number; exact?: boolean; also?: string[]; show?: (me: Me) => boolean };
type Group = { title?: Bi; items: Item[] };

/** The home and desk badges count what the "Needs you" list shows, so the two always agree. */
const needs = (me: Me, w: Words) => needsYou(me, liveFiles(me), nowMinute(), w).length
  + (me.ws === "trade" ? me.st.papers.filter((p) => p.org === me.org.id && p.validUntil && new Date(p.validUntil).getTime() - nowMinute() < PERIODS.paperExpiryWarnDays * DAY).length + toAppointAlone(me).length : 0);
const importer = (me: Me) => me.org.profile === "importer";

const NAV: Record<Ws, Group[]> = {
  trade: [
    { items: [
      { href: "/trade", label: SHELL_NAV_UI.home, icon: House, exact: true, count: needs },
      { href: "/trade/shipments", label: SHELL_NAV_UI.shipments, icon: Package, show: (me) => me.org.kind !== "bank" },
      { href: "/trade/messages", label: SHELL_NAV_UI.messages, icon: MessagesSquare, count: (me) => unreadFor(me.st, me.org.id) },
      { href: "/trade/new", label: SHELL_NAV_UI.newShipment, icon: FilePlus2, show: importer },
    ] },
    { title: SHELL_NAV_UI.documents, items: [
      { href: "/trade/documents", label: SHELL_NAV_UI.sentAndReceived, icon: Files, show: (me) => me.org.kind !== "bank" },
      { href: "/trade/papers", label: SHELL_NAV_UI.companyPapers, icon: FolderOpen },
      // the library is for the importers who clear here, not their suppliers (the owner's decision, 29 October)
      { href: "/trade/library", label: SHELL_NAV_UI.library, icon: BookOpen, show: (me) => importer(me) && isHome(me.org.country) },
    ] },
    { title: SHELL_NAV_UI.organisation, items: [
      { href: "/trade/partners", label: (me) => partnersName(me.org), icon: Users, show: (me) => me.org.kind !== "bank" },
      // the importer's balance with Sila and its invoices, once the fee is on (decision В-41)
      { href: "/trade/balance", label: FINANCE_UI.balanceAndInvoices, icon: Wallet, show: (me) => canSeeBalance(me.st, me.actor) },
      { href: "/trade/settings", label: SHELL_NAV_UI.companyAndTeam, icon: Building2 },
    ] },
  ],
  broker: [
    { items: [
      { href: "/broker", label: SHELL_NAV_UI.desk, icon: LayoutDashboard, exact: true, also: ["/broker/clients"], count: needs },
      { href: "/broker/files", label: SHELL_NAV_UI.allFiles, icon: Files },
      { href: "/broker/requests", label: SHELL_NAV_UI.requests, icon: Inbox, count: (me) => requestsOf(me.st, me.org.id).length + shipmentsAskedOf(me.st, me.org.id).length },
      { href: "/broker/messages", label: SHELL_NAV_UI.messages, icon: MessagesSquare, count: (me) => unreadFor(me.st, me.org.id) },
      // (customs only in the MVP: no agency asks on Sila)
      { href: "/broker/questions", label: agenciesOn() ? SHELL_NAV_UI.governmentQuestions : SHELL_NAV_UI.customsQuestions, icon: MessageSquareText, count: (me) => me.st.shipments.filter((s) => s.broker === me.org.id).reduce((n, s) => n + customsQuestions(s).filter((q) => questionOpen(q)).length, 0) },
    ] },
    { title: SHELL_NAV_UI.office, items: [
      { href: "/broker/team", label: SHELL_NAV_UI.team, icon: UsersRound },
      { href: "/broker/papers", label: SHELL_NAV_UI.officePapers, icon: FolderOpen },
      { href: "/broker/library", label: SHELL_NAV_UI.library, icon: BookOpen },
    ] },
  ],
  customs: [
    { items: [
      // the files still to review before they arrive at the officer's own post (every post for the pre-arrival desk)
      { href: "/customs", label: SHELL_NAV_UI.preArrival, icon: LayoutDashboard, exact: true, also: ["/customs/arrivals", "/customs/pack"],
        count: (me) => me.st.shipments.filter((s) => atCustoms(s) && ownPosts(me).includes(s.post) && !reviewStands(s) && isOpenForCustoms(s)).length },
      { href: "/customs/lookup", label: SHELL_NAV_UI.lookUpAndVerify, icon: ScanSearch },
      { href: "/customs/questions", label: SHELL_NAV_UI.questions, icon: MessageSquareText },
      { href: "/customs/library", label: SHELL_NAV_UI.library, icon: BookOpen },
    ] },
    { title: SHELL_NAV_UI.post, items: [
      { href: "/customs/brief", label: SHELL_NAV_UI.integrityBrief, icon: BarChart3, show: (me) => me.admin },
      // (an officer invites colleagues from it: the heads see access, activity and the log too)
      { href: "/customs/officers", label: SHELL_NAV_UI.officersAndAccess, icon: UserCog },
      { href: "/customs/post", label: SHELL_NAV_UI.postSettings, icon: SlidersHorizontal, show: (me) => me.admin && !!me.person.post },
    ] },
  ],
  agency: [
    { items: [
      { href: "/agency", label: SHELL_NAV_UI.files, icon: LayoutDashboard, exact: true, also: ["/agency/file"], count: (me) => agencyFiles(me.st, me.org).filter((s) => deskTab(s, me.org) === "todo").length },
      { href: "/agency/lookup", label: SHELL_NAV_UI.lookUpAndVerify, icon: ScanSearch },
      // (any body's circulars may carry measures: shown once one is recorded, or for a body whose rules provide them)
      { href: "/agency/measures", label: SHELL_NAV_UI.measures, icon: ShieldBan, show: (me) => takesMeasures(me.org) || (me.st.measures ?? []).some((m) => m.org === me.org.id), count: (me) => (me.st.measures ?? []).filter((m) => m.org === me.org.id && !m.lifted).length },
      { href: "/agency/questions", label: SHELL_NAV_UI.questions, icon: MessageSquareText, show: () => agenciesAct() },
    ] },
    { title: SHELL_NAV_UI.desk, items: [
      { href: "/agency/settings", label: SHELL_NAV_UI.deskSettings, icon: SlidersHorizontal, show: (me) => me.admin && agenciesAct() },
    ] },
  ],
  admin: [
    { items: [{ href: "/admin", label: SHELL_NAV_UI.overview, icon: LayoutDashboard, exact: true }] },
    { title: SHELL_NAV_UI.trust, items: [
      { href: "/admin/verifications", label: SHELL_NAV_UI.companyVerification, icon: ShieldCheck, count: (me) => reviewQueue(me.st).length },
      { href: "/admin/monitoring", label: SHELL_NAV_UI.screening, icon: Radar, count: (me) => Object.values(me.st.orgs).filter((o) => !o.removed).reduce((n, o) => n + alertsOf(o).filter((a) => a.state === "open").length + openFindings(o).length, 0) },
      { href: "/admin/organisations", label: SHELL_NAV_UI.organisations, icon: Building2 },
      // what companies ask Sila's team from the header's Help (help.tsx)
      { href: "/admin/help", label: SHELL_NAV_UI.help, icon: LifeBuoy, show: () => helpOn(), count: (me) => unreadFor(me.st, me.org.id) },
      // what people send from the corner of their screens (sila/suggestions.tsx)
      ...(LIVE ? [{ href: "/admin/suggestions", label: SHELL_NAV_UI.suggestions, icon: Lightbulb }] : []),
    ] },
    { title: SHELL_NAV_UI.platform, items: [
      ...(LIVE ? [{ href: "/admin/health", label: SHELL_NAV_UI.platformHealth, icon: Activity }] : []),
      { href: "/admin/rules", label: SHELL_NAV_UI.documentRules, icon: Files, count: (me) => (me.st.regChanges ?? []).filter((c) => c.state === "open").length },
      // how well Sila reads each type of document onto senders' forms
      { href: "/admin/reviews", label: SHELL_NAV_UI.autofill, icon: ListChecks },
      // customs and the agencies as their officers see Sila, read-only (live/preview.ts)
      ...(LIVE ? [{ href: "/admin/desks", label: agenciesOn() ? SHELL_NAV_UI.customsAndAgencies : SHELL_NAV_UI.customsDesks, icon: Landmark }] : []),
      // Sila's fee: switching it on, its details for invoices, payments to record (decision В-41)
      { href: "/admin/finances", label: FINANCE_UI.finances, icon: Wallet, show: (me) => canManageFinances(me.st, me.actor), count: (me) => unpaidInvoices(me.st).length },
      { href: "/admin/audit", label: SHELL_NAV_UI.auditLog, icon: Archive },
      // live, only a sandbox starts over (by clearing its files)
      { href: "/admin/reset", label: SHELL_NAV_UI.startOver, icon: RotateCcw, show: () => !LIVE || inSandbox() },
    ] },
  ],
};

function Notifications({ me }: { me: Me }) {
  const { L, lang } = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const list = noticesFor(me.st, me.ws, me.org.id, me.person);
  const unread = list.filter((n) => !n.read).length;
  // a notice that comes in while Sila is open shows on the screen for a moment, not only in the bell's count (the owner,
  // 1 November: a document he asked for came in and nothing on the screen said so). Those already there when the page
  // opened are the bell's alone.
  const known = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<(typeof list)[number] | null>(null);
  const ids = list.slice(0, 30).map((n) => n.id).join(",");
  useEffect(() => {
    const now = list.slice(0, 30);
    if (!known.current) { known.current = new Set(now.map((n) => n.id)); return; }
    const added = now.find((n) => !n.read && !known.current!.has(n.id));
    for (const n of now) known.current.add(n.id);
    if (added) setFresh(added);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);
  useEffect(() => { if (!fresh) return; const t = setTimeout(() => setFresh(null), 9000); return () => clearTimeout(t); }, [fresh]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);
  return (
    <div className="relative" ref={ref}>
      {/* (on the page itself, not inside the header: a header with a frosted backdrop places what is fixed inside it,
          so beside a side bar the notice would sit in the header's box, not on the screen) */}
      {fresh && typeof document !== "undefined" && createPortal(
        <div role="status" className="rise fixed inset-x-4 top-16 z-50 flex items-start gap-3 rounded-xl border border-sea-300 bg-surface-solid px-4 py-3 shadow-2xl sm:start-auto sm:end-6 sm:w-[380px]">
          <Bell className="mt-0.5 size-4 shrink-0 text-sea-600" />
          <Link href={fresh.href} onClick={() => setFresh(null)} className="min-w-0 flex-1">
            <span className="block text-[13px] font-medium text-fg">{L(fresh.title)}</span>
            <span className="block truncate text-xs text-muted">{L(fresh.body)}</span>
          </Link>
          <button onClick={() => setFresh(null)} className="shrink-0 rounded p-0.5 text-faint hover:text-fg" aria-label={said(lang, "shell.close")}><X className="size-4" /></button>
        </div>, document.body,
      )}
      <button onClick={() => { setOpen(!open); if (!open && unread) setTimeout(() => markRead(me.ws, me.org.id, me.person.id), 1500); }} className="relative rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-fg" aria-label={said(lang, "shell.notifications")}>
        <Bell className="size-[18px]" />
        {unread > 0 && <span className="absolute end-1 top-1 grid min-w-4 place-items-center rounded-full bg-sea-500 px-1 text-[10px] font-semibold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="rise absolute end-0 top-12 z-40 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-surface-solid shadow-2xl max-sm:fixed max-sm:inset-x-4 max-sm:top-16 max-sm:w-auto">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="text-[13px] font-semibold">{said(lang, "shell.notifications")}</span>
            <span className="text-[12.5px] text-muted">{said(lang, "shell.newCount", { n: { code: String(unread) } })}</span>
          </div>
          <ul className="max-h-[380px] divide-y divide-line overflow-y-auto">
            {list.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted">{said(lang, "shell.nothingNew")}</li>}
            {list.slice(0, 30).map((n) => (
              <li key={n.id}>
                <Link href={n.href} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 hover:bg-surface-2">
                  <span className={cx("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-sea-400")} />
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium">{L(n.title)}</span>
                    <span className="block text-xs text-muted">{L(n.body)}</span>
                    <span className="mt-1 block text-[12px] text-faint">{fmtDate(n.at, lang, true)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={`/${me.ws}/notices/`} onClick={() => setOpen(false)} className="block border-t border-line px-4 py-2.5 text-center text-[13px] font-medium text-accent-text hover:bg-surface-2">{said(lang, "shell.allNotifications")}</Link>
        </div>
      )}
    </div>
  );
}

/**
 * What a page says about the way back: it shows its own at the top (a file's "← Pre-arrival"), so the bar shows none.
 */
type BackSay = { own: true } | null;
const OwnBack = createContext<((b: BackSay) => void) | null>(null);
/** Rendered by a page with its own back link at the top, so there is one way back on the screen. */
export function HasOwnBack() {
  const set = useContext(OwnBack);
  useEffect(() => { set?.({ own: true }); return () => set?.(null); }, [set]);
  return null;
}


/**
 * The way back, on every screen: from a page inside a workspace to its home, and from the home to the choice of
 * company when the account has more than one. A page that names its own way back (a file's) keeps that one.
 */
function Back({ me, path }: { me: Me; path: string }) {
  const { lang } = useT();
  const session = useSession();
  const seats = useSyncExternalStore(subscribeMe, () => (currentMe()?.seats.length ?? 0) + (currentMe()?.invitations?.length ?? 0), () => 0);
  const home = `/${me.ws}`;
  const atHome = path === home;
  const to = !atHome ? `${home}/` : !session?.scope && (!LIVE || seats > 1) ? "/workspaces/" : null;
  if (!to) return null;
  const label = to === "/workspaces/" ? (said(lang, "shell.chooseCompany")) : said(lang, "shell.back");
  return (
    <Link href={to} aria-label={label} title={label} className="-ms-1 flex shrink-0 items-center gap-1.5 rounded-lg p-2 text-[13px] font-medium text-muted hover:bg-surface-2 hover:text-fg">
      <ArrowLeft className="size-5" /><span className="hidden sm:inline">{label}</span>
    </Link>
  );
}

/** The account menu: who you are, your team (or the post's officers, and the other posts), other workspaces, start over, sign out. */
function Account({ me }: { me: Me }) {
  const say = useSay();
  const { L } = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const session = useSession();
  // the seats this account has, and those waiting for it: more than one, and the chooser is a step away
  const seats = useSyncExternalStore(subscribeMe, () => (currentMe()?.seats.length ?? 0) + (currentMe()?.invitations?.length ?? 0), () => 0);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);
  const team = teamOf(me.st, me.person);
  const initials = initialsOf(L(me.person.name));
  const row = "flex w-full items-center gap-2.5 px-4 py-2.5 text-start text-[13px] hover:bg-surface-2";
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2.5 rounded-lg py-1 pe-2 ps-1 hover:bg-surface-2" aria-label={say(SHELL_UI.account)} aria-expanded={open}>
        <span className="grid size-8 place-items-center rounded-full bg-navy-700 text-[12px] font-semibold text-white">{initials}</span>
        <span className="hidden min-w-0 text-start md:block">
          <span className="block max-w-[180px] truncate text-[12.5px] font-semibold leading-tight">{L(me.person.name)}</span>
          <span className="block max-w-[180px] truncate text-[12px] leading-tight text-muted">{L(titleOf(me.ws, me.person))}</span>
        </span>
        <ChevronDown className="size-3.5 text-faint" />
      </button>
      {open && (
        <div className="rise absolute end-0 top-12 z-40 w-[280px] overflow-hidden rounded-xl border border-line bg-surface-solid shadow-2xl">
          <div className="border-b border-line px-4 py-3">
            <div className="truncate text-[13.5px] font-semibold">{L(me.person.name)}</div>
            <div className="truncate text-[12px] text-muted">{L(titleOf(me.ws, me.person))} · {L(me.org.short)}</div>
          </div>
          {!LIVE && team.length > 1 && (
            <div className="border-b border-line py-1">
              <div className="px-4 pb-1 pt-2 text-[12px] font-medium text-faint">{me.ws === "customs" ? say(SHELL_UI.switchToAnOfficer) : say(SHELL_UI.switchToATeamMember)}</div>
              {team.map((p) => (
                <button key={p.id} onClick={() => { enterAs(me.ws, p.org, p.id); if (p.invited) joined(p.id); setOpen(false); router.push(`/${me.ws}/`); }} className={row}>
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{L(p.name)}</span><span className="block truncate text-[12px] text-muted">{L(titleOf(me.ws, p))}</span></span>
                  {p.id === me.person.id && <Check className="size-4 text-sea-500" />}
                </button>
              ))}
            </div>
          )}
          {!LIVE && me.ws === "customs" && (
            <div className="border-b border-line py-1">
              <div className="px-4 pb-1 pt-2 text-[12px] font-medium text-faint">{say(SHELL_UI.switchPost)}</div>
              {PERSONAS.customs.map((x) => {
                const p = me.st.people[x.person];
                return (
                  <button key={x.person} onClick={() => { chooseWorkspace("customs", x.org, x.person); setOpen(false); router.push("/customs/"); }} className={row}>
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.post ? L(POSTS[p.post].customs) : say(SHELL_UI.everyPostPreArrivalDesk)}</span><span className="block truncate text-[12px] text-muted">{L(p.name)}</span></span>
                    {p.post === me.person.post && <Check className="size-4 text-sea-500" />}
                  </button>
                );
              })}
            </div>
          )}
          <div className="py-1">
            {LIVE && <Link href="/account/" className={row}><UserCog className="size-4 text-faint" />{say(SHELL_UI.accountAndSecurity)}</Link>}
            {/* the company's own papers and details, from the account menu as from the side menu */}
            {(me.ws === "trade" || me.ws === "broker") && <Link href={`/${me.ws}/papers/`} onClick={() => setOpen(false)} className={row}><FolderOpen className="size-4 text-faint" />{me.ws === "broker" ? say(SHELL_UI.officePapers) : say(SHELL_UI.companyPapers)}</Link>}
            {(me.ws === "trade" || me.ws === "broker") && <Link href={me.ws === "broker" ? "/broker/team/" : "/trade/settings/"} onClick={() => setOpen(false)} className={row}><Building2 className="size-4 text-faint" />{me.ws === "broker" ? say(SHELL_UI.team) : say(SHELL_UI.companyAndTeam)}</Link>}
            {!session?.scope && (!LIVE || seats > 1) && <Link href="/workspaces/" className={row}><ArrowLeftRight className="size-4 text-faint" />{LIVE ? say(SHELL_UI.switchCompany) : say(SHELL_UI.switchWorkspace)}</Link>}
            <button onClick={() => void logout().then(() => router.replace("/login/"))} className={row}><LogOut className="size-4 text-faint" />{say(SHELL_UI.signOut)}</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Shell({ me, children }: { me: Me; children: React.ReactNode }) {
  const { L, lang } = useT();
  const path = usePathname().replace(/\/$/, "") || "/";
  const [open, setOpen] = useState(false);
  const [backSay, setBackSay] = useState<BackSay>(null);
  // below lg the menu is a drawer: out of reach while closed, holding focus while open, Escape closes it
  const [wide, setWide] = useState(true);
  const drawer = useRef<HTMLElement>(null);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 1024px)");
    const f = () => setWide(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  useFocusTrap(drawer, open && !wide);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);
  const isActive = (it: Item) => (it.also ?? []).some((p) => path === p || path.startsWith(p + "/"))
    || (it.exact ? path === it.href : path === it.href || path.startsWith(it.href + "/") || (it.href !== `/${me.ws}` && path.startsWith(it.href)));
  const sub = seatWords(me);

  // an importer or a brokerage finishes registering with its papers before anything else (policy: papersMissing)
  const registering = (me.ws === "trade" || me.ws === "broker") && registersPapers(me.org) && papersMissing(me.st, me.org.id).length > 0;
  // then Sila verifies it: until it has, the company keeps to its papers, its team and its settings
  const viewing = usePreview();
  const verifying = !registering && (me.ws === "trade" || me.ws === "broker") && awaitsVerification(me.st, me.org.id);
  const OWN = ["/trade/settings", "/trade/papers", "/broker/team", "/broker/papers"];
  const ownPages = OWN.some((p) => path === p || path.startsWith(p + "/"));
  // a product view on the public site: the page itself, without the menus around it (app/show)
  if (SHOWING) return <div className="min-h-screen bg-ice"><main className="mx-auto max-w-[1320px] px-4 pb-10 pt-5 sm:px-6">{children}</main></div>;

  return (
    <div className="min-h-screen bg-ice print:bg-white">
      <aside ref={drawer} tabIndex={-1} inert={!wide && !open} aria-label={said(lang, "shell.menu")} className={cx(
        "fixed inset-y-0 start-0 z-40 flex w-[248px] print:hidden flex-col border-e border-line bg-white/85 text-fg outline-none backdrop-blur-xl transition-transform",
        !open && "max-lg:-translate-x-full",
      )}>
        <div className="flex h-[60px] items-center gap-3 px-5">
          <Logo lang={lang} size="sm" />
          <button className="-me-2 ms-auto rounded-lg p-2.5 text-muted hover:bg-surface-2 lg:hidden" onClick={() => setOpen(false)} aria-label={said(lang, "shell.closeMenu")}><X className="size-5" /></button>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
          {NAV[me.ws].map((g, i) => {
            // a company being verified sees only what it can use meanwhile: its home, its papers, its team
            const items = g.items.filter((it) => (!it.show || it.show(me)) && (!verifying || it.href === `/${me.ws}` || OWN.includes(it.href)));
            if (!items.length) return null;
            return (
              <div key={i}>
                {g.title && <div className="mb-1 px-3 text-[12px] font-medium text-faint">{L(g.title)}</div>}
                <ul className="space-y-0.5">
                  {items.map((it) => {
                    const active = isActive(it);
                    const n = it.count?.(me, { L, lang, tx: (en, ru) => (lang === "ru" ? ru ?? en : en) }) ?? 0;
                    return (
                      <li key={it.href}>
                        <Link href={it.href + "/"} onClick={() => setOpen(false)}
                          className={cx("flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] transition",
                            active ? "bg-accent-soft font-semibold text-navy-800" : "font-medium text-muted hover:bg-surface-2 hover:text-fg")}>
                          <it.icon className={cx("size-[18px] shrink-0", active ? "text-sea-600" : "text-faint")} strokeWidth={1.75} />
                          {/* (a label wraps to a second line, never cut: Russian labels run longer, «Направленные и полученные») */}
                          <span className="min-w-0 flex-1 leading-snug">{L(typeof it.label === "function" ? it.label(me) : it.label)}</span>
                          {n > 0 && <span className="min-w-5 rounded-full bg-sea-500/15 px-1.5 text-center text-[12px] font-semibold tabular-nums text-sea-600">{n}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>
        <div className="border-t border-line px-5 py-3.5">
          <div className="truncate text-[13px] font-semibold text-fg">{L(me.org.short)}</div>
          <div className="text-[12px] leading-snug text-muted [overflow-wrap:anywhere]">{L(sub)}</div>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-navy-950/40 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="lg:ps-[248px] print:ps-0">
        <header className="sticky top-0 z-20 print:hidden border-b border-line bg-white/70 backdrop-blur-xl">
          <div className="mx-auto flex h-[60px] max-w-[1320px] items-center gap-2 px-4 sm:px-8">
            <button className="-ms-2.5 rounded-lg p-2.5 text-muted hover:bg-surface-2 lg:hidden" onClick={() => setOpen(true)} aria-label={said(lang, "shell.openMenu")} aria-expanded={open}><Menu className="size-5" /></button>
            {!backSay && !viewing && <Back me={me} path={path} />}
            <span className="hidden truncate text-[13.5px] font-medium text-muted sm:block">{L(me.org.name)}</span>
            <div className="ms-auto flex items-center gap-1">
              <HelpButton me={me} />
              <Notifications me={me} />
              <LangToggle className="text-muted" />
              <span className="mx-1 hidden h-6 w-px bg-line sm:block" />
              <Account me={me} />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1320px] px-4 pb-28 pt-7 sm:px-8 print:max-w-none print:p-0">
          {viewing && (
            <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-sea-300/60 bg-sea-300/10 px-4 py-3 text-[13px]">
              <Eye className="size-4 shrink-0 text-sea-600" />
              <span className="min-w-0 flex-1">{said(lang, "shell.viewingAs", { name: { text: viewing.name }, org: { text: viewing.orgName } })}</span>
              <button onClick={endPreview} className="font-medium text-accent-text">{said(lang, "shell.backToAdmin")}</button>
            </div>
          )}
          {verifying && ownPages && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-line bg-surface-solid/80 px-4 py-3 text-[13px] text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-sea-600" />
              <span>{inLangOf(verifyingWords(me.st, me.org).banner, lang)}</span>
            </div>
          )}
          {me.org.suspended ? (
            <div className="rounded-xl border border-bad/30 bg-bad-soft px-5 py-4 text-[13.5px] text-bad">
              <div className="font-semibold">{said(lang, "shell.suspended.title")}</div>
              <p className="mt-1 text-fg">{me.org.suspended.reason}</p>
              <p className="mt-1 text-muted">{said(lang, "shell.suspended.body")}</p>
            </div>
          ) : registering ? <FinishRegistering me={me} /> : verifying && !ownPages ? <BeingVerified me={me} /> : <OwnBack.Provider value={setBackSay}>{children}</OwnBack.Provider>}
        </main>
      </div>
      {/* what is wrong or missing, sent to Sila's team from the corner of the screen (Sila's admin reads them, and a
          preview of a desk is read-only) */}
      {me.ws !== "admin" && !viewing && <Suggestions />}
    </div>
  );
}

/**
 * A Russian importer or a brokerage Sila hasn't verified yet: what happens, and what it can do meanwhile (its papers,
 * its team). Turned down: the reviewer's note, and how to reach Sila.
 */
function BeingVerified({ me }: { me: Me }) {
  const say = useSay();
  const turned = turnedDown(me.st, me.org);
  const team = me.ws === "broker" ? "/broker/team/" : "/trade/settings/";
  const papers = me.ws === "broker" ? "/broker/papers/" : "/trade/papers/";
  return (
    <div className="mx-auto max-w-[640px] pt-6">
      <div className="rounded-2xl border border-line bg-white px-6 py-6">
        <ShieldCheck className="size-6 text-sea-600" />
        <h1 className="mt-3 text-[20px] font-semibold text-fg">{turned ? say(SHELL_UI.silaCouldnTVerifyYour) : say(SHELL_UI.silaIsVerifyingYourCompany)}</h1>
        {turned?.reasons?.length ? <ul className="mt-3 list-disc space-y-1 ps-5 text-[14px] text-bad">{turned.reasons.map((r, i) => <li key={i}>{say(r)}</li>)}</ul> : null}
        <p className="mt-2 text-[14px] text-muted">{turned
          ? turned.reasons?.length ? say(SHELL_UI.correctThisAndGiveYour)
            : say(papersTurnedWords(turned.note))
          : me.ws === "broker"
            ? say(SHELL_UI.silaSReviewerChecksYour)
            : say(SHELL_UI.silaSReviewerChecksYour2)}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={papers} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-[13.5px] font-medium text-fg hover:bg-surface-2">{say(SHELL_UI.yourPapers)}</Link>
          <Link href={team} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-[13.5px] font-medium text-fg hover:bg-surface-2">{say(SHELL_UI.yourTeam)}</Link>
        </div>
      </div>
    </div>
  );
}
