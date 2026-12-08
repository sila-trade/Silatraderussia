import { CITES_EXCEPT, CITES_HIGHER, CITES_SPECIES } from "./cites-table";
import { onList, STURGEON } from "./lists";

// The species CITES lists, as the goods a file names them (the table of section 2.7, cites-table.ts) and as their codes
// settle them (sturgeon, whole). A rule on codes and on the line's own words, never a question to the importer.

export type Appendix = 1 | 2 | 3;

/**
 * The appendix of the CITES species a goods description names by its Latin name (a species, or a genus, family or order
 * the table lists whole), the stricter where it names several; none where it names none. A listed order's exception
 * ("кроме") is not taken for it.
 * shortcut: a species of a genus the table shows nowhere is found only by the name of its order or family, and a
 * Latin word that is also a listed genus (Aloe) counts; upgrade with the Convention's own checklist.
 */
export function citesIn(...texts: (string | undefined)[]): Appendix | undefined {
  const w = texts.join(" ").toLowerCase().match(/[a-z]+/g) ?? [];
  // (a name of two or three words, as the table writes a species or a subspecies)
  const names = new Set(w.flatMap((_, i) => [w.slice(i, i + 2).join(" "), w.slice(i, i + 3).join(" ")]));
  let best: Appendix | undefined;
  const take = (n: unknown) => { if (typeof n === "number" && (!best || n < best)) best = n as Appendix; };
  for (const k of names) take(CITES_SPECIES[k]);
  if (best) return best;
  const left = CITES_EXCEPT.filter((x) => names.has(x)).map((x) => x.split(" ")[0]);
  for (const x of w) if (!left.includes(x)) take(CITES_HIGHER[x]);
  return best;
}

/** The appendix a tariff line's goods are under: what the file's description of them named (tariffLines), or else what their code settles. */
export const citesOfLine = (l: { code: string; cites?: Appendix }): Appendix | undefined => l.cites ?? (onList(STURGEON, l.code) ? 2 : undefined);
/** The appendix a line's goods are under: what their code settles (sturgeon, Appendix II) and what their description names. */
export const citesOf = (code: string, ...texts: (string | undefined)[]): Appendix | undefined => {
  const named = citesIn(...texts), byCode = onList(STURGEON, code) ? 2 : undefined;
  return named && byCode ? (Math.min(named, byCode) as Appendix) : named ?? byCode;
};
