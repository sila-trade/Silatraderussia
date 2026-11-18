"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ArrowRight, ChevronDown, ChevronRight, Menu, Plane, Send, Truck, Undo2, X } from "lucide-react";
import { homeFor, useSession } from "@/lib/auth";
import { CONTACT_EMAIL, SITE_NAV, type NavMenu } from "@/lib/site";
import type { Tri } from "@/lib/i18n";
import { useT } from "../i18n-provider";
import { LangToggle } from "../lang-toggle";
import { Logo } from "../logo";
import { btn, btnLg, cx } from "../ui";
import { SHOWING } from "@/lib/mode";

/** The public site's inline copy in its language: English, Arabic, or Russian where the line gives it. */
export function useTx() {
  const { site } = useT();
  return useCallback((en: string, ar: string, ru?: string) => (site === "ar" ? ar : site === "ru" ? ru ?? en : en), [site]);
}

/** A line of the site's own data (its menus, its questions) in the site's language: Russian where it gives it. */
export function useSiteL() {
  const { L, site } = useT();
  return useCallback((b: Tri) => (site === "ru" && b.ru ? b.ru : L(b)), [L, site]);
}

const at = (path: string | null, href: string) => !!path?.startsWith(href.replace(/\/$/, ""));
/** Whether a menu item is this page: the most specific match wins, so "All use cases" stays quiet on each use case. */
const onPage = (path: string | null, items: NavMenu["items"], href: string) =>
  at(path, href) && !items.some((o) => o.href.length > href.length && o.href.startsWith(href) && at(path, o.href));

/** A menu's panel: each page with a line, in one or two columns. */
function MenuBody({ m, path }: { m: NavMenu; path: string | null }) {
  const L = useSiteL();
  return (
    <div className={cx("grid gap-x-2", m.items.length > 3 ? "grid-cols-2" : "grid-cols-1")}>
      {m.items.map((it) => (
        <Link key={it.href} href={it.href} aria-current={onPage(path, m.items, it.href) ? "page" : undefined}
          className={cx("group flex items-start gap-3 rounded-xl p-3 transition hover:bg-ice-50", onPage(path, m.items, it.href) && "bg-ice-50")}>
          <IconTile icon={it.icon} size="sm" />
          <span className="min-w-0">
            <span className="block text-small font-semibold text-fg">{L(it.title)}</span>
            <span className="block text-caption text-muted">{L(it.desc)}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

/** The public site's header: four menus, Verify, language, and Talk to us (or the workspace when signed in). */
export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const { lang } = useT();
  const L = useSiteL();
  const tx = useTx();
  const s = useSession();
  const path = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [section, setSection] = useState<string | null>(() => SITE_NAV.find((m) => m.items.some((it) => at(path, it.href)))?.key ?? null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); setMobile(false); } };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { window.removeEventListener("scroll", onScroll); document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);
  // the phone menu holds the page still while it is open
  useEffect(() => {
    if (!mobile) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = prev; };
  }, [mobile]);
  // a new page closes the menus (adjusting state during render, as React recommends)
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) { setLastPath(path); setOpen(null); setMobile(false); }

  const solid = !overlay || scrolled || open || mobile;
  const cta = s
    ? <Link href={homeFor(s)} className={cx(btn.primary, "whitespace-nowrap max-sm:px-3")}><span className="sm:hidden">{tx("Workspace", "مساحة العمل", "Кабинет")}</span><span className="max-sm:hidden">{tx("Open your workspace", "افتحوا مساحة عملكم", "Перейти в кабинет")}</span><ArrowRight className="size-4 rtl:-scale-x-100" /></Link>
    : <Link href="/contact/" className={cx(btn.primary, "whitespace-nowrap max-sm:px-3")}>{tx("Talk to us", "تواصلوا معنا", "Связаться с нами")}</Link>;
  return (
    <header ref={ref} className={cx("site-header fixed inset-x-0 top-0 z-50 transition-[color,background-color,border-color,opacity,transform] duration-700 ease-out", solid ? "border-b border-line bg-white/90 backdrop-blur-xl" : "bg-transparent")}>
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-6 px-5 sm:px-8">
        <Link href="/" aria-label={tx("Sila home", "الصفحة الرئيسية لصلة", "Главная страница Sila")} className="shrink-0"><Logo lang={lang} size="sm" /></Link>
        <nav aria-label={tx("Main", "القائمة الرئيسية", "Основное меню")} className="hidden items-center gap-0.5 lg:flex">
          {SITE_NAV.map((m) => (
            <div key={m.key} className="relative" onMouseEnter={() => setOpen(m.key)} onMouseLeave={() => setOpen(null)}>
              <button type="button" onClick={() => setOpen(open === m.key ? null : m.key)} aria-expanded={open === m.key}
                className={cx("inline-flex items-center gap-1 rounded-lg px-3 py-2 text-small font-medium transition",
                  open === m.key || m.items.some((it) => at(path, it.href)) ? "text-fg" : "text-navy-800/75 hover:text-fg")}>
                {L(m.title)}<ChevronDown className={cx("size-3.5 transition", open === m.key && "rotate-180")} />
              </button>
              {open === m.key && (
                <div className="absolute start-0 top-full pt-2">
                  <div className={cx("rise rounded-2xl border border-line bg-white p-2 shadow-float", m.items.length > 3 ? "w-[640px]" : "w-[360px]")}>
                    <MenuBody m={m} path={path} />
                  </div>
                </div>
              )}
            </div>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1">
          <Link href="/verify/" className="hidden rounded-lg px-3 py-2 text-small font-medium text-navy-800/75 hover:text-fg xl:inline-flex">{tx("Verify a document", "التحقق من مستند", "Проверить документ")}</Link>
          <LangToggle site className="rounded-lg text-navy-800/80 hover:bg-white/70 max-sm:min-h-11" />
          {!s && <Link href="/login/" className="hidden rounded-lg px-3 py-2 text-small font-medium text-navy-800/75 hover:text-fg sm:inline-flex">{tx("Sign in", "تسجيل الدخول", "Войти")}</Link>}
          <span className="ms-1">{cta}</span>
          <button type="button" onClick={() => setMobile(!mobile)} className="ms-1 grid size-11 place-items-center rounded-lg text-navy-800 lg:hidden" aria-label={tx("Menu", "القائمة", "Меню")} aria-expanded={mobile}>
            {mobile ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {mobile && (
        <div className="flex h-[calc(100svh-4rem)] flex-col border-t border-line bg-white lg:hidden">
          <nav aria-label={tx("Main", "القائمة الرئيسية", "Основное меню")} className="flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-2">
            {SITE_NAV.map((m) => {
              const expanded = section === m.key;
              return (
                <div key={m.key} className="border-b border-line">
                  <button type="button" onClick={() => setSection(expanded ? null : m.key)} aria-expanded={expanded}
                    className="flex min-h-14 w-full items-center justify-between text-[16px] font-semibold text-fg">
                    {L(m.title)}<ChevronDown className={cx("size-4 text-faint transition", expanded && "rotate-180")} />
                  </button>
                  {expanded && (
                    <ul className="pb-3">
                      {m.items.map((it) => (
                        <li key={it.href}>
                          <Link href={it.href} aria-current={onPage(path, m.items, it.href) ? "page" : undefined}
                            className={cx("flex min-h-12 items-center gap-3 rounded-lg px-2", onPage(path, m.items, it.href) ? "bg-ice-50 font-semibold" : "font-medium")}>
                            <it.icon className="size-[18px] shrink-0 text-sea-600" strokeWidth={1.75} />
                            <span className="text-[15px] text-fg">{L(it.title)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
            <Link href="/verify/" className="flex min-h-14 items-center text-[16px] font-semibold text-fg">{tx("Verify a document", "التحقق من مستند", "Проверить документ")}</Link>
          </nav>
          <div className="grid grid-cols-2 gap-2 border-t border-line bg-white px-5 py-3">
            {s ? (
              <Link href={homeFor(s)} className={cx(btnLg.primary, "col-span-2")}>{tx("Open your workspace", "افتحوا مساحة عملكم", "Перейти в кабинет")}</Link>
            ) : (
              <>
                <Link href="/contact/" className={btnLg.primary}>{tx("Talk to us", "تواصلوا معنا", "Связаться с нами")}</Link>
                <Link href="/login/" className={btnLg.secondary}>{tx("Sign in", "تسجيل الدخول", "Войти")}</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  const { lang } = useT();
  const L = useSiteL();
  const tx = useTx();
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-[1240px] grid-cols-2 gap-x-6 gap-y-10 px-5 py-14 sm:px-8 lg:grid-cols-[1.3fr_repeat(3,minmax(0,1fr))]">
        <div className="col-span-2 max-w-xs lg:col-span-1">
          <Logo lang={lang} size="sm" />
          <p className="mt-4 text-small text-muted">{tx("Trade and customs on one platform.", "التجارة والجمارك على منصة واحدة.", "Торговля и таможня на одной платформе.")}</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="ltr mt-4 inline-block text-small font-medium text-accent-text hover:text-navy-800">{CONTACT_EMAIL}</a>
          <div className="mt-4"><LangToggle site up align="start" className="-ms-2.5 rounded-lg text-muted hover:bg-ice-50 hover:text-fg" /></div>
        </div>
        {SITE_NAV.map((m) => (
          <div key={m.key}>
            <div className="text-small font-semibold text-fg">{L(m.title)}</div>
            <ul className="mt-3 space-y-0.5">
              {m.items.map((it) => <li key={it.href}><Link href={it.href} className="block py-1.5 text-small text-muted hover:text-fg">{L(it.title)}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-5 text-caption text-faint sm:px-8">
          <span className="flex flex-wrap gap-x-5 gap-y-1">
            <span>© 2026 Sila · صلة</span>
            <Link href="/privacy/" className="hover:text-fg">{tx("Privacy", "الخصوصية", "Конфиденциальность")}</Link>
            <Link href="/terms/" className="hover:text-fg">{tx("Terms", "الشروط", "Условия")}</Link>
          </span>
          <span>{tx("Customs decisions always remain with the customs authority.", "يبقى القرار الجمركي دائماً للجهة الجمركية.", "Решения по таможенным вопросам всегда остаются за таможенным органом.")}</span>
          <SignInLink variant="text" className="text-caption font-medium text-muted hover:text-fg" />
        </div>
      </div>
    </footer>
  );
}

/** A public page: header, content, footer. `overlay` lets the first section sit under a transparent header. */
export function SitePage({ children, overlay = false }: { children: React.ReactNode; overlay?: boolean }) {
  const { site } = useT();
  // a product view framed on another page of the site (app/show): the page without the site's menus around it
  if (SHOWING) return <div className="min-h-screen bg-ice text-fg"><main>{children}</main></div>;
  return (
    // (in Russian the page says so itself: the document stays the platform's English)
    <div lang={site === "ru" ? "ru" : undefined} className="min-h-screen bg-ice text-fg">
      <SiteHeader overlay={overlay} />
      <main className={overlay ? "" : "pt-16"}>{children}</main>
      <SiteFooter />
    </div>
  );
}

/** Breadcrumb for inner pages: Sila / menu / this page. */
export function Crumb({ here }: { here?: React.ReactNode }) {
  const L = useSiteL();
  const tx = useTx();
  const path = usePathname();
  const menu = SITE_NAV.find((m) => m.items.some((it) => at(path, it.href)));
  const item = menu?.items.find((it) => onPage(path, menu.items, it.href));
  return (
    <nav aria-label={tx("Breadcrumb", "مسار التنقل", "Навигационная цепочка")} className="mb-8 flex flex-wrap items-center gap-1.5 text-caption text-faint">
      <Link href="/" className="hover:text-fg">{tx("Sila", "صلة", "Sila")}</Link>
      {menu && <><ChevronRight className="size-3.5 rtl:-scale-x-100" /><span>{L(menu.title)}</span></>}
      {(item || here) && <><ChevronRight className="size-3.5 rtl:-scale-x-100" /><span aria-current="page" className="text-muted">{item ? L(item.title) : here}</span></>}
    </nav>
  );
}

/** Page hero for inner pages: breadcrumb, title, description, actions, and a visual beside them (or a text-only layout). */
export function PageHero({ title, sub, actions, visual, crumb, children }: { title: React.ReactNode; sub: React.ReactNode; actions?: React.ReactNode; visual?: React.ReactNode; crumb?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_420px_at_85%_-10%,rgb(157_189_230/0.45),transparent_65%)]" />
      <div className={cx("relative mx-auto max-w-[1240px] px-5 pt-10 sm:px-8 lg:pt-14", visual ? "pb-14 lg:pb-20" : "pb-12 lg:pb-16")}>
        <Crumb here={crumb} />
        <div className={cx(!!visual && "grid gap-12 lg:grid-cols-2 lg:items-start lg:gap-16")}>
          <div className={cx("rise", visual ? "max-w-2xl" : "max-w-3xl")}>
            <h1 className="hx-1 text-fg">{title}</h1>
            <p className={cx("mt-5 text-lead text-muted", !visual && "max-w-2xl")}>{sub}</p>
            {actions && <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">{actions}</div>}
            {children}
          </div>
          {visual && <div className="rise min-w-0 [animation-delay:120ms]">{visual}</div>}
        </div>
      </div>
    </section>
  );
}

export function Section({ title, sub, children, tone = "plain", className, id, action, flush = false }: { title?: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode; tone?: "plain" | "white" | "deep"; className?: string; id?: string; action?: React.ReactNode; flush?: boolean }) {
  return (
    <section id={id} className={cx("scroll-mt-16", tone === "white" && "border-y border-line bg-white", tone === "deep" && "border-y border-line bg-[linear-gradient(180deg,#e4edf8,#f2f6fb)]", className)}>
      <div className={cx("mx-auto max-w-[1240px] px-5 py-12 sm:px-8 sm:py-16 lg:py-20", flush && "pb-0 sm:pb-0 lg:pb-0")}>
        {(title || sub) && (
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-4 lg:mb-12">
            <div className="max-w-3xl">
              {title && <h2 className="hx-2 text-fg">{title}</h2>}
              {sub && <p className="mt-4 text-body text-muted">{sub}</p>}
            </div>
            {action}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

/** Text beside a visual; at most two per page. */
export function Split({ title, children, visual, flip = false, as: As = "h3", id }: { title: React.ReactNode; children: React.ReactNode; visual: React.ReactNode; flip?: boolean; as?: "h2" | "h3"; id?: string }) {
  return (
    <div id={id} className="grid grid-cols-1 scroll-mt-24 items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <div className={cx("min-w-0", flip && "lg:order-2")}>
        <As className={As === "h2" ? "hx-2 text-fg" : "hx-3 text-fg"}>{title}</As>
        <div className="mt-4 space-y-4 text-body text-muted">{children}</div>
      </div>
      <div className={cx("min-w-0", flip && "lg:order-1")}>{visual}</div>
    </div>
  );
}

type IconT = React.ComponentType<{ className?: string; strokeWidth?: number }>;

/** Icons that point along the reading direction, mirrored in Arabic. */
const MIRROR = new Set<IconT>([Plane, Send, Truck, Undo2]);

export function IconTile({ icon: Icon, size = "md" }: { icon: IconT; size?: "md" | "sm" }) {
  return (
    <span className={cx("grid shrink-0 place-items-center bg-accent-soft text-sea-600", size === "md" ? "size-10 rounded-xl" : "size-9 rounded-lg")}>
      <Icon className={cx(size === "md" ? "size-5" : "size-[18px]", MIRROR.has(Icon) && "rtl:-scale-x-100")} strokeWidth={1.75} />
    </span>
  );
}

/** The one card. With `href` the whole card is the link (no "learn more" text). Icon sits inline on phones. */
export function Card({ icon, title, count, children, href, badge, className }: { icon?: IconT; title: React.ReactNode; count?: React.ReactNode; children?: React.ReactNode; href?: string; badge?: React.ReactNode; className?: string }) {
  const body = (
    <div className={cx("flex gap-4", icon && "sm:block")}>
      {icon && <IconTile icon={icon} />}
      <div className={cx("min-w-0", icon && "sm:mt-5", href && "pe-6")}>
        <h3 className="text-title font-semibold text-fg">
          {title}{count !== undefined && <span className="ms-2 font-normal tabular-nums text-faint">{count}</span>}
          {badge && <span className="ms-2 inline-block align-middle">{badge}</span>}
        </h3>
        {children && <div className="mt-1.5 text-small text-muted">{children}</div>}
      </div>
    </div>
  );
  const cls = cx("relative rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6", className);
  if (!href) return <div className={cls}>{body}</div>;
  return (
    <Link href={href} className={cx(cls, "group block transition hover:border-sea-300 hover:shadow-raised")}>
      {body}
      <ArrowRight className="absolute end-5 top-5 size-4 text-faint transition group-hover:text-accent-text rtl:-scale-x-100 sm:end-6 sm:top-6" />
    </Link>
  );
}

/** A titled list: a header row and divided rows. */
export function Panel({ title, count, desc, badge, children, footer, className, id }: { title: React.ReactNode; count?: React.ReactNode; desc?: React.ReactNode; badge?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; className?: string; id?: string }) {
  return (
    <div id={id} className={cx("scroll-mt-28 overflow-hidden rounded-2xl border border-line bg-white shadow-card", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line px-5 py-4 sm:px-6">
        <h3 className="text-title font-semibold text-fg">{title}{count !== undefined && <span className="ms-2 font-normal tabular-nums text-faint">{count}</span>}{badge && <span className="ms-2 inline-block align-middle">{badge}</span>}</h3>
        {desc && <p className="text-caption text-muted">{desc}</p>}
      </div>
      {children}
      {footer && <div className="border-t border-line bg-ice-50/60 px-5 py-3 text-caption text-muted sm:px-6">{footer}</div>}
    </div>
  );
}

export function Row({ title, desc, aside }: { title: React.ReactNode; desc?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:px-6">
      <span className="min-w-0">
        <span className="block text-small font-medium text-fg">{title}</span>
        {desc && <span className="block text-caption text-muted">{desc}</span>}
      </span>
      {aside && <span className="text-caption text-faint sm:max-w-[45%] sm:shrink-0 sm:text-end">{aside}</span>}
    </li>
  );
}

/** An ordered sequence inside one panel; the faint number carries the order. */
export function Stepper({ items, vertical = false }: { items: { title: React.ReactNode; body: React.ReactNode }[]; vertical?: boolean }) {
  return (
    <ol className={cx("overflow-hidden rounded-2xl border border-line bg-white shadow-card", vertical ? "divide-y divide-line" : cx("grid divide-y divide-line lg:divide-x lg:divide-y-0", items.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"))}>
      {items.map((it, i) => (
        <li key={i} className="p-5 sm:p-6">
          <h3 className="text-title font-semibold text-fg"><span className="me-2.5 font-normal tabular-nums text-faint">{i + 1}</span>{it.title}</h3>
          <p className="mt-1.5 text-small text-muted">{it.body}</p>
        </li>
      ))}
    </ol>
  );
}

/** One full-width statement with an optional action. */
export function Callout({ icon, title, children, action }: { icon?: IconT; title: React.ReactNode; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start gap-4 rounded-2xl border border-line bg-white p-6 shadow-card sm:flex-nowrap sm:gap-6 sm:p-8">
      {icon && <IconTile icon={icon} />}
      <div className="min-w-0 flex-1">
        <h3 className="text-title font-semibold text-fg">{title}</h3>
        <div className="mt-1.5 text-small text-muted">{children}</div>
      </div>
      {action && <div className={cx("basis-full sm:basis-auto sm:shrink-0 sm:self-center", icon && "ps-14 sm:ps-0")}>{action}</div>}
    </div>
  );
}

export type TabItem = { id: string; label: React.ReactNode; hint?: React.ReactNode; count?: number; panel: React.ReactNode };

/**
 * Accessible tabs for the public site: horizontal (the app's tab look) or vertical (rows beside the panel).
 * Arrow keys follow the reading direction; on phones the tab list becomes a scrolling row.
 */
export function SiteTabs({ items, orientation = "horizontal", label, className }: { items: TabItem[]; orientation?: "horizontal" | "vertical"; label: string; className?: string }) {
  const { lang } = useT();
  const [active, setActive] = useState(items[0]?.id);
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = Math.max(0, items.findIndex((it) => it.id === active));
  const go = (i: number) => { const n = (i + items.length) % items.length; setActive(items[n].id); refs.current[n]?.focus(); };
  const onKey = (e: React.KeyboardEvent) => {
    const fwd = lang === "ar" ? "ArrowLeft" : "ArrowRight";
    const back = lang === "ar" ? "ArrowRight" : "ArrowLeft";
    if (e.key === fwd || e.key === "ArrowDown") { e.preventDefault(); go(idx + 1); }
    else if (e.key === back || e.key === "ArrowUp") { e.preventDefault(); go(idx - 1); }
    else if (e.key === "Home") { e.preventDefault(); go(0); }
    else if (e.key === "End") { e.preventDefault(); go(items.length - 1); }
  };
  const vertical = orientation === "vertical";
  const tab = (it: TabItem, i: number) => {
    const sel = it.id === active;
    return (
      <button key={it.id} ref={(el) => { refs.current[i] = el; }} role="tab" type="button" id={`${base}-t-${it.id}`} aria-selected={sel} aria-controls={`${base}-p-${it.id}`} tabIndex={sel ? 0 : -1}
        onClick={() => setActive(it.id)}
        className={cx("shrink-0 text-start transition",
          vertical
            ? cx("rounded-lg px-3.5 py-2 lg:w-full lg:rounded-2xl lg:border lg:px-5 lg:py-4", sel ? "bg-white shadow-[0_1px_2px_rgb(6_18_42/0.08)] lg:border-sea-300 lg:shadow-raised" : "hover:text-fg lg:border-transparent lg:hover:bg-white/60")
            : cx("rounded-lg px-3.5 py-2 text-small font-medium", sel ? "bg-white text-fg shadow-[0_1px_2px_rgb(6_18_42/0.08)]" : "text-muted hover:text-fg"))}>
        {vertical ? (
          <>
            <span className={cx("block whitespace-nowrap text-small font-medium lg:whitespace-normal lg:text-[16px] lg:font-semibold", sel ? "text-fg" : "text-muted")}>{it.label}</span>
            {it.hint && <span className="mt-0.5 hidden text-caption text-muted lg:block">{it.hint}</span>}
          </>
        ) : (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">{it.label}{it.count !== undefined && <span className="text-micro tabular-nums text-faint">{it.count}</span>}</span>
        )}
      </button>
    );
  };
  const list = (
    <div role="tablist" aria-label={label} aria-orientation={vertical ? "vertical" : "horizontal"} onKeyDown={onKey}
      className={cx("scroll-row flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface-2 p-1",
        vertical
          ? "max-lg:[mask-image:linear-gradient(to_right,#000_calc(100%_-_1.25rem),transparent)] max-lg:rtl:[mask-image:linear-gradient(to_left,#000_calc(100%_-_1.25rem),transparent)] lg:flex-col lg:gap-1.5 lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0"
          : "max-sm:[mask-image:linear-gradient(to_right,#000_calc(100%_-_1.25rem),transparent)] max-sm:rtl:[mask-image:linear-gradient(to_left,#000_calc(100%_-_1.25rem),transparent)] sm:inline-flex sm:max-w-full")}>
      {items.map(tab)}
    </div>
  );
  const panel = items.map((it) => (
    <div key={it.id} role="tabpanel" id={`${base}-p-${it.id}`} aria-labelledby={`${base}-t-${it.id}`} hidden={it.id !== active} className="min-w-0">
      {it.id === active && it.panel}
    </div>
  ));
  if (vertical) {
    return (
      <div className={cx("grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.38fr)_minmax(0,0.62fr)] lg:items-start lg:gap-10", className)}>
        {list}
        <div className="min-w-0">{panel}</div>
      </div>
    );
  }
  return <div className={className}>{list}<div className="mt-6 sm:mt-8">{panel}</div></div>;
}

/** Questions and answers as native disclosures. */
export function Faq({ items }: { items: { q: React.ReactNode; a: React.ReactNode }[] }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      {items.map((it, i) => (
        <details key={i} className="group">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 px-5 py-4 text-small font-semibold text-fg sm:px-6 [&::-webkit-details-marker]:hidden">
            <span>{it.q}</span><ChevronDown className="mt-0.5 size-4 shrink-0 text-faint transition group-open:rotate-180" />
          </summary>
          <div className="px-5 pb-5 text-small text-muted sm:px-6">{it.a}</div>
        </details>
      ))}
    </div>
  );
}

/** A specific inline link ("More on shipment files"), never a bare "Learn more". */
export function More({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="inline-flex items-center gap-1.5 text-small font-semibold text-accent-text hover:text-navy-800">{children}<ArrowRight className="size-4 rtl:-scale-x-100" /></Link>;
}

/** "Sign in", or "Open your workspace" when there is a session. */
export function SignInLink({ className, variant = "button" }: { className?: string; variant?: "button" | "text" }) {
  const s = useSession();
  const tx = useTx();
  return (
    <Link href={s ? homeFor(s) : "/login/"} className={className}>
      {s ? tx("Open your workspace", "افتحوا مساحة عملكم", "Перейти в кабинет") : variant === "text" ? tx("Already on Sila? Sign in", "لديكم حساب في صلة؟ سجّلوا الدخول", "Уже работаете в Sila? Войдите") : tx("Sign in", "تسجيل الدخول", "Войти")}
      {variant === "button" && <ArrowRight className="size-4 rtl:-scale-x-100" />}
    </Link>
  );
}

type Action = { href: string; label: React.ReactNode };

/** The closing call to action: its button matches its title; optional audience links beside it. */
export function CtaBand({ title, sub, primary, secondary, links }: { title: React.ReactNode; sub: React.ReactNode; primary?: Action; secondary?: Action; links?: Action[] }) {
  const tx = useTx();
  const p = primary ?? { href: "/contact/", label: tx("Talk to us", "تواصلوا معنا", "Связаться с нами") };
  return (
    <section className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 sm:py-16 lg:py-20">
      <div className="overflow-hidden rounded-3xl border border-line bg-[linear-gradient(135deg,#dfe9f7_0%,#eef4fb_55%,#ffffff_100%)] px-6 py-10 sm:px-14 sm:py-14">
        <div className={cx(links && "grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-center")}>
          <div className="max-w-2xl">
            <h2 className="hx-2 text-fg">{title}</h2>
            <p className="mt-4 text-body text-muted">{sub}</p>
            <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
              <Link href={p.href} className={btnLg.primary}>{p.label}<ArrowRight className="size-4 rtl:-scale-x-100" /></Link>
              {secondary && <Link href={secondary.href} className={btnLg.secondary}>{secondary.label}</Link>}
            </div>
          </div>
          {links && (
            <ul className="space-y-2">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="group flex min-h-12 items-center justify-between gap-4 rounded-xl border border-line bg-white/80 px-5 py-3.5 text-small font-medium text-fg transition hover:border-sea-300 hover:bg-white">
                    {l.label}<ArrowRight className="size-4 shrink-0 text-faint transition group-hover:text-accent-text rtl:-scale-x-100" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

/** A text link with an arrow, underlined (the home page's "Learn more"). */
export function ArrowLink({ href, children, className, label }: { href: string; children: React.ReactNode; className?: string; label?: string }) {
  return (
    <Link href={href} aria-label={label} className={cx("group inline-flex items-center gap-1.5 self-start border-b border-fg/25 pb-0.5 text-small font-medium text-fg transition hover:border-fg", className)}>
      {children}<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
    </Link>
  );
}
