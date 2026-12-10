"use client";
import { useState } from "react";
import { Lightbulb, X } from "lucide-react";
import { api } from "@/lib/live/api";
import { LIVE } from "@/lib/mode";
import { useT } from "../i18n-provider";
import { btn, cx, field } from "../ui";
import { L_SUGGESTIONS_UI } from "@/lib/sila/library-ui";
import { useSay } from "@/components/sila/bits";

// Suggestions (the owner's ask, 29 October): a small button in the corner of every working screen, a person's seat or a
// company's request link. What is wrong, unclear or missing goes to Sila's admin with the page it was sent from
// (routes/suggestions.ts), instead of an e-mail or a message elsewhere.

export function Suggestions() {
  const say = useSay();
  const { lang } = useT();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [state, setState] = useState<"" | "sending" | "sent" | "failed">("");
  if (!LIVE) return null;
  const send = async () => {
    const t = text.trim();
    if (!t) return;
    setState("sending");
    try {
      await api("POST", "/api/suggestions", { text: t, page: `${window.location.pathname}${window.location.search}${window.location.hash}`, lang });
      setText(""); setState("sent");
    } catch { setState("failed"); }
  };
  const close = () => { setOpen(false); if (state !== "sending") setState(""); };
  return (
    <div className="fixed bottom-5 end-5 z-40 flex max-sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex-col items-end gap-3 print:hidden">
      {open && (
        <div role="dialog" aria-labelledby="suggest-title" className="rise w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-line bg-surface-solid p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <h2 id="suggest-title" className="flex items-center gap-2 text-[14.5px] font-semibold text-fg"><span className="grid size-7 place-items-center rounded-full bg-accent-soft"><Lightbulb className="size-4 text-accent-text" /></span>{say(L_SUGGESTIONS_UI.suggestions)}</h2>
            <button onClick={close} className="-me-1 -mt-1 rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg" aria-label={say(L_SUGGESTIONS_UI.close)}><X className="size-4" /></button>
          </div>
          {state === "sent" ? (
            <div className="mt-2 text-[13px]">
              <p className="text-fg">{say(L_SUGGESTIONS_UI.sentToSilaSTeam)}</p>
              <button onClick={() => setState("")} className="mt-2 font-medium text-accent-text">{say(L_SUGGESTIONS_UI.writeAnother)}</button>
            </div>
          ) : (
            <>
              <p className="mt-1 text-[12.5px] text-muted">{say(L_SUGGESTIONS_UI.somethingWrongUnclearOrMissing)}</p>
              <textarea aria-label={say(L_SUGGESTIONS_UI.yourSuggestion)} rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} dir={"ltr"} className={cx(field, "mt-3 resize-y")} />
              {state === "failed" && <p className="mt-1 text-[12.5px] text-bad">{say(L_SUGGESTIONS_UI.itDidnTGoTry)}</p>}
              <div className="mt-3 flex justify-end">
                <button disabled={!text.trim() || state === "sending"} onClick={send} className={cx(btn.primary, "px-3 py-1.5")}>{say(L_SUGGESTIONS_UI.send)}</button>
              </div>
            </>
          )}
        </div>
      )}
      {/* clear enough to be seen while working: a labelled pill in Sila's navy, on a phone too */}
      <button onClick={() => (open ? close() : setOpen(true))} aria-expanded={open}
        className="group flex h-11 items-center gap-2.5 rounded-full bg-gradient-to-br from-accent to-sea-600 ps-1.5 pe-5 text-[14px] font-semibold text-white shadow-[0_2px_4px_rgb(6_18_42/0.18),0_12px_32px_-10px_rgb(14_42_79/0.6)] ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgb(6_18_42/0.2),0_16px_36px_-10px_rgb(14_42_79/0.7)] focus-visible:outline-2 focus-visible:outline-offset-2">
        <span className="grid size-8 place-items-center rounded-full bg-white/15"><Lightbulb className="size-[18px] text-sea-200 transition group-hover:text-white" strokeWidth={2} /></span>
        {say(L_SUGGESTIONS_UI.suggestions)}
      </button>
    </div>
  );
}
