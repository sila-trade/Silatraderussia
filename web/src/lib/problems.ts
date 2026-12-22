import type { Bi } from "./i18n";

// What the screen should show when a change didn't go through: a step the rules refused (with the reason, in both
// languages), the server's answer, or the connection lost. One banner shows it on every page (components/live.tsx).

export const PROBLEM = "sila-problem";

export function reportProblem(detail: string | Bi) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<string | Bi>(PROBLEM, { detail }));
}

// A change the rules let through clears what an earlier one was refused: the refusal belongs to that attempt, never to
// the page after it (audit R2-27: «Не выполнено: Укажите ИНН…» stayed on the new client's page).
export const PROBLEM_CLEARED = "sila-problem-cleared";

export function clearProblem() {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(PROBLEM_CLEARED));
}
