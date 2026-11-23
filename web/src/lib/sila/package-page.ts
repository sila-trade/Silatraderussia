import { ruOf } from "../i18n";
import { msg, fragment, edged } from "./msg";
import type { Bi } from "../i18n";
import { fmtDate } from "../format";
import { COUNTRY, MODE, POSTS } from "./catalog";
import { filingChecks, filingDocs, filingLeftOut, reportIdOf } from "./filing";
import type { Org, Shipment, State } from "./types";
import { declarationOf } from "./engine";

// The filing package (broker/package), as data: the check report's facts and cross-checks, what it leaves out, and the
// documents attached. The page prints it with the declaration's values and items, and decides nothing.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** How a cross-check reads on the report. */
export const CHECK_STATE: Record<"pass" | "fail" | "warn" | "pending", Bi> = {
  pass: b("Matches", "مطابق", "Совпадает"), fail: b("Mismatch", "غير مطابق", "Расхождение"), warn: b("To review", "للمراجعة", "К проверке"), pending: b("Waiting", "قيد الانتظار", "Ожидается"),
};

export function packagePage(st: State, s: Shipment, broker: Org) {
  const d = declarationOf(s), imp = st.orgs[s.importer];
  const who = (p?: string) => (p ? st.people[p]?.name ?? b("—", "—") : b("—", "—"));
  const at = (iso?: string) => (iso ? b(` · ${fmtDate(iso, "en", true)}`, ` · ${fmtDate(iso, "ar", true)}`, ` · ${fmtDate(iso, "ru", true)}`) : b("", ""));
  const join = (...xs: Bi[]): Bi => b(xs.map((x) => x.en).join(""), xs.map((x) => x.ar).join(""), xs.map((x) => ruOf(x)).join(""));
  const cr = imp.ids.cr ? (/^CR\b/i.test(imp.ids.cr) ? imp.ids.cr : `CR ${imp.ids.cr}`) : "";
  return {
    data: { reportId: reportIdOf(s), docs: filingDocs(st, s), approved: !!d.approvedBy },
    facts: [
      { label: b("Shipment file", "ملف الشحنة", "Досье поставки"), value: b(s.id, s.id) },
      { label: b("Importer", "المستورد", "Импортер"), value: join(imp.name, cr ? edged(fragment(msg("packagePage.packagePage.1", { cr: { code: `${cr}` } })), " ", "") : b("", "")) },
      { label: b("Customs broker", "المخلّص الجمركي", "Таможенный представитель"), value: join(broker.name, broker.ids.brokerLicence ? edged(fragment(msg("packagePage.packagePage.1", { cr: { code: `${broker.ids.brokerLicence}` } })), " ", "") : b("", "")) },
      { label: b("Customs post", "المركز الجمركي", "Таможенный пост"), value: join(POSTS[s.post].name, b(" · ", " · "), MODE[s.mode]) },
      { label: b("Goods", "البضاعة", "Товары"), value: join(s.goods, b(" · ", " · "), COUNTRY[s.origin.country] ?? b(s.origin.country, s.origin.country)) },
      // (prepared and approved by the same licensed broker is one act: its approval, the owner's decision of 2 November)
      ...(d.approvedBy && d.preparedBy === d.approvedBy ? [] : [{ label: b("Prepared", "أُعدّ", "Подготовлено"), value: join(who(d.preparedBy), at(d.preparedAt)) }]),
      { label: b("Approved by the licensed broker", "اعتمده المخلّص المرخّص", "Утверждено таможенным представителем"), value: d.approvedBy ? join(who(d.approvedBy), at(d.approvedAt)) : b("Not yet approved", "لم يُعتمد بعد", "Еще не утверждено") },
    ],
    checks: filingChecks(st, s).map((c) => ({ data: { key: c.key, state: c.state }, label: c.label, detail: c.state !== "pass" ? c.detail : undefined, state: CHECK_STATE[c.state] })),
    // what the report leaves out: a check not passed on a document this package doesn't carry
    leftOut: filingLeftOut(st, s).map((c) => ({ data: { state: c.state }, label: c.label, docs: c.docs, state: CHECK_STATE[c.state] })),
  };
}
export type PackagePage = ReturnType<typeof packagePage>;
