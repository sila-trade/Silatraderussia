"use client";

// A new shipment being opened is kept in this browser, per company, until it is opened or started over: leaving the
// form (to invite the broker, say) and coming back carries on where it was.

const key = (org: string) => `sila.new-shipment.${org}`;

export function loadDraft<T>(org: string): { f: T; step: number } | null {
  try {
    const v = localStorage.getItem(key(org));
    return v ? (JSON.parse(v) as { f: T; step: number }) : null;
  } catch { return null; }
}
export function saveDraft<T>(org: string, d: { f: T; step: number }) {
  try { localStorage.setItem(key(org), JSON.stringify(d)); } catch { /* private window: the form still works */ }
}
export function clearDraft(org: string) {
  try { localStorage.removeItem(key(org)); localStorage.removeItem(`${key(org)}.key`); } catch { /* nothing kept */ }
}
/**
 * The key the draft's file opens with (core/execute.ts): kept with the draft, so every tab holding it sends the same one
 * and a second "open" answers with the file the first opened (LB-18). `fresh`: a new one, after an open that failed (the
 * server answers a key it refused with its refusal again).
 */
export function draftKey(org: string, fresh = false): string {
  const k = `${key(org)}.key`, made = `draft-${crypto.randomUUID()}`;
  try {
    const v = fresh ? null : localStorage.getItem(k);
    if (v) return v;
    localStorage.setItem(k, made);
  } catch { /* private window: this tab's own key */ }
  return made;
}
export const hasDraft = (org: string) => loadDraft(org) !== null;
/** Every draft this browser keeps, gone at sign-out: the next person at a shared computer finds nothing of them. */
export function clearAllDrafts() {
  try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k?.startsWith("sila.new-shipment.")) localStorage.removeItem(k); } } catch { /* nothing kept */ }
}
