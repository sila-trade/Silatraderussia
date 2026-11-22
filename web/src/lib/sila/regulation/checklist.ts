import { spellOut } from "../spell";
import type { Bi } from "../../i18n";
import { citeText, type Cite } from "../law";
import type { Rule } from "../types";
import { REQUIREMENTS, type Requirement } from "./requirements";
import type { Trigger } from "./trigger";

// The goods layer of the checklist, built from the requirements (requirements.ts): every requirement a party answers
// with a document on the file puts that document's rule on the files it fits. Requirements answered by one document
// (the PAAF import permit, for plants, animals, pesticides, and fish with the food) share a rule, which fires when any of
// them does. Nothing on the goods layer is written by hand: a document asked of the goods is asked because a
// requirement here asks it.

/** The order the goods rules are listed in (the checklist keeps it): the long-standing rules first, then the newer. */
export const GOODS_RULE_ORDER = ["G-HEALTH", "G-HALAL", "G-PHYTO", "G-VET", "G-COO-VET", "G-PAAF", "G-KTIR", "G-GTEC", "G-TYPE", "G-CHEM", "G-SDS", "G-COA", "G-RELREQ", "G-CITES", "G-TEMP", "G-MASTER", "G-AGENCY", "G-VEHEX", "G-NODISPOSE"];

/**
 * A rule's note where the requirements behind it say different things (PAAF's permit for plants, animals, fish or a
 * pesticide): true of every one of them. A file shows the note of the requirement its goods meet (ruleNote, engine.ts);
 * this one stands until its codes are known.
 */
const GENERAL: Record<string, Bi> = {
  "G-PAAF": { en: spellOut("PAAF's import permit for the goods, before they ship"), ar: "إذن استيراد من الهيئة العامة للزراعة للبضاعة، قبل شحنها" },
  "G-COA": { en: "The laboratory's analysis of the batch", ar: "تحليل المختبر للتشغيلة", ru: "Лабораторный анализ партии" },
  "G-AGENCY": { en: "The approval of each body the item names, before the goods ship", ar: "موافقة كل جهة يذكرها البند، قبل شحن البضاعة", ru: "Одобрение каждого органа, указанного в пункте, до отгрузки товаров" },
};

const unique = (cs: Cite[]) => [...new Map(cs.map((c) => [`${c.law}|${c.art ?? ""}|${c.item ?? ""}`, c])).values()];

/** The requirements behind each goods rule, by the rule's id. */
export function askedBy(reqs: Requirement[] = REQUIREMENTS): Map<string, Requirement[]> {
  const by = new Map<string, Requirement[]>();
  for (const r of reqs) if (r.ask && r.doc && !r.onList) by.set(r.ask.rule, [...(by.get(r.ask.rule) ?? []), r]);
  return by;
}

/** The goods-layer rules: one per document the requirements ask, in GOODS_RULE_ORDER. */
export function goodsRules(reqs: Requirement[] = REQUIREMENTS): Rule[] {
  const rank = (id: string) => { const i = GOODS_RULE_ORDER.indexOf(id); return i < 0 ? GOODS_RULE_ORDER.length : i; };
  return [...askedBy(reqs)].sort(([x], [y]) => rank(x) - rank(y)).map(([id, rs]) => {
    const a = rs[0].ask!;
    const notes = new Set(rs.map((r) => r.ask!.note.en));
    if (notes.size > 1 && !GENERAL[id]) throw new Error(`${id}: its requirements' notes differ, so it needs a note true of all of them`);
    const trigger: Trigger = rs.length === 1 ? rs[0].when : { any: rs.map((r) => r.when) };
    const rule: Rule = {
      id, layer: "goods", type: rs[0].doc!, owner: a.owner, due: a.due,
      when: { trigger, ...(a.goods ? { goods: a.goods } : {}), ...(a.modes ? { modes: a.modes } : {}) },
      active: true,
      source: a.source ?? citeText(unique(rs.flatMap((r) => r.cite))),
      note: notes.size > 1 ? GENERAL[id] : a.note,
      law: rs.map((r) => r.id),
    };
    if (a.issuer) rule.issuer = a.issuer;
    if (a.label) rule.label = a.label;
    if (a.optional) rule.optional = a.optional;
    return rule;
  });
}
