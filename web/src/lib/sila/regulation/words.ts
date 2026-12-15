import { msg, renderBi, fragment } from "../msg";
import type { Bi } from "../../i18n";
import { COUNTRY } from "../catalog";

import { BODY_BY_CODE, bodyShort } from "../law";
import type { Trigger } from "./trigger";
import { listIn } from "../../i18n";

const b = (en: string, ru?: string): Bi => ({ en, ru });
const join = (xs: Bi[], en: string, ru = en): Bi => b(xs.map((x) => x.en).join(en), xs.map((x) => x.ru ?? x.en).join(ru));
const MODE: Record<string, Bi> = { sea: b("sea", "море"), air: b("air", "воздух"), land: b("land", "автотранспорт"), rail: b("rail", "железная дорога") };

/** The agencies a list of the FCS numbers names, by their short names. */
const agencies = (ns: number[]): Bi => join([...new Map(ns.map((n) => { const id = BODY_BY_CODE[n]; return [id ?? `${n}`, id ? bodyShort(id) : fragment(msg("regulation.agencies.1", { n: { code: `${n}` } }))] as const; })).values()], ", ");
const codes = (hs: readonly string[]): Bi => b(`codes ${listIn(hs.slice(0, 6), "en", { and: false })}${hs.length > 6 ? "…" : ""}`, `коды ${listIn(hs.slice(0, 6), "ru", { and: false })}${hs.length > 6 ? "…" : ""}`);

/** Countries named in a trigger, by their names (a choice: "or"). */
const countries = (cs: string[]) => ({ list: cs.map((c) => ({ text: COUNTRY[c] ?? b(c) })), join: "or" as const });

/** A trigger in words: what on a file brings the requirement in. */
export function triggerText(t: Trigger): Bi {
  if ("always" in t) return b("Every import", "Каждый ввоз");
  if ("agency" in t) return renderBi(msg("regulation.triggerText.1", { agencies: { text: agencies(t.agency) } }));
  if ("prohibited" in t) return b("Lines the tariff marks prohibited", "Позиции, ввоз которых запрещен");
  if ("decree" in t) return b("Lines the technical regulations ask a document of conformity for", "Позиции, для которых технические регламенты требуют документ об оценке соответствия");
  if ("listed" in t) return t.listed === "certificate" ? b("Lines a technical regulation's list names for a certificate of conformity, its products as the list names them", "Позиции, которые перечень технического регламента называет для сертификата соответствия, — названная в нем продукция")
    : b("Lines a technical regulation's list names for a declaration of conformity, its products as the list names them", "Позиции, которые перечень технического регламента называет для декларации о соответствии, — названная в нем продукция");
  if ("hs" in t) return codes(t.hs);
  if ("origin" in t) return t.origin === "developing" ? b("goods of a developing country using the EAEU's tariff preferences", "товары, происходящие из развивающейся страны — пользователя системы тарифных преференций ЕАЭС")
    : t.origin === "least" ? b("goods of a least developed country using the EAEU's tariff preferences", "товары, происходящие из наименее развитой страны — пользователя системы тарифных преференций ЕАЭС")
    : b("goods of a country outside the EAEU's tariff preferences", "товары, происходящие из страны, не являющейся пользователем системы тарифных преференций ЕАЭС");
  if ("preference" in t) return b("Lines the list of preferential goods covers for the goods' origin", "Позиции, включенные в перечень преференциальных товаров для страны происхождения");
  if ("ftaOption" in t) return t.ftaOption === "condition" ? b("Lines a free trade agreement with the goods' country of origin frees of duty on a condition its decision sets", "Позиции, по которым соглашение о свободной торговле со страной происхождения освобождает от пошлины при условии, установленном решением")
    : b("Lines within a tariff quota a free trade agreement with the goods' country of origin opens", "Позиции в пределах тарифной квоты по соглашению о свободной торговле со страной происхождения");
  if ("fta" in t) return b("Lines a free trade agreement with the goods' country of origin sets a rate below the Common Customs Tariff's for", "Позиции, по которым соглашение о свободной торговле со страной происхождения устанавливает ставку ниже ставки ЕТТ ЕАЭС");
  if ("national" in t) return t.national === "covered" ? b("Lines Russia's own duty rates (Government Decree No. 2240) set for goods of their origin", "Позиции, по которым ставки ввозных пошлин ПП РФ № 2240 установлены для товаров их страны происхождения")
    : b("Lines Russia's own duty rates (Government Decree No. 2240) list for goods of other states: their origin confirmed for the Common Customs Tariff's rate", "Позиции, по которым ставки ввозных пошлин ПП РФ № 2240 установлены для товаров других государств: для ставки ЕТТ ЕАЭС происхождение подтверждается");
  if ("antiDumping" in t) return t.antiDumping === "named" ? b("Lines an EAEU anti-dumping duty in force sets for goods of their origin, lower for the producers it names", "Позиции, на которые действующая антидемпинговая пошлина ЕАЭС установлена для товаров их страны происхождения, ниже для названных в решении производителей")
    : b("Lines an EAEU anti-dumping duty in force covers for goods of other countries: their origin confirmed by a certificate of origin", "Позиции, на которые действующая антидемпинговая пошлина ЕАЭС установлена для товаров других стран: происхождение подтверждается сертификатом о происхождении товара");
  if ("country" in t) { const n = t.country.map((c) => COUNTRY[c] ?? b(c)); return b(`goods of ${listIn(n.map((x) => x.en), "en", { and: false })}`, `товары из: ${listIn(n.map((x) => x.ru ?? x.en), "ru", { and: false })}`); }
  if ("dispatched" in t) return fragment(msg("regulation.triggerText.5", { countries: countries(t.dispatched) }));
  if ("through" in t) return fragment(msg("regulation.triggerText.6", { countries: countries(t.through) }));
  if ("from" in t) return fragment(msg("regulation.triggerText.2", { from: { date: t.from } }));
  if ("mode" in t) return b(`by ${listIn(t.mode.map((m) => MODE[m].en), "en", { or: true })}`, `транспорт: ${listIn(t.mode.map((m) => MODE[m].ru ?? MODE[m].en), "ru", { or: true })}`);
  if ("firstImport" in t) return b("the product's first import", "первый ввоз продукции");
  if ("cites" in t) return t.cites === 1 ? b("goods of a species in CITES Appendix I, by the name on the invoice", "товары видов приложения I СИТЕС по названию в инвойсе") : b("goods of a species CITES lists, by their code or by the Latin name on the invoice", "товары видов, включенных в СИТЕС, по коду или по латинскому названию в инвойсе");
  if ("radio" in t) return b("goods whose invoice says they carry a built-in radio transmitter", "товары, для которых в инвойсе указан встроенный радиопередатчик");
  if ("branded" in t) return b("goods whose invoice names their trademark", "товары, для которых в инвойсе указан товарный знак");
  if ("purpose" in t) return b("goods the importer says are imported for a purpose Decision No. 130, point 6, names", "товары, которые импортер ввозит для цели, названной в пункте 6 Решения Совета ЕЭК № 130");
  if ("not" in t) return fragment(msg("regulation.triggerText.3", { not: { text: triggerText(t.not) } }));
  const parts = ("all" in t ? t.all : t.any).map(triggerText);
  return "all" in t ? join(parts, ", ") : join(parts.map((p) => fragment(msg("regulation.triggerText.4", { p: { text: p } }))), " or ", " или ");
}
