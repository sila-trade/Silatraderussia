import type { Bi } from "../i18n";

// What a reply from Sila's API says, read the same way for every call (api.ts).

export class ApiError extends Error {
  /** `reason`: why the rules refused a command, in both languages (the server's 409) */
  constructor(public status: number, public code: string, message?: string, public reason?: Bi) { super(message ?? code); }
}

/** A reply's data, or the ApiError it is. A reply that isn't Sila's JSON is a proxy's page, such as the host's 502: it
 * reads as "unavailable" (the person is told Sila didn't answer), and its page is never the message (RA-153). */
export function readReply(status: number, ok: boolean, statusText: string, text: string): unknown {
  const data = text ? (() => { try { return JSON.parse(text); } catch { return { error: "unavailable" }; } })() : null;
  if (!ok) throw new ApiError(status, data?.error ?? "error", data?.message ?? data?.error ?? statusText, data?.reason?.en ? data.reason : undefined);
  return data;
}
