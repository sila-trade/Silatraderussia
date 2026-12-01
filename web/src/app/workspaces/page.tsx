"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, Banknote, BriefcaseBusiness, Building2, ChevronDown, ClipboardCheck, Folder, Landmark, LogOut, type LucideIcon, Package, ShieldCheck, Ship, Truck } from "lucide-react";
import { chooseWorkspace, enterAs, HOME, logout, ONE_SEAT, useSession } from "@/lib/auth";
import type { Bi } from "@/lib/i18n";
import type { Ws } from "@/lib/sila/types";
import { useT } from "@/components/i18n-provider";
import { Logo } from "@/components/logo";
import { LangToggle } from "@/components/lang-toggle";
import { btn, cx, field, label, Select } from "@/components/ui";
import { POSTS } from "@/lib/sila/catalog";
import { PARTY } from "@/lib/sila/parties";
import { LIVE } from "@/lib/mode";
import { agenciesOn } from "@/lib/sila/env";
import { acceptInvitation, chooseSeat, currentMe, ensureMe, subscribeMe } from "@/lib/live/session";
import { type SeatCard, seatsPage } from "@/lib/sila/seats-page";
import { resetLiveState } from "@/lib/live/state";
import { useSyncExternalStore } from "react";
import { A_WORKSPACES_UI } from "@/lib/sila/account-ui";
import { demoSeats, type LinkSeat, linkSeats } from "@/lib/sila/demo-seats";
import { useSila } from "@/lib/sila/store";


type Option = { ws: Ws; title: Bi; desc: Bi; icon: LucideIcon };

const OPTIONS: Option[] = [
  { ws: "trade", icon: Building2, title: A_WORKSPACES_UI.tradingCompany,
    desc: A_WORKSPACES_UI.theImportingCompanyOpenA },
  { ws: "broker", icon: BriefcaseBusiness, title: PARTY.broker.name,
    desc: A_WORKSPACES_UI.licensedBrokeragesClientFilesThat },
  { ws: "customs", icon: Landmark, title: A_WORKSPACES_UI.customs,
    desc: A_WORKSPACES_UI.filesSentBeforeArrivalQuestions },
  { ws: "agency", icon: ClipboardCheck, title: A_WORKSPACES_UI.governmentAgencies,
    desc: A_WORKSPACES_UI.eachAgencyThatApprovesGoods },
  { ws: "admin", icon: ShieldCheck, title: A_WORKSPACES_UI.silaAdmin,
    desc: A_WORKSPACES_UI.ourOperationsTeamCompanyVerification },
];

/** Customs posts, each opened as its head, and the pre-arrival desk that covers every post. */
const POST_HEADS: { person: string; post?: string }[] = [
  { person: "p-petrov", post: "spb" }, { person: "p-novorossiysk", post: "novorossiysk" }, { person: "p-airport", post: "airport" }, { person: "p-pogranichny", post: "pogranichny" }, { person: "p-ivanova" },
];

/** The agencies, each opened as its head. */
const AGENCY_HEADS: { person: string; name: Bi }[] = [
  { person: "p-belova", name: A_WORKSPACES_UI.vetPlantControl }, { person: "p-smirnova", name: A_WORKSPACES_UI.sanitaryControl },
];

function Workspaces() {
  const s = useSession();
  const [post, setPost] = useState<string>("");
  const [agency, setAgency] = useState(AGENCY_HEADS[0].person);
  // the company a trading or a brokerage workspace opens as (demo-seats.ts)
  const st = useSila();
  // (an account of one seat per workspace sees that seat alone: ONE_SEAT)
  const only = s ? ONE_SEAT[s.user] : undefined;
  const mine = (ws: "trade" | "broker") => demoSeats(st, ws).filter((x) => !only?.[ws] || x.person === only[ws]);
  const seats = { trade: mine("trade"), broker: mine("broker") };
  const posts = POST_HEADS.filter((h) => !only?.customs || h.person === only.customs);
  const [seat, setSeat] = useState<Record<"trade" | "broker", string>>({ trade: "", broker: "" });
  const { L, lang } = useT();
  const router = useRouter();
  useEffect(() => {
    if (s === null) router.replace("/login/");
  }, [s, router]);

  if (!s) return <main className="min-h-screen bg-ice" />;

  // an account for one workspace sees only that one (the customs demo: its posts)
  // (agencies are set aside in the MVP: docs/build/MVP-PLAN.md §1)
  const options = (s.scope ? OPTIONS.filter((o) => o.ws === s.scope) : OPTIONS).filter((o) => o.ws !== "agency" || agenciesOn()).filter((o) => !only || !!only[o.ws]);
  const customsOnly = s.scope === "customs";
  const open = (ws: Ws) => {
    const picked = ws === "trade" || ws === "broker" ? seats[ws].find((x) => x.person === (seat[ws] || seats[ws][0]?.person)) : undefined;
    if (picked) enterAs(ws, picked.org, picked.person);
    else chooseWorkspace(ws, undefined, ws === "customs" ? post || posts[0]?.person : ws === "agency" ? agency : ws === "admin" ? only?.admin : undefined);
    router.push(HOME[ws]);
  };

  return (
    <main className="min-h-screen bg-ice text-fg">
      <header className="relative z-30 border-b border-line bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-[60px] max-w-[1200px] items-center gap-3 px-4 sm:px-8">
          <Logo lang={lang} size="sm" />
          <div className="ms-auto flex items-center gap-1">
            <span className="hidden text-[13px] text-muted sm:inline">{lang === "ru" ? "Вы вошли как" : "Signed in as"} <span className="ltr font-mono text-fg">{s.user}</span></span>
            <LangToggle className="rounded-lg text-muted hover:bg-surface-2" />
            <button onClick={() => void logout().then(() => router.replace("/login/"))}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-muted hover:bg-surface-2 hover:text-fg">
              <LogOut className="size-4" /><span className="hidden sm:inline">{lang === "ru" ? "Выйти" : "Sign out"}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-10 sm:px-8">
        <div className="rise max-w-2xl">
          <h1 className="title text-[24px] text-fg sm:text-[28px]">{customsOnly ? (lang === "ru" ? "Выберите таможенный пост" : "Choose a customs post") : lang === "ru" ? "Выберите рабочее пространство" : "Choose a workspace"}</h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            {customsOnly
              ? (lang === "ru" ? "Таможня работает по постам: досье, которые участники ВЭД направляют до прибытия, вопросы стороне импортера и показатели поста. Рабочее место проверки до прибытия охватывает все посты." : "Customs works post by post: the files traders send before arrival, questions to the importer's side, and the post's numbers. The pre-arrival desk covers every post.")
              : lang === "ru" ? "Каждое рабочее пространство принадлежит компании, которая входит в систему. Поставщикам, экспедиторам и морским агентам оно не нужно: они отвечают на запросы по защищенной ссылке." : "Each workspace belongs to the company that signs in. Suppliers, forwarders and shipping agents don't need one: they answer requests by secure link."}
          </p>
        </div>

        <div className={cx("mt-8 grid gap-4", customsOnly ? "max-w-md" : "md:grid-cols-2 xl:grid-cols-3")}>
          {options.map((o) => (
            <section key={o.ws} className={cx("glass flex min-w-0 flex-col rounded-xl p-5 shadow-[0_1px_2px_rgb(6_18_42/0.05)]", s.ws === o.ws && "border-sea-300")}>
              <span className="grid size-10 place-items-center rounded-lg bg-accent-soft text-sea-600"><o.icon className="size-5" strokeWidth={1.75} /></span>
              <h2 className="mt-4 text-[16px] font-semibold">{L(o.title)}</h2>
              <p className="mb-5 mt-1 text-[13px] leading-relaxed text-muted">{L(o.desc)}</p>
              {o.ws === "customs" && posts.length > 1 && (
                <div className="-mt-2 mb-3">
                  <label htmlFor="ws-post" className={label}>{lang === "ru" ? "Пост" : "Post"}</label>
                  <Select id="ws-post" value={post || posts[0]?.person} onChange={(e) => setPost(e.target.value)} className={field}>
                    {posts.map((h) => <option key={h.person} value={h.person}>{h.post ? L(POSTS[h.post].customs) : lang === "ru" ? "Все посты (проверка до прибытия)" : "Every post (pre-arrival desk)"}</option>)}
                  </Select>
                </div>
              )}
              {(o.ws === "trade" || o.ws === "broker") && seats[o.ws].length > 1 && (
                <div className="-mt-2 mb-3">
                  <label htmlFor={`ws-seat-${o.ws}`} className={label}>{L(A_WORKSPACES_UI.company)}</label>
                  <Select id={`ws-seat-${o.ws}`} value={seat[o.ws] || seats[o.ws][0].person} onChange={(e) => setSeat({ ...seat, [o.ws]: e.target.value })} className={field}>
                    {seats[o.ws].map((x) => <option key={x.person} value={x.person}>{L(x.label)}</option>)}
                  </Select>
                </div>
              )}
              {o.ws === "agency" && (
                <div className="-mt-2 mb-3">
                  <label htmlFor="ws-agency" className={label}>{lang === "ru" ? "Контролирующий орган" : "Agency"}</label>
                  <Select id="ws-agency" value={agency} onChange={(e) => setAgency(e.target.value)} className={field}>
                    {AGENCY_HEADS.map((h) => <option key={h.person} value={h.person}>{L(h.name)}</option>)}
                  </Select>
                </div>
              )}
              <button onClick={() => open(o.ws)} className={cx(btn.secondary, "mt-auto w-full justify-between")}>
                {lang === "ru" ? "Открыть" : "Open"}<ArrowRight className="size-4 text-faint" />
              </button>
            </section>
          ))}
        </div>
        {!customsOnly && <ByLink seats={linkSeats(st)} />}
        {!customsOnly && <p className="mt-6 text-[13.5px] text-muted">
          {lang === "ru" ? "Новая торговая компания или таможенный представитель? " : "A new trading company or brokerage? "}
          <Link href="/register/" className="font-medium text-accent-text">{lang === "ru" ? "Зарегистрируйте компанию" : "Register your company"}</Link>
        </p>}
      </div>
    </main>
  );
}

export default function Page() {
  return LIVE ? <Seats /> : <Workspaces />;
}

const LINK_ICON: Record<LinkSeat["kind"], LucideIcon> = { supplier: Package, carrier: Ship, forwarder: Truck, bank: Banknote };

/** The parties that answer by secure link, each with its open requests: its page opens as its e-mail's link would. */
function ByLink({ seats }: { seats: LinkSeat[] }) {
  const { L } = useT();
  return (
    <section className="mt-10">
      <h2 className="text-[16px] font-semibold">{L(A_WORKSPACES_UI.byLink)}</h2>
      <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">{L(A_WORKSPACES_UI.byLinkSub)}</p>
      {!seats.length ? <p className="mt-4 text-[13px] text-muted">{L(A_WORKSPACES_UI.noOpenRequests)}</p> : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {seats.map((x) => {
            const Icon = LINK_ICON[x.kind];
            return (
              <section key={x.org} className="glass flex min-w-0 flex-col rounded-xl p-5 shadow-[0_1px_2px_rgb(6_18_42/0.05)]">
                <span className="grid size-10 place-items-center rounded-lg bg-accent-soft text-sea-600"><Icon className="size-5" strokeWidth={1.75} /></span>
                <h3 className="mt-4 text-[15px] font-semibold">{L(x.name)}</h3>
                <p className="mb-3 mt-0.5 text-[13px] text-muted">{L(x.role)}</p>
                <ul className="mt-auto space-y-1.5">
                  {x.links.map((l) => (
                    <li key={l.token}>
                      <Link href={`/request/?t=${encodeURIComponent(l.token)}`} className={cx(btn.secondary, "w-full justify-between gap-2 text-start")}>
                        <span className="min-w-0 truncate"><span className="ltr font-mono">{l.shipment}</span> · {L(l.goods)}</span>
                        <ArrowUpRight className="size-4 shrink-0 text-faint" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}

const ICON: Record<Ws, LucideIcon> = { trade: Building2, broker: BriefcaseBusiness, customs: Landmark, agency: ClipboardCheck, admin: ShieldCheck };

/** Live mode: the companies this account works for, each a seat; pick one. */
function Seats() {
  const me = useSyncExternalStore(subscribeMe, currentMe, () => undefined);
  const { L, lang } = useT();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [folder, setFolder] = useState(false);
  useEffect(() => { ensureMe(); }, []);
  useEffect(() => { if (me === null || (me && !me.mfa.done)) router.replace("/login/"); }, [me, router]);
  if (!me) return <main className="min-h-screen bg-ice" />;
  const invitations = me.invitations ?? [];
  const open = async (person: string, ws: Ws, invited = false) => {
    setBusy(person);
    setFailed(null);
    try {
      await (invited ? acceptInvitation(person) : chooseSeat(person));
    } catch {
      setBusy(null);
      setFailed(person);
      return;
    }
    resetLiveState();
    router.push(HOME[ws]);
  };
  // the page as data (seats-page.ts): each company a card, the regulators folded beside them, the invitations waiting
  const page = seatsPage(me.seats, me.seat, invitations);
  const card = (x: SeatCard) => {
    const Icon = ICON[x.data.ws], invited = x.data.invited;
    return (
      <section key={x.data.person} className={cx("glass flex min-w-0 flex-col rounded-xl p-5 shadow-[0_1px_2px_rgb(6_18_42/0.05)]", x.data.here && "border-sea-300")}>
        <span className="grid size-10 place-items-center rounded-lg bg-accent-soft text-sea-600"><Icon className="size-5" strokeWidth={1.75} /></span>
        <h2 className="mt-4 text-[16px] font-semibold">{L(x.title)}</h2>
        <p className="mb-5 mt-1 text-[13px] text-muted">{L(x.line)}</p>
        {failed === x.data.person && <p role="alert" className="-mt-3 mb-3 text-[12.5px] text-bad">{L(x.failed)}</p>}
        <button disabled={!!busy} onClick={() => void open(x.data.person, x.data.ws, invited)} className={cx(invited ? btn.primary : btn.secondary, "mt-auto w-full justify-between")}>
          {L(x.act)}<ArrowRight className={cx("size-4", !invited && "text-faint")} />
        </button>
      </section>
    );
  };
  return (
    <main className="min-h-screen bg-ice text-fg">
      <header className="relative z-30 border-b border-line bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-[60px] max-w-[1200px] items-center gap-3 px-4 sm:px-8">
          <Logo lang={lang} size="sm" />
          <div className="ms-auto flex items-center gap-1">
            <span className="hidden text-[13px] text-muted sm:inline">{lang === "ru" ? "Вы вошли как" : "Signed in as"} <span className="ltr text-fg">{me.user.email}</span></span>
            <LangToggle className="rounded-lg text-muted hover:bg-surface-2" />
            <button onClick={() => void logout().then(() => router.replace("/login/"))} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-muted hover:bg-surface-2 hover:text-fg">
              <LogOut className="size-4" /><span className="hidden sm:inline">{lang === "ru" ? "Выйти" : "Sign out"}</span>
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-10 sm:px-8">
        <h1 className="title text-[24px] text-fg sm:text-[28px]">{L(page.title)}</h1>
        {me.seats.length > 0 ? (
          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {page.companies.map(card)}
            {page.regulators && (
              <section className={cx("glass flex min-w-0 flex-col rounded-xl p-5 shadow-[0_1px_2px_rgb(6_18_42/0.05)]", page.regulators.data.here && "border-sea-300", folder && "md:col-span-2 xl:col-span-3")}>
                <span className="grid size-10 place-items-center rounded-lg bg-accent-soft text-sea-600"><Folder className="size-5" strokeWidth={1.75} /></span>
                <h2 className="mt-4 text-[16px] font-semibold">{L(page.regulators.title)}<span className="ms-2 font-normal tabular-nums text-faint">{page.regulators.count}</span></h2>
                <p className="mb-5 mt-1 text-[13px] text-muted">{L(page.regulators.line)}</p>
                <button aria-expanded={folder} onClick={() => setFolder(!folder)} className={cx(btn.secondary, "mt-auto w-full justify-between", folder && "sm:w-auto sm:gap-8 sm:self-start")}>
                  {folder ? (lang === "ru" ? "Закрыть" : "Close") : lang === "ru" ? "Открыть" : "Open"}<ChevronDown className={cx("size-4 text-faint transition-transform", folder && "rotate-180")} />
                </button>
                {folder && <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{page.regulators.cards.map(card)}</div>}
              </section>
            )}
          </div>
        ) : page.none && (
          <p className="mt-3 max-w-xl text-[14px] text-muted">{L(page.none)}<Link href="/register/" className="font-medium text-accent-text">{lang === "ru" ? "Зарегистрируйте компанию" : "Register your company"}</Link></p>
        )}
        {page.invitations && (
          <>
            <h2 className={cx("text-[16px] font-semibold", me.seats.length ? "mt-10" : "mt-8")}>{L(page.invitations.title)}<span className="ms-2 font-normal tabular-nums text-faint">{page.invitations.count}</span></h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{page.invitations.cards.map(card)}</div>
          </>
        )}
      </div>
    </main>
  );
}
