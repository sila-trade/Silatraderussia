import type { Bi } from "../i18n";
import { SANCTION_LIST } from "./kyb";
import type { SanctionList } from "./types";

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
    "registry:lei": ["LEI register watch", "Мониторинг реестра LEI"], diligence: ["Due diligence", "Проверка контрагентов"], verification: ["Company verification", "Проверка компаний"], storage: ["Storage", "Хранилище"],
  };
  const k = known[n];
  return k ? { en: k[0], ru: k[1] } : { en: n };
}
