import { fragment, msg } from "./msg";
import { listBi, type Bi } from "../i18n";
import type { ListedRow } from "./tariff";
import type { CodeChoice } from "./engine";
import { TECH_REGS } from "./regulation/tech-regs";
import { INSTRUMENT } from "./law";
import type { Purpose } from "./types";

/** A regulation as the lists name it: the Customs Union's to 035, the EAEU's from 036 ("ТР ТС 017/2011", "ТР ЕАЭС 043/2017"). */
export const regName = (reg: string): Bi => fragment(msg(Number(reg.slice(0, 3)) < 36 ? "conformity.reg.cu" : "conformity.reg.eaeu", { reg: { code: reg } }));

/** One choice of what the goods under a code are (engine.ts codeChoices), by the document it brings: the regulation's
 * title and its certificate or declaration, or the medical device's registration certificate. */
export const choiceName = (c: Pick<CodeChoice, "reg" | "doc">): Bi => {
  const doc = fragment(msg(`choice.doc.${c.doc}` as "choice.doc.certificate"));
  if (!c.reg) return fragment(msg("choice.device", { doc: { text: doc } }));
  const law = TECH_REGS.find(([no]) => no === c.reg)?.[1];
  // (an instrument holding several regulations, ТР ТС 001/2011, 002/2011 and 003/2011 in one act, gives each choice its
  // own regulation's part of its title, not all three: the real shipments' run)
  const title = law ? INSTRUMENT[law]?.title : undefined, shared = TECH_REGS.filter(([, l]) => l === law).length > 1;
  const own = (t?: string) => { const parts = (t ?? "").split(/,\s*(?=(?:ТР|TR)\s)/); return parts.length > 1 ? parts.find((part) => part.includes(c.reg ?? "")) : undefined; };
  const named = title && (shared ? { ...title, en: own(title.en) ?? regName(c.reg).en, ru: own(title.ru) ?? regName(c.reg).ru } : title);
  return fragment(msg("check.place.same", { doc: { text: named || regName(c.reg) }, here: { text: doc } }));
};
/** The words around a code's choices: its question, the pick of none, the rows a choice stands for, and the goods step's note. */
export const CHOICE_WORDS = {
  title: (): Bi => fragment(msg("choice.title")),
  titleOf: (code: string): Bi => fragment(msg("choice.titleOf", { code: { code } })),
  none: (): Bi => fragment(msg("choice.none")),
  rows: (): Bi => fragment(msg("choice.rows")),
};
/** The picks of a code's choices, as the file's history names them. */
export const picksName = (hs: string, picks: string[], choices: CodeChoice[]): Bi[] =>
  picks.includes("none") ? [fragment(msg("choice.none"))] : choices.filter((c) => picks.includes(c.key)).map(choiceName);

/** A list row as a file names it: its regulation's list, its item, and the products it names, their first words (the
 * whole of them on the row, ListedRow.name). */
export const listedRowRef = (r: Pick<ListedRow, "reg" | "item" | "name">): Bi => {
  // (the item's heading and the row's own products: the part that tells one row from the next is at the end)
  const name = r.name.length > 200 ? `${r.name.slice(0, 200).replace(/\s+\S*$/, "")}…` : r.name;
  return fragment(r.item != null ? msg("conformity.row.1", { reg: { text: regName(r.reg) }, item: { code: `${r.item}` }, name: { text: { en: name, ru: name } } })
    : msg("conformity.row.2", { reg: { text: regName(r.reg) }, name: { text: { en: name, ru: name } } }));
};

/** What asks a certificate or declaration of conformity: the technical regulations whose lists name the goods' code, each
 * once; the rows themselves open under the "?" (the owner, c53, c63, c107: "know what is needed, not argue it"). */
export const neededByWords = (rows: Pick<ListedRow, "reg">[]): Bi => {
  return fragment(msg("conformity.neededBy", { regs: { text: listBi([...new Set(rows.map((r) => r.reg))].map(regName)) } }));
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
