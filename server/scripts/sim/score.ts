// How the simulated runs score a reading (test/sim-docs.ts in the walks, scripts/sim/reread.ts on the documents kept):
// each field the sender stated, against what the reading laid over the form holds. A field marked for the sender to
// check is "flagged" (and "typed" when what was read is wrong); one left empty is "blank" and typed; one read as sure is
// "right", or "wrong" with what was read and what the document states.
import { laidOver } from "@core/doc-fields";
import type { DocType, Line } from "@core/types";
import { LINE_FIELDS, ONLY } from "../../src/reader/fields";

export type SimRecord = { walk: string; file: string; type: DocType; format: string; path?: string; ms?: number; error?: string;
  right: string[]; flagged: string[]; wrong: { k: string; read: unknown; truth: unknown }[]; blank: string[]; typed: string[] };

export const text = (v: unknown) => (v && typeof v === "object" && "en" in (v as object) ? (v as { en: string }).en : v === undefined ? undefined : String(v));
/** what each kind of value is, compared as its field holds it */
const norm = (s: unknown) => String(s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const num = (a: unknown, b: unknown) => Math.abs(Number(a) - Number(b)) <= 0.011 + 1e-6 * Math.abs(Number(b));
export function same(k: string, read: unknown, truth: unknown): boolean {
  const last = k.split(".").pop()!;
  if (read === undefined || read === null || read === "") return false;
  if (typeof truth === "number") return num(read, truth);
  if (/date|validUntil|effective|latestShipment|produced|expires/.test(last)) return String(read).slice(0, 10) === String(truth).slice(0, 10);
  if (last === "hs") return String(read).replace(/\D/g, "") === String(truth).replace(/\D/g, "");
  if (last === "desc") { const a = norm(text(read)), b = norm(text(truth)); return !!a && !!b && (a.includes(b) || b.includes(a)); }
  if (Array.isArray(truth)) return norm(JSON.stringify([...(read as unknown[] ?? [])].sort())) === norm(JSON.stringify([...truth].sort()));
  return norm(text(read)) === norm(text(truth));
}

/** Score what the form holds (`got`, its fields marked to check `doubt`) against what the sender states (`truth`). */
export function score(rec: SimRecord, type: DocType, truth: Record<string, unknown> & { lines?: Line[] }, got: Record<string, unknown> & { lines?: Line[] }, doubt: Set<string>, skip: (k: string) => boolean = () => false) {
  const on = new Set(laidOver(type));
  const one = (key: string, read: unknown, want: unknown) => {
    if (want === undefined || want === null || want === "" || (typeof want === "number" && want === 0 && !/qty|value|total/.test(key))) return;
    if (doubt.has(key)) { rec.flagged.push(key); if (!same(key, read, want)) rec.typed.push(key); return; }
    // (a text field's empty value in each language, { en: "" }, is blank too)
    if (read === undefined || read === null || read === "" || read === 0 || text(read) === "") { rec.blank.push(key); rec.typed.push(key); return; }
    if (same(key, read, want)) rec.right.push(key);
    else rec.wrong.push({ k: key, read, truth: want });
  };
  for (const [key, want] of Object.entries(truth)) {
    if (key === "lines" || key === "covers" || !on.has(key) || skip(key)) continue;
    one(key, got[key], want);
  }
  // (the line fields the type's form reads: a proforma's its prices, a packing list's its packages and weights)
  const keys = ONLY[type]?.lines ?? (type === "PL" ? LINE_FIELDS.packing : type === "COO" ? LINE_FIELDS.origin : LINE_FIELDS.invoice);
  for (const [i, l] of (truth.lines ?? []).entries()) {
    const r = got.lines?.[i] as unknown as Record<string, unknown> | undefined;
    for (const f of (["desc", "hs", "qty", "unitPrice", "value", "packages", "netKg", "grossKg", "origin", "batch"] as const).filter((x) => keys.includes(x))) {
      if (!got.lines?.length || l[f] === undefined) continue;
      one(`lines.${i}.${f}`, r?.[f], l[f]);
    }
  }
  return rec;
}
