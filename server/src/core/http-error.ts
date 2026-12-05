import type { Bi } from "../../../web/src/lib/i18n";

/**
 * A request refused, with its status and code (and the reason in both languages, where the rules gave one). Its own
 * module, so what a command calls (hooks, mail) can refuse without importing the command's module back (QA AR-13).
 */
export class HttpError extends Error {
  /** `reason`: why the rules refused a command, in both languages (with `refused`, its code in the rules) */
  constructor(public status: number, public code: string, message?: string, public reason?: Bi, public refused?: string) { super(message ?? code); }
}
