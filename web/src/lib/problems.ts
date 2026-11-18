import type { Bi } from "./i18n";

// What the screen should show when a change didn't go through: a step the rules refused (with the reason, in both
// languages), the server's answer, or the connection lost. One banner shows it on every page (components/live.tsx).

export const PROBLEM = "sila-problem";

export function reportProblem(detail: string | Bi) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<string | Bi>(PROBLEM, { detail }));
}
