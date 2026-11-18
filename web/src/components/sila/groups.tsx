"use client";
import { ChevronRight } from "lucide-react";

// A long list sorted into its categories, opened one at a time (the library's circulars, instruments and requirements):
// the categories with how many each holds, then one category's rows, with the way back.

/** The categories: each its name, what it holds in a line where that helps, and how many. */
export function GroupList<K extends string>({ groups, onOpen, label }: { groups: { key: K; name: React.ReactNode; sub?: React.ReactNode; count: number }[]; onOpen: (k: K) => void; label?: string }) {
  return (
    <ul className="divide-y divide-line" aria-label={label}>
      {groups.map((g) => (
        <li key={g.key}>
          <button type="button" onClick={() => onOpen(g.key)} className="flex w-full items-start gap-2.5 px-5 py-3 text-start text-[13px] hover:bg-ice-100/60">
            <span className="min-w-0 flex-1"><span className="text-fg">{g.name}</span>{g.sub ? <span className="block text-[12px] text-muted">{g.sub}</span> : null}</span>
            <span className="shrink-0 tabular-nums text-[12.5px] text-muted">{g.count}</span>
            <ChevronRight className="mt-0.5 size-4 shrink-0 text-faint rtl:-scale-x-100" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** An open category's heading: the way back to them all, then the category and how many it holds. */
export function GroupBack({ all, here, count, onBack }: { all: React.ReactNode; here: React.ReactNode; count: number; onBack: () => void }) {
  return (
    <div className="border-b border-line px-5 pb-3 pt-4">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-[12.5px] text-accent-text hover:underline">
        <ChevronRight className="size-3.5 rotate-180 rtl:rotate-0" />{all}
      </button>
      <h2 className="mt-1 text-[15px] font-semibold text-fg">{here} <span className="ms-1 font-normal tabular-nums text-muted">{count}</span></h2>
    </div>
  );
}
