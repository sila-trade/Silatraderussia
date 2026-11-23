import type { Bi } from "../i18n";
import { SANCTION_LIST } from "./kyb";
import type { SanctionList } from "./types";

/** A check of the server's own running (server/src/ops/status.ts), by its name ("outbox:mail") in words: the admin's
 * monitoring page and its alerts. */
export function checkLabel(n: string): Bi {
  const [kind, what] = n.split(":");
  if (kind === "sanctions" && what in SANCTION_LIST) return SANCTION_LIST[what as SanctionList];
  if (kind === "regulation") return what === "review" ? { en: "Regulation changes to review", ar: "تغييرات نظامية للمراجعة", ru: "Изменения нормативных актов на рассмотрение" } : { en: "Regulation watcher", ar: "مراقب الأنظمة", ru: "Мониторинг нормативных актов" };
  const known: Record<string, [string, string, string]> = {
    "outbox:mail": ["E-mail", "البريد الإلكتروني", "Электронная почта"], "outbox:read": ["Reading uploads", "قراءة الملفات المرفوعة", "Чтение загрузок"], "outbox:ebl": ["eBL transfers", "نقل سندات الشحن الإلكترونية", "Передачи электронных коносаментов"], "outbox:account": ["Account e-mails", "رسائل الحسابات", "Письма учетных записей"],
    "ledger:batches": ["Ledger batches", "دفعات السجل", "Пакеты реестра"], "ledger:anchors": ["Anchoring on the chain", "التثبيت على السلسلة", "Закрепление в блокчейне"],
    benchmarks: ["Valuation benchmarks (UN Comtrade)", "مراجع القيمة (كومتريد)", "Ценовые ориентиры (UN Comtrade)"], "reference:tariff": ["The EAEU's tariff (TN VED)", "التعريفة الجمركية للاتحاد", "Тариф ТН ВЭД ЕАЭС"], "reference:country-risk": ["Country risk (FATF lists)", "مخاطر الدول (قوائم مجموعة العمل المالي)", "Страновой риск (списки ФАТФ)"], "reference:fx": ["Exchange rates (Bank of Russia)", "أسعار الصرف (بنك روسيا)", "Курсы валют (Банк России)"], "reference:rules": ["Document rules", "قواعد المستندات", "Правила документов"],
    "registry:lei": ["LEI register watch", "مراقبة سجل LEI", "Мониторинг реестра LEI"], diligence: ["Due diligence", "العناية الواجبة", "Проверка контрагентов"], verification: ["Company verification", "توثيق الشركات", "Проверка компаний"], storage: ["Storage", "التخزين", "Хранилище"],
  };
  const k = known[n];
  return k ? { en: k[0], ar: k[1], ru: k[2] } : { en: n, ar: n };
}
