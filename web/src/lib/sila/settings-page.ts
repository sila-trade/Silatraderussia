import { msg, fragment } from "./msg";
import type { Bi } from "../i18n";
import { COMPANY_NUMBER, COUNTRY, DOC, PROFILE } from "./catalog";
import { isHome } from "./home";
import { turnedDown } from "./kyb";
import type { Org, State } from "./types";

// A trading company's own page (trade/settings), as data: which of its details show, each with its label, and where it
// stands with Sila. The page lays them out, each detail with the paper that changes it, and decides nothing.

const b = (en: string, ru?: string): Bi => ({ en, ru });

export type CompanyRow = { key: "name" | "country" | "address" | "profile" | "cr" | "customs" | "industry" | "contact" | "platform"; label: Bi; value?: Bi };

/** The company's details as its page shows them; `platform`: the eBL platform it is reached on, where it has one; `st`: its
 * verifications, so a company Sila's reviewer turned down reads so, not "pending" (kyb.ts turnedDown; audit RA2). */
export function settingsPage(o: Org, platform?: string, st?: Pick<State, "verifications">) {
  const home = o.kind === "trading" && isHome(o.country);
  const rows: CompanyRow[] = [
    { key: "name", label: b("Legal name", "Полное наименование"), value: o.name },
    { key: "country", label: b("Country", "Страна"), value: COUNTRY[o.country] ?? b(o.country) },
    { key: "address", label: b("Address", "Адрес"), value: o.city },
    { key: "profile", label: b("Profile", "Профиль"), value: o.profile ? PROFILE[o.profile] : b("—") },
    ...(o.ids.cr ? [{ key: "cr" as const, label: COMPANY_NUMBER.cr }] : []),
    // the number its declarations name it by (its ИНН, ДТ graphs 8 and 14)
    ...(home ? [{ key: "customs" as const, label: COMPANY_NUMBER.customsCode }] : []),
    // process equipment exempt from import VAT: Minpromtorg's conclusion, each shipment's exemption drawn on it
    ...(home && o.profile !== "forwarder" ? [{ key: "industry" as const, label: b("VAT exemption for process equipment (Minpromtorg)", "Освобождение от НДС: технологическое оборудование") }] : []),
    { key: "contact", label: b("Contact", "Контакты") },
    // what a shipper or a bank on another eBL platform sends this company's eBLs to (DCSA PINT)
    ...(platform && o.kind === "trading" && o.verified === "verified" ? [{ key: "platform" as const, label: b("eBL platform and party code", "Платформа электронных коносаментов и код стороны"), value: fragment(msg("settingsPage.settingsPage.1", { platform: { code: `${platform}` }, id: { code: `${o.id}` } })) }] : []),
  ];
  return {
    title: b("Company and team", "Компания и команда"),
    sub: b("Each detail is updated with the paper that shows it, and Sila checks it.", "Все сведения обновляются вместе с подтверждающими их документами, и Sila их проверяет."),
    verified: o.verified === "verified", status: o.verified === "verified" ? b("Verified", "Проверена") : st && turnedDown(st, o) ? b("Verification not approved", "Проверка не пройдена") : b("Pending", "На проверке"),
    rows,
  };
}
