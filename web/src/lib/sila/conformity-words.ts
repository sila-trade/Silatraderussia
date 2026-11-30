import { fragment, msg } from "./msg";
import type { Bi } from "../i18n";
import type { ListedRow } from "./tariff";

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
