import { fragment, msg } from "./msg";
import type { Bi } from "../i18n";
import type { ListedRow } from "./tariff";
import type { Purpose } from "./types";

/** A regulation as the lists name it: the Customs Union's to 035, the EAEU's from 036 ("ТР ТС 017/2011", "ТР ЕАЭС 043/2017"). */
export const regName = (reg: string): Bi => fragment(msg(Number(reg.slice(0, 3)) < 36 ? "conformity.reg.cu" : "conformity.reg.eaeu", { reg: { code: reg } }));

/** A list row as a file names it: its regulation's list, its item, and the products it names, their first words (the
 * whole of them on the row, ListedRow.name). */
export const listedRowRef = (r: Pick<ListedRow, "reg" | "item" | "name">): Bi => {
  // (the item's heading and the row's own products: the part that tells one row from the next is at the end)
  const name = r.name.length > 200 ? `${r.name.slice(0, 200).replace(/\s+\S*$/, "")}…` : r.name;
  return fragment(r.item != null ? msg("conformity.row.1", { reg: { text: regName(r.reg) }, item: { code: `${r.item}` }, name: { text: { en: name, ru: name } } })
    : msg("conformity.row.2", { reg: { text: regName(r.reg) }, name: { text: { en: name, ru: name } } }));
};

/** What the goods are imported for where point 6 of Решение Совета ЕЭК № 130 lifts the proof of conformity, by its subpoint. */
export const PURPOSE_NAME: Record<Purpose, Bi> = {
  tests: { en: "samples for research and tests (а)", ru: "образцы для исследований и испытаний (пп. «а»)" },
  calibration: { en: "samples for interlaboratory tests, verification or calibration (б)", ru: "образцы для межлабораторных испытаний, поверки, калибровки (пп. «б»)" },
  research: { en: "samples for research and development (в)", ru: "образцы для НИОКР (пп. «в»)" },
  promo: { en: "souvenirs and advertising samples (г)", ru: "сувениры и рекламные образцы (пп. «г»)" },
  spares: { en: "spare parts for service and repair (д)", ru: "запасные части для обслуживания и ремонта (пп. «д»)" },
  components: { en: "components for the declarant's own production (е)", ru: "комплектующие для собственного производства (пп. «е»)" },
  mission: { en: "goods for a diplomatic mission or an international organisation (ж)", ru: "товары для представительства или международной организации (пп. «ж»)" },
  aid: { en: "humanitarian or technical aid (з)", ru: "гуманитарная и техническая помощь (пп. «з»)" },
  disaster: { en: "goods to clear a disaster (и)", ru: "товары для ликвидации последствий стихийных бедствий (пп. «и»)" },
  used: { en: "used goods (к)", ru: "продукция, бывшая в употреблении (пп. «к»)" },
  single: { en: "a single item or a set of parts for its own needs (л)", ru: "единичный экземпляр или комплект деталей для собственных нужд (пп. «л»)" },
};
