"use client";
import { Search } from "lucide-react";

/** A list's search box; its placeholder says what the list is searched by. */
export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (q: string) => void; placeholder: string }) {
  return (
    <div className="relative max-w-xl">
      <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-faint" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="w-full rounded-xl border border-line bg-surface py-2.5 pe-3 ps-10 text-[13px] outline-none placeholder:text-faint focus:border-sea-400" />
    </div>
  );
}

/** Whether a row holds what was searched in any of its texts (any case; an empty search finds every row). */
export function found(q: string, ...texts: (string | null | undefined | false)[]) {
  const k = q.trim().toLowerCase();
  return !k || texts.some((t) => typeof t === "string" && t.toLowerCase().includes(k));
}
