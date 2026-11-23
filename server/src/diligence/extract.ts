import type { Pool } from "pg";
import type { ExtractRead, LetterRead } from "@core/actions";
import type { Org } from "@core/types";
import { readBlob } from "../core/blobs";
import { hasText, pdfText } from "../reader/text";
import { fold, words } from "../screening/match";

// The registry extract a supplier gave, read on Sila's server from the PDF's own text (no model, nothing leaves it), by
// fixed rules: whether the registration number it gave is printed on it, whether the company's name is, and whether the
// person it named as signing for it is. A scan or a photo carries no text and is said to: Sila then asks for the PDF the
// registry issued.

/** Arabic-Indic and Persian digits as Latin ones (a Gulf registry prints ٠١٢…). */
const latin = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
/** A number as printed: the same whatever its spaces, dashes, dots and case. */
const plainNo = (s: string) => latin(s).replace(/[\s\-–./]/g, "").toUpperCase();

/** A document's lines of text, as Sila reads it: null for a scan or a photo, undefined when Sila holds no file for it. */
async function linesOf(pool: Pool, doc: string): Promise<string[] | null | undefined> {
  const row = (await pool.query<{ blob: string | null }>("select blob from docs where id = $1", [doc])).rows[0];
  const file = row?.blob ? await readBlob(pool, row.blob) : null;
  if (!file) return undefined;
  const t = await pdfText(file.bytes);
  return t && hasText(t) ? t.lines.map((l) => l.text) : null;
}

/** What the extract's text says of the company, by the rules below; undefined when no file came with it. */
export async function readExtract(pool: Pool, o: Org): Promise<ExtractRead | undefined> {
  const doc = o.kyb?.given?.extract, lines = doc ? await linesOf(pool, doc) : undefined;
  return lines === undefined ? undefined : lines === null ? { read: false } : readText(lines, o);
}

/** What the bank's letter says: whether the account the supplier gave and its name are printed on it. */
export async function readLetter(pool: Pool, o: Org): Promise<LetterRead | undefined> {
  const doc = o.kyb?.given?.letter, lines = doc ? await linesOf(pool, doc) : undefined;
  if (lines === undefined) return undefined;
  if (lines === null) return { read: false };
  const r = readText(lines, { name: o.name, kyb: o.kyb && { ...o.kyb, given: { at: "", registryNo: o.kyb.given?.iban } } });
  return { read: true, account: !!r.number, name: !!r.name };
}

/** Each account the supplier added and Sila hasn't settled yet: what its bank's letter says, as for the first account. */
export async function readAccountLetters(pool: Pool, o: Org): Promise<(LetterRead & { id: string })[]> {
  const out: (LetterRead & { id: string })[] = [];
  for (const acc of (o.kyb?.accounts ?? []).filter((x) => x.check.state !== "ok")) {
    const lines = await linesOf(pool, acc.letter);
    if (lines === undefined) continue;
    if (lines === null) { out.push({ id: acc.id, read: false }); continue; }
    const r = readText(lines, { name: o.name, kyb: o.kyb && { ...o.kyb, given: { at: "", registryNo: acc.iban } } });
    out.push({ id: acc.id, read: true, account: !!r.number, name: !!r.name });
  }
  return out;
}

/** Words of a title, not of a name. */
const ROLE = new Set(("authorised authorized officer director managing general manager chairman chairwoman president vice chief executive "
  + "secretary representative legal signatory partner owner board member mr mrs ms dr").split(" "));

/** The rules on the extract's lines of text. */
export function readText(lines: string[], o: Pick<Org, "name" | "kyb">): ExtractRead {
  const g = o.kyb?.given;
  const text = latin(lines.join("\n"));
  // each word as printed, and an Arabic one without its article too (a name's words are taken without it)
  const tokens = (x: string) => fold(x).split(" ").flatMap((w) => (/^ال\p{L}{2,}/u.test(w) ? [w, w.slice(2)] : [w]));
  const all = new Set(tokens(text));
  // every word of the name (without its legal form) on the extract, in English or in Russian (an extract from the
  // Unified State Register of Legal Entities prints the Russian name)
  const named = (n: string) => { const ws = words(n); return ws.length > 0 && ws.every((w) => all.has(w)); };
  const no = plainNo(g?.registryNo ?? "");
  // the signatory's name on one line, or across a line and the next (a cell that wraps); a title alone ("Authorised
  // officer", "General manager") names no one
  const sig = words(g?.signatory ?? "").filter((w) => !ROLE.has(w));
  const folded = lines.map((l) => new Set(tokens(latin(l))));
  const signs = sig.length > 0 && folded.some((l, i) => sig.every((w) => l.has(w) || !!folded[i + 1]?.has(w)));
  return { read: true, number: no.length >= 4 && plainNo(text).includes(no), name: named(o.name.en) || (!!o.name.ru && o.name.ru !== o.name.en && named(o.name.ru)), signatory: signs };
}
