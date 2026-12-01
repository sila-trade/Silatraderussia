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

const b = (en: string, ru?: string): Bi => ({ en, ru });

/** How a cross-check reads on the report. */
export const CHECK_STATE: Record<"pass" | "fail" | "warn" | "pending", Bi> = {
  pass: b("Matches", "Совпадает"), fail: b("Mismatch", "Расхождение"), warn: b("To review", "К проверке"), pending: b("Waiting", "Ожидается"),
};

export function packagePage(st: State, s: Shipment, broker: Org) {
  const d = declarationOf(s), imp = st.orgs[s.importer];
  const who = (p?: string) => (p ? st.people[p]?.name ?? b("—") : b("—"));
  const at = (iso?: string) => (iso ? b(` · ${fmtDate(iso, "en", true)}`, ` · ${fmtDate(iso, "ru", true)}`) : b(""));
  const join = (...xs: Bi[]): Bi => b(xs.map((x) => x.en).join(""), xs.map((x) => ruOf(x)).join(""));
  // the importer's state registration number, as the ЕГРЮЛ gives it
  const ogrn = imp.ids.cr?.replace(/^(CR|ОГРН|OGRN)\s*/i, "").trim() ?? "";
  return {
    data: { reportId: reportIdOf(s), docs: filingDocs(st, s), approved: !!d.approvedBy },
    facts: [
      { label: b("Shipment file", "Досье поставки"), value: b(s.id) },
      { label: b("Importer", "Импортер"), value: join(imp.name, ogrn ? edged(fragment(msg("packagePage.ogrn", { no: { code: ogrn } })), " ", "") : b("")) },
      { label: b("Customs broker", "Таможенный представитель"), value: join(broker.name, broker.ids.brokerLicence ? edged(fragment(msg("packagePage.packagePage.1", { cr: { code: `${broker.ids.brokerLicence}` } })), " ", "") : b("")) },
      { label: b("Customs post", "Таможенный пост"), value: join(POSTS[s.post].customs, b(" · "), MODE[s.mode]) },
      { label: b("Goods", "Товары"), value: join(s.goods, b(" · "), COUNTRY[s.origin.country] ?? b(s.origin.country)) },
      // (prepared and approved by the same authorised signatory is one act: its approval, the owner's decision of 2 November)
      ...(d.approvedBy && d.preparedBy === d.approvedBy ? [] : [{ label: b("Prepared", "Подготовлена"), value: join(who(d.preparedBy), at(d.preparedAt)) }]),
      { label: b("Approved by the authorised signatory", "Подписана уполномоченным лицом"), value: d.approvedBy ? join(who(d.approvedBy), at(d.approvedAt)) : b("Not yet approved", "Еще не подписана") },
    ],
    checks: filingChecks(st, s).map((c) => ({ data: { key: c.key, state: c.state }, label: c.label, detail: c.state !== "pass" ? c.detail : undefined, state: CHECK_STATE[c.state] })),
    // what the report leaves out: a check not passed on a document this package doesn't carry
    leftOut: filingLeftOut(st, s).map((c) => ({ data: { state: c.state }, label: c.label, docs: c.docs, state: CHECK_STATE[c.state] })),
  };
}
export type PackagePage = ReturnType<typeof packagePage>;
