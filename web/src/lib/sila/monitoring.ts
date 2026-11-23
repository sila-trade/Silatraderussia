import type { Bi } from "../i18n";
import { SANCTION_LIST } from "./kyb";
import type { SanctionList } from "./types";

/** A check of the server's own running (server/src/ops/status.ts), by its name ("outbox:mail") in words: the admin's
 * monitoring page and its alerts. */
export function checkLabel(n: string): Bi {
  const [kind, what] = n.split(":");
  if (kind === "sanctions" && what in SANCTION_LIST) return SANCTION_LIST[what as SanctionList];
  if (kind === "regulation") return what === "review" ? { en: "Regulation changes to review", ar: "تغييرات نظامية للمراجعة", ru: "Изменения нормативных актов на рассмотрение" } : { en: "Regulation watcher", ar: "مراقب الأنظمة", ru: "Мониторинг нормативных актов" };
  const known: Record<string, [string, string]> = {
    "outbox:mail": ["E-mail", "البريد الإلكتروني"], "outbox:read": ["Reading uploads", "قراءة الملفات المرفوعة"], "outbox:ebl": ["eBL transfers", "نقل سندات الشحن الإلكترونية"], "outbox:account": ["Account e-mails", "رسائل الحسابات"],
    "ledger:batches": ["Ledger batches", "دفعات السجل"], "ledger:anchors": ["Anchoring on the chain", "التثبيت على السلسلة"],
    benchmarks: ["Valuation benchmarks (UN Comtrade)", "مراجع القيمة (كومتريد)"], "reference:tariff": ["Kuwait's tariff", "التعريفة الجمركية الكويتية"], "reference:country-risk": ["Country risk (FATF lists)", "مخاطر الدول (قوائم مجموعة العمل المالي)"], "reference:fx": ["Exchange rates (Bank of Russia)", "أسعار الصرف (بنك روسيا)"], "reference:rules": ["Document rules", "قواعد المستندات"],
    "registry:lei": ["LEI register watch", "مراقبة سجل LEI"], diligence: ["Due diligence", "العناية الواجبة"], verification: ["Company verification", "توثيق الشركات"], storage: ["Storage", "التخزين"],
  };
  const k = known[n];
  return k ? { en: k[0], ar: k[1] } : { en: n, ar: n };
}
