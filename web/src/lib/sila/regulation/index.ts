import { authorityOf } from "../law";
import type { DocType } from "../types";
import { REQUIREMENTS, type Requirement } from "./requirements";
import { type FileFacts, linesMeeting, readsLines, type TariffLine } from "./trigger";

// The registry's questions, as the screens and the rules ask them (regulation/README.md): what a file's goods bring in
// at an agency, and which documents an agency works with.

export { REQUIREMENT, REQUIREMENTS, type Ask, type Requirement } from "./requirements";
export { agenciesNamed, fileMeets, linesMeeting, meets, readsLines, type FileFacts, type TariffLine, type Trigger } from "./trigger";
export { askedBy, GOODS_RULE_ORDER, goodsRules } from "./checklist";
export { GROUPS, type Group, type Scheme, type Source, type TestItem } from "./tests";
export { triggerText } from "./words";

/** The requirements of one body under an authority (its own or its departments'), as a file's goods bring them in. */
export type Brought = { r: Requirement; lines: TariffLine[] };

/**
 * What a file's goods lines bring in at an authority (an agency's id: "paaf", "moh"), each requirement with the lines
 * that bring it. Only requirements that read the goods: what every import needs is customs'.
 */
export function requirementsAt(authority: string, lines: TariffLine[], file: FileFacts): Brought[] {
  return REQUIREMENTS.filter((r) => authorityOf(r.body) === authority && readsLines(r.when))
    .map((r) => ({ r, lines: linesMeeting(r.when, lines, file) }))
    .filter((x) => x.lines.length > 0);
}

const DOCS_OF = new Map<string, DocType[]>();
/** The documents an authority's requirements ask of a file: what its desk reads, besides the invoice and packing list. */
export const docsOf = (authority: string): DocType[] => {
  // (the requirements are fixed in the code: worked out once per authority, as every view of a file asks it per document)
  let d = DOCS_OF.get(authority);
  if (!d) { d = [...new Set(REQUIREMENTS.filter((r) => authorityOf(r.body) === authority && r.doc).map((r) => r.doc!))]; DOCS_OF.set(authority, d); }
  return d;
};

/** The documents an authority's requirements ask of these goods lines: what its desk reads on this file. */
export const docsAsked = (authority: string, lines: TariffLine[], file: FileFacts): DocType[] =>
  [...new Set(requirementsAt(authority, lines, file).filter(({ r }) => r.doc && !r.onList).map(({ r }) => r.doc!))];
