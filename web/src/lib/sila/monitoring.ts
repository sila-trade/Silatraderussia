import type { Bi } from "../i18n";
import { SANCTION_LIST } from "./kyb";
import type { SanctionList } from "./types";

/** The monitoring line a check is part of: the regulation watcher keeps a check per source, and they are one line in
 * the admin's alerts and on the overview, never one per source (the A–Z run, 7 December: 275 sources told at once and
 * counted as 275 of Sila's jobs behind). */
export const lineOf = (name: string) => (name.startsWith("regulation:") && name !== "regulation:review" ? "regulation:sources" : name);
/** The monitoring lines with a check behind, each once, in the checks' order. */
export const linesBehind = (checks: { name: string; ok: boolean }[]) => [...new Set(checks.filter((c) => !c.ok).map((c) => lineOf(c.name)))];

/** A check of the server's own running (server/src/ops/status.ts), by its name ("outbox:mail") in words: the admin's
 * monitoring page and its alerts. */
export function checkLabel(n: string): Bi {
  const [kind, what] = n.split(":");
  if (kind === "sanctions" && what in SANCTION_LIST) return SANCTION_LIST[what as SanctionList];
  if (kind === "regulation") return what === "review" ? { en: "Regulation changes to review", ru: "Изменения нормативных актов на рассмотрение" } : { en: "Regulation watcher", ru: "Мониторинг нормативных актов" };
  const known: Record<string, [string, string]> = {
    "outbox:mail": ["E-mail", "Электронная почта"], "outbox:read": ["Reading uploads", "Чтение загрузок"], "outbox:ebl": ["eBL transfers", "Передачи электронных коносаментов"], "outbox:account": ["Account e-mails", "Письма учетных записей"],
    "ledger:batches": ["Ledger batches", "Пакеты реестра"], "ledger:anchors": ["Anchoring on the chain", "Закрепление в блокчейне"],
    benchmarks: ["Valuation benchmarks (UN Comtrade)", "Ценовые ориентиры (UN Comtrade)"], "reference:tariff": ["The EAEU's tariff (TN VED)", "Тариф ТН ВЭД ЕАЭС"], "reference:country-risk": ["Country risk (FATF lists)", "Страновой риск (списки ФАТФ)"], "reference:fx": ["Exchange rates (Bank of Russia)", "Курсы валют (Банк России)"], "reference:rules": ["Document rules", "Правила документов"],
    "registry:lei": ["LEI register watch", "Мониторинг реестра LEI"], diligence: ["Due diligence", "Проверка контрагентов"], verification: ["Company verification", "Проверка компаний"], storage: ["Storage", "Хранилище"], retention: ["Retention of closed files", "Срок хранения закрытых досье"],
  };
  const k = known[n];
  return k ? { en: k[0], ru: k[1] } : { en: n };
}
