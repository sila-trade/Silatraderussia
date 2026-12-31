"use client";
import { said } from "@/lib/sila/msg";
import { useEffect, useState, useSyncExternalStore } from "react";
import { CircleAlert, LoaderCircle, X } from "lucide-react";
import { LIVE } from "@/lib/mode";
import { ensureState, stateReady, subscribeReady } from "@/lib/live/state";
import { ApiError, setLink } from "@/lib/live/api";
import { reloadOnNewBuild } from "@/lib/live/fresh";
import { PROBLEM, PROBLEM_CLEARED } from "@/lib/problems";
import type { Bi } from "@/lib/i18n";
import { useT } from "./i18n-provider";

/** Live mode: the viewer's slice has arrived from the server (always true in the demo). */
export function useLiveReady() {
  return useSyncExternalStore(LIVE ? subscribeReady : noop, () => !LIVE || stateReady(), () => !LIVE);
}
const noop = () => () => {};

/** How long a page waits for Sila before it says so (the owner, c23: never a loading that runs for ever). */
export const NO_ANSWER_MS = 15_000;

/** While the slice loads; after NO_ANSWER_MS without it, the error and «Повторить». */
export function Loading() {
  const { lang } = useT();
  const [late, setLate] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLate(true), NO_ANSWER_MS); return () => clearTimeout(t); }, []);
  return (
    <div className="grid min-h-screen place-items-center bg-ice text-muted">
      {late
        ? <div role="alert" className="flex flex-col items-center gap-3 text-[13px]">
            <span className="inline-flex items-center gap-2 text-fg"><CircleAlert className="size-4 text-bad" />{said(lang, "shell.noAnswer")}</span>
            <button onClick={() => window.location.reload()} className="rounded-lg border border-line-strong bg-white px-3 py-1.5 font-medium text-fg hover:bg-ice-50">{said(lang, "shell.retry")}</button>
          </div>
        : <span className="inline-flex items-center gap-2 text-[13px]"><LoaderCircle className="size-4 animate-spin" />{said(lang, "shell.loading")}</span>}
    </div>
  );
}

/** A change that didn't go through, and why (a step the rules refused, the connection lost), shown until dismissed. */
export function LiveErrors() {
  const [problem, setProblem] = useState<string | Bi | null>(null);
  const { lang } = useT();
  useEffect(() => {
    if (LIVE) reloadOnNewBuild();
    const on = (e: Event) => setProblem((e as CustomEvent<string | Bi>).detail);
    const off = () => setProblem(null);
    window.addEventListener(PROBLEM, on);
    window.addEventListener(PROBLEM_CLEARED, off);
    return () => { window.removeEventListener(PROBLEM, on); window.removeEventListener(PROBLEM_CLEARED, off); };
  }, []);
  if (!problem) return null;
  const msg = typeof problem === "string" ? problem : problem[lang];
  return (
    <div role="alert" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-[560px] items-start gap-3 rounded-xl border border-bad/30 bg-white px-4 py-3 text-[13px] shadow-2xl">
      <CircleAlert className="mt-0.5 size-4 shrink-0 text-bad" />
      <span className="min-w-0 flex-1">{said(lang, "shell.notDone") + " "}{msg}</span>
      <button onClick={() => setProblem(null)} aria-label={said(lang, "shell.close")} className="text-faint hover:text-fg"><X className="size-4" /></button>
    </div>
  );
}

/** Live mode on a request link's page: the link's one file, loaded as that party. True once it is here. `null`: a seat's
 * own view, no link; an empty code is a link opened without it, said not valid at once rather than loading for ever (PS-08). */
export function useLinkState(token: string | null) {
  const ready = useLiveReady();
  // why the link opened nothing: the server's code (a link that ended, a cancelled shipment), or "failed"
  const [failed, setFailed] = useState<string | false>(false);
  // (and what the server said of it, where it says more than its code: a cancelled file's who, when and why)
  const [why, setWhy] = useState<Bi | undefined>(undefined);
  useEffect(() => {
    if (!LIVE || !token) return;
    setLink(token);
    void ensureState().catch((e: unknown) => { setFailed(e instanceof ApiError ? e.code : "failed"); setWhy(e instanceof ApiError ? e.reason : undefined); });
  }, [token]);
  // (a link opened without its code: not valid, said at once)
  return { ready: !LIVE || ready, failed: LIVE && token === "" ? "not_found" : failed, why };
}
