"use client";
import { useMemo, useSyncExternalStore } from "react";
import type { Bi } from "../i18n";
import type { Ws } from "../sila/types";

// Sila's admin viewing a customs or agency desk as one of its officers: read-only, for this tab only. Every request
// says whose desk (`x-sila-preview`); the server builds that officer's view, refuses any change and puts the viewing on
// the audit (server/src/http/caller.ts).

export type Preview = { person: string; name: Bi; org: string; orgName: Bi; ws: Ws; post: string | null };
const KEY = "sila_preview";

export function preview(): Preview | null {
  if (typeof window === "undefined") return null;
  try { const v = sessionStorage.getItem(KEY); return v ? (JSON.parse(v) as Preview) : null; } catch { return null; }
}

/** Open a desk as its officer: the whole app loads again as theirs. */
export function startPreview(p: Preview) {
  try { sessionStorage.setItem(KEY, JSON.stringify(p)); } catch { return; }
  location.assign(p.ws === "customs" ? "/customs/" : "/agency/");
}

/** Forget the desk (signing out). */
export function clearPreview() { try { sessionStorage.removeItem(KEY); } catch { /* nothing kept */ } }

/** Back to Sila's own workspace. */
export function endPreview() {
  try { sessionStorage.removeItem(KEY); } catch { /* nothing kept */ }
  // (a full load, so nothing fetched for the desk that was open stays in memory)
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  location.assign("/admin/");
}

/** The header every request carries while a desk is open. */
export const previewHeaders = (): Record<string, string> => { const p = preview(); return p ? { "x-sila-preview": p.person } : {}; };

const raw = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
const still = () => () => {};
/** The desk being viewed, for a screen (none while the page is first drawn on the server). */
export function usePreview(): Preview | null {
  const v = useSyncExternalStore(still, raw, () => null);
  return useMemo(() => { try { return v ? (JSON.parse(v) as Preview) : null; } catch { return null; } }, [v]);
}
