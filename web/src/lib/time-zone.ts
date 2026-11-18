import { setViewZone } from "./format";

/**
 * The time zone this viewer reads clock times in (the owner, 3 November): the one it chose on its account page, kept in
 * this browser, else its device's. A display choice only: dates and deadlines stay Kuwait's days (format.ts).
 */
const KEY = "sila.timeZone";
export function chosenZone(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}
export function deviceZone(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; }
}
export function applyZone() {
  if (typeof window !== "undefined") setViewZone(chosenZone() || deviceZone());
}
export function chooseZone(z: string | null) {
  try { if (z) localStorage.setItem(KEY, z); else localStorage.removeItem(KEY); } catch { /* the device's zone stays */ }
  applyZone();
}
/** Every zone the browser knows, for the choice (empty where it lists none). */
export function allZones(): string[] {
  try { return (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? []; } catch { return []; }
}
