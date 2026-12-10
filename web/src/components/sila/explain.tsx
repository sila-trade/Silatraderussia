"use client";
import { said } from "@/lib/sila/msg";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CircleHelp } from "lucide-react";
import { useT } from "../i18n-provider";
import { cx } from "../ui";
import { docHelp, INCOTERM_HELP, TERM, VALUE_NOTE, type Term } from "@/lib/sila/terms";
import { incotermOf } from "@/lib/sila/catalog";
import { incotermTitle } from "@/lib/sila/incoterm-words";
import type { Bi } from "@/lib/i18n";
import type { DocType, Shipment } from "@/lib/sila/types";

/**
 * A "?" beside a word someone may not know: a document's name, a term of the trade, a rule. It opens a short
 * explanation on demand and closes on a second press, Escape, or a press anywhere else. The panel sits above the page,
 * so a card that clips its content doesn't cut it off.
 */
export function Explain({ title, body, className }: { title: Bi; body: Bi[]; className?: string }) {
  const { L, lang } = useT();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState<{ top: number; left: number; width: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    if (!open || !btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 24);
    // under the "?", kept inside the screen on both sides
    const left = Math.max(12, Math.min(window.innerWidth - width - 12, r.left));
    setAt({ top: r.bottom + 6, left, width });
  }, [open, lang]);
  // too near the foot of the screen: above the "?" instead
  useLayoutEffect(() => {
    if (!open || !at || !panel.current || !btnRef.current) return;
    const h = panel.current.offsetHeight, r = btnRef.current.getBoundingClientRect();
    if (at.top + h > window.innerHeight - 12 && r.top - h - 6 >= 12) setAt({ ...at, top: r.top - h - 6 });
  }, [open, at]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!panel.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btnRef.current?.focus(); } };
    const close = () => setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); window.removeEventListener("scroll", close, true); window.removeEventListener("resize", close); };
  }, [open]);
  return (
    <>
      <button ref={btnRef} type="button" onClick={(e) => { e.stopPropagation(); e.preventDefault(); setOpen(!open); }} aria-expanded={open} aria-controls={id}
        aria-label={said(lang, "shell.whatIs", { title: { text: title } })}
        className={cx("relative inline-flex size-5 shrink-0 items-center max-sm:after:absolute max-sm:after:-inset-3 max-sm:after:content-[''] justify-center rounded-full align-middle text-faint transition hover:text-fg focus-visible:text-fg", open && "text-fg", className)}>
        <CircleHelp className="size-[15px]" strokeWidth={1.8} />
      </button>
      {open && at && createPortal(
        <div ref={panel} id={id} role="dialog" aria-label={L(title)} dir={"ltr"}
          style={{ position: "fixed", top: at.top, left: at.left, width: at.width }}
          className="z-[60] rounded-xl border border-line bg-white px-4 py-3 text-start shadow-float">
          <div className="text-[13px] font-semibold text-fg">{L(title)}</div>
          {body.map((x, i) => <p key={i} className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{L(x)}</p>)}
        </div>, document.body)}
    </>
  );
}

/** What a document is, where it shows up on a shipment, who provides it. */
export function DocHelp({ type, s, className }: { type: DocType; s?: Pick<Shipment, "mode" | "billKind" | "originals" | "forwarder">; className?: string }) {
  const h = docHelp(type, s);
  return h ? <Explain title={h.title} body={h.body} className={className} /> : null;
}

/** A term of the trade or of Sila's procedure. */
export function TermHelp({ term, className }: { term: Term; className?: string }) {
  return <Explain title={TERM[term].title} body={[TERM[term].body]} className={className} />;
}

/** The Incoterms rule a file or an invoice states, and how customs values the goods under it. */
export function IncotermHelp({ terms, className }: { terms?: string; className?: string }) {
  const rule = incotermOf(terms).rule;
  if (!rule || !INCOTERM_HELP[rule]) return null;
  return <Explain title={incotermTitle(rule)} body={[INCOTERM_HELP[rule], VALUE_NOTE]} className={className} />;
}
