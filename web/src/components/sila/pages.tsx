"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useSay } from "./bits";
import { cx } from "../ui";
import { pageRangeWords } from "@/lib/sila/count-words";
import { T_PAGES_UI } from "@/lib/sila/trade-ui";

/** the fewest and the most rows a page shows, and what is kept under the list for its page numbers: at least 10 rows,
 * the page scrolling where the screen is shorter (the owner, 3 November: a laptop showed 4 rows a page) */
const FEWEST = 10, MOST = 20, UNDER = 88;

/**
 * A long list in pages: as many rows as fit the screen under the list's top (from 10 to 20; fewer fit, the page
 * scrolls), the page numbers under it. Measured from the rows themselves once shown, and again when the window changes size; a change to
 * what the list holds (a search, a tab) goes back to its first page. `top` marks the list, each row carries `data-row`;
 * `apart`: the page numbers stand under the list, not inside its card. A grid of cards counts its lines, several cards
 * to a line, and may show fewer (`fewest`: a line of tall cards).
 */
export function usePages<T>(rows: T[], resetOn: unknown, apart = false, fewest = FEWEST) {
  const say = useSay();
  const top = useRef<HTMLDivElement>(null);
  const [per, setPer] = useState(MOST);
  const [page, setPage] = useState(0);
  const measure = useCallback(() => {
    // (the rows shown: a list laid out one way on a phone and another on a wider screen hides the other)
    const el = top.current, shownRows = [...(el?.querySelectorAll<HTMLElement>("[data-row]") ?? [])].filter((r) => r.getBoundingClientRect().height > 0);
    if (!el || !shownRows.length) return;
    // the lines the rows stand on (a grid stands several cards to a line), each as tall as its tallest, and what the
    // list shows besides them (its column heads, a group's heading, the gaps between cards)
    const lines = new Map<number, number>();
    for (const r of shownRows) { const b = r.getBoundingClientRect(), k = Math.round(b.top); lines.set(k, Math.max(lines.get(k) ?? 0, b.height)); }
    const tall = [...lines.values()].reduce((n, h) => n + h, 0), across = Math.max(1, Math.round(shownRows.length / lines.size)), box = el.getBoundingClientRect();
    const room = window.innerHeight - (box.top + window.scrollY) - UNDER - (box.height - tall);
    setPer(Math.max(fewest, Math.min(MOST, Math.floor(room / Math.max(tall / lines.size, 1)) * across)));
  }, [fewest]);
  // (a list changed by a search or a tab starts again at its first page)
  const [held, setHeld] = useState(resetOn);
  if (held !== resetOn) { setHeld(resetOn); setPage(0); }
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, rows.length]);
  const pages = Math.max(1, Math.ceil(rows.length / per)), at = Math.min(page, pages - 1);
  const shown = rows.slice(at * per, at * per + per);
  const go = (p: number) => { setPage(p); top.current?.scrollIntoView({ block: "nearest" }); };
  const pager: ReactNode = pages > 1 && (
    <nav aria-label={say(T_PAGES_UI.pages)} className={cx("flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[12.5px] text-muted", apart ? "mt-4" : "border-t border-line")}>
      <span className="tabular-nums">{say(pageRangeWords(at * per + 1, at * per + shown.length, rows.length))}</span>
      <span className="flex items-center gap-1">
        <button aria-label={say(T_PAGES_UI.previousPage)} disabled={at === 0} onClick={() => go(at - 1)} className="rounded-lg p-1.5 hover:bg-surface-2 disabled:opacity-40"><ChevronLeft className="size-4 rtl:-scale-x-100" /></button>
        {numbers(at, pages).map((p, i) => p === null
          ? <span key={`gap${i}`} className="px-1">…</span>
          : <button key={p} aria-current={p === at ? "page" : undefined} onClick={() => go(p)} className={cx("min-w-8 rounded-lg px-2 py-1 tabular-nums", p === at ? "bg-surface-2 font-semibold text-fg" : "hover:bg-surface-2")}>{p + 1}</button>)}
        <button aria-label={say(T_PAGES_UI.nextPage)} disabled={at === pages - 1} onClick={() => go(at + 1)} className="rounded-lg p-1.5 hover:bg-surface-2 disabled:opacity-40"><ChevronRight className="size-4 rtl:-scale-x-100" /></button>
      </span>
    </nav>
  );
  return { shown, top, pager };
}

/**
 * A list in pages as a block, for a screen that works its list out after its hooks: `children` lays out the page's items,
 * each carrying `data-row`, inside the measured block (`className`), the page numbers under it.
 */
export function Paged<T>({ items, resetOn, fewest, className, children }: { items: T[]; resetOn: unknown; fewest?: number; className?: string; children: (shown: T[]) => ReactNode }) {
  const { shown, top, pager } = usePages(items, resetOn, true, fewest);
  return <><div ref={top} className={className}>{children(shown)}</div>{pager}</>;
}

/** The page numbers shown: the first, the last, and those around the page open (null: a gap). */
function numbers(at: number, pages: number): (number | null)[] {
  const keep = new Set([0, pages - 1, at - 1, at, at + 1].filter((p) => p >= 0 && p < pages));
  const out: (number | null)[] = [];
  for (const p of [...keep].sort((a, b) => a - b)) { if (out.length && p - (out[out.length - 1] as number) > 1) out.push(null); out.push(p); }
  return out;
}

/**
 * A list in groups (the days files arrive, the levels of their signals) in pages: its rows paged in their order, each
 * page's rows under their group's heading, with the group's whole count.
 */
export function useGroupPages<T, G extends { key: string; files: T[] }>(groups: G[], resetOn: unknown) {
  const flat = groups.flatMap((g) => g.files.map((f) => ({ g, f })));
  const { shown, top, pager } = usePages(flat, resetOn, true);
  const out: (G & { total: number })[] = [];
  for (const { g, f } of shown) {
    const last = out[out.length - 1];
    if (last?.key === g.key) last.files.push(f); else out.push({ ...g, files: [f], total: g.files.length });
  }
  return { shown: out, top, pager };
}
