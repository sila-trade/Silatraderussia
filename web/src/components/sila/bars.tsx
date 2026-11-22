"use client";
// Pure HTML/CSS charts for the customs desk: one hue (sea), thin marks with 4px rounded data ends,
// hairline grid, a hover/focus tooltip on every mark, and a table view for each.
import type { Tone } from "@/lib/labels";
import { useT } from "@/components/i18n-provider";
import type { Lang } from "@/lib/i18n";
import { cx } from "@/components/ui";
import { numberFormat } from "@/lib/format";
import { HOME } from "@/lib/sila/home";

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}
const fmt = (n: number, lang: Lang) => numberFormat(HOME.locale[lang]).format(n);

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-navy-900 px-2.5 py-1.5 text-[12px] leading-tight text-white shadow-lg group-hover:block group-focus-visible:block">
      {children}
    </span>
  );
}

/** Column chart for a daily series. The last column (today) carries the accent. */
export function DailyBars({ data, labels, tips, height = 168, avg = false, accentLast = true }: {
  data: number[];
  labels?: string[];
  tips?: string[];
  height?: number;
  avg?: boolean;
  accentLast?: boolean;
}) {
  const { lang } = useT();
  const top = niceMax(Math.max(...data, 1));
  // small counts get whole-number ticks: there is no half a file
  const ticks = top <= 5 ? Array.from({ length: top + 1 }, (_, i) => i) : [0, 0.25, 0.5, 0.75, 1].map((r) => r * top);
  const mean = data.reduce((a, c) => a + c, 0) / Math.max(1, data.length);
  const every = data.length > 10 ? Math.ceil(data.length / 7) : 1;
  return (
    <div>
      <div className="flex gap-3">
        <div className="relative w-9 shrink-0 text-end" style={{ height }} aria-hidden>
          {ticks.map((v) => (
            <span key={v} className="absolute end-0 translate-y-1/2 font-mono text-[10px] tabular-nums text-faint" style={{ bottom: `${(v / top) * 100}%` }}>{fmt(v, lang)}</span>
          ))}
        </div>
        <div className="relative flex-1" style={{ height }}>
          {ticks.map((v) => (
            <span key={v} className={cx("absolute inset-x-0 h-px", v === 0 ? "bg-line-strong" : "bg-line")} style={{ bottom: `${(v / top) * 100}%` }} aria-hidden />
          ))}
          {avg && (
            <div className="absolute inset-x-0 z-[1] h-px bg-sea-600/70" style={{ bottom: `${(mean / top) * 100}%` }} aria-hidden>
              <span className="absolute -top-5 end-0 rounded bg-white/80 px-1.5 text-[10px] font-medium text-sea-600">
                {lang === "ar" ? "المتوسط" : lang === "ru" ? "среднее" : "avg"} {fmt(Math.round(mean), lang)}
              </span>
            </div>
          )}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((v, i) => {
              const last = accentLast && i === data.length - 1;
              return (
                <div key={i} tabIndex={0} className="group relative flex h-full flex-1 items-end justify-center outline-none" aria-label={`${labels?.[i] ?? i + 1}: ${v}`}>
                  <div className={cx("relative w-full max-w-6 rounded-t-[4px] transition", last ? "bg-navy-700" : "bg-sea-400/80 group-hover:bg-sea-600 group-focus-visible:bg-sea-600")}
                    style={{ height: `${Math.max(1, (v / top) * 100)}%` }}>
                    <Tip>
                      <span className="block text-white/70">{tips?.[i] ?? labels?.[i]}</span>
                      <span className="font-semibold tabular-nums">{fmt(v, lang)}</span>
                    </Tip>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-2 flex gap-3" aria-hidden>
        <span className="w-9 shrink-0" />
        <div className="flex min-w-0 flex-1 gap-[2px]">
          {data.map((_, i) => (
            <span key={i} className={cx("min-w-0 flex-1 truncate text-center text-[10.5px] text-faint", i === data.length - 1 && "font-semibold text-muted")}>
              {labels ? ((data.length - 1 - i) % every === 0 ? labels[i] : "") : ""}
            </span>
          ))}
        </div>
      </div>
      {!labels && (
        <div className="mt-2 flex justify-between text-[12px] text-muted"><span>{lang === "ar" ? `قبل ${data.length} يوماً` : lang === "ru" ? `${data.length} дн. назад` : `${data.length} days ago`}</span><span>{lang === "ar" ? "اليوم" : lang === "ru" ? "Сегодня" : "Today"}</span></div>
      )}
    </div>
  );
}

export type ShareRow = { key?: string; label: React.ReactNode; share: number; value?: React.ReactNode; lead?: React.ReactNode; sub?: React.ReactNode };
/** Ranked horizontal bars. Lengths are relative to the largest row; the value sits at the tip. */
export function ShareRows({ rows, suffix = "%" }: { rows: ShareRow[]; suffix?: string }) {
  const max = Math.max(...rows.map((r) => r.share), 1);
  return (
    <ul className="space-y-4">
      {rows.map((r, i) => (
        <li key={r.key ?? (typeof r.label === "string" ? r.label : i)}>
          <div className="mb-1.5 flex items-center gap-2.5 text-[13px]">
            {r.lead}
            <span className="min-w-0 flex-1 truncate">{r.label}</span>
            {r.sub && <span className="shrink-0 text-[12px] text-muted">{r.sub}</span>}
            <span className="w-14 shrink-0 text-end font-medium tabular-nums text-fg">{r.value ?? `${r.share}${suffix}`}</span>
          </div>
          <div className="h-1.5 rounded-full bg-sea-200/35">
            <div className="h-1.5 rounded-full bg-sea-500" style={{ width: `${Math.max(1.5, (r.share / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export type Column = { label: string; value: number; display?: string; tip?: React.ReactNode; accent?: boolean };

const FILL: Record<Tone, string> = { ok: "bg-ok", warn: "bg-warn", bad: "bg-bad", info: "bg-info", mark: "bg-mark", neutral: "bg-sea-300" };
export type Part = { key: string; label: string; value: number; tone: Tone };
/** Part-to-whole bar for status-like categories (risk lanes, outcomes), with a legend. */
export function StackBar({ parts, format }: { parts: Part[]; format?: (n: number) => string }) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);
  return (
    <div>
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full bg-sea-200/30">
        {parts.filter((p) => p.value > 0).map((p) => (
          <div key={p.key} title={`${p.label}: ${format ? format(p.value) : p.value} (${pct(p.value)}%)`} className={cx("h-full first:rounded-s-full last:rounded-e-full", FILL[p.tone])} style={{ width: `${(p.value / total) * 100}%` }}>
            <span className="sr-only">{p.label}</span>
          </div>
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {parts.map((p) => (
          <li key={p.key} className="flex min-w-0 items-center gap-2.5 text-[13px]">
            <span className={cx("size-2 shrink-0 rounded-full", FILL[p.tone])} />
            <span className="min-w-0 flex-1 truncate text-muted">{p.label}</span>
            <span className="font-medium tabular-nums text-fg">{format ? format(p.value) : p.value}</span>
            <span className="w-9 text-end text-[12px] tabular-nums text-faint">{pct(p.value)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
