"use client";
import { Check, ChevronDown, Languages } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { SiteLang } from "@/lib/i18n";
import { useT } from "./i18n-provider";
import { cx } from "./ui";

/** each language named in itself; Russian is offered on the public site's own pages only */
const LANGS: { id: SiteLang; name: string; short: string; label: string }[] = [
  { id: "en", name: "English", short: "EN", label: "Language" },
  { id: "ar", name: "العربية", short: "عربي", label: "اللغة" },
  { id: "ru", name: "Русский", short: "RU", label: "Язык" },
];

/**
 * The language menu: the language in use, and a press opens the list to choose another. `site`: a public site page,
 * where Russian is offered too; on the platform the choice is English or Arabic (Russian chosen on the site reads as
 * English there). `up`: opens above it (at a page's foot); `align`: the side of the button the list lines up with;
 * `wrap`: where it sits in its row (the button's own look is `className`).
 */
export function LangToggle({ className, wrap, site = false, up = false, align = "end" }: { className?: string; wrap?: string; site?: boolean; up?: boolean; align?: "start" | "end" }) {
  const { lang, site: chosen, setLang } = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const now = site ? chosen : lang;
  const cur = LANGS.find((l) => l.id === now) ?? LANGS[0];
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={ref} className={cx("relative", wrap)}>
      <button type="button" onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-expanded={open} aria-label={`${cur.label}: ${cur.name}`}
        className={cx("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm hover:bg-black/5", className)}>
        <Languages className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
        <span lang={cur.id} className="sm:hidden">{cur.short}</span>
        <span lang={cur.id} className="max-sm:hidden">{cur.name}</span>
        <ChevronDown className={cx("size-3.5 shrink-0 opacity-60 transition", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul role="listbox" aria-label={cur.label}
          className={cx("absolute z-[60] min-w-40 rounded-xl border border-line bg-white p-1 text-fg shadow-float", up ? "bottom-full mb-1" : "top-full mt-1", align === "end" ? "end-0" : "start-0")}>
          {LANGS.filter((l) => site || l.id !== "ru").map((l) => (
            <li key={l.id} role="option" aria-selected={l.id === now}>
              <button type="button" lang={l.id} onClick={() => { setLang(l.id); setOpen(false); }}
                className={cx("flex w-full items-center justify-between gap-4 rounded-lg px-3 py-2 text-start text-sm hover:bg-ice-50", l.id === now && "font-semibold")}>
                <span>{l.name}</span>{l.id === now && <Check className="size-4 shrink-0 text-sea-600" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
