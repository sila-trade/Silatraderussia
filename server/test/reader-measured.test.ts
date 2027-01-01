import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { beforeAll, describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { ONLY, scalarsOf } from "../src/reader/fields";
import { readWithRules } from "../src/reader/rules";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import type { DocType } from "@core/types";

// The reader measured on real-world documents (T3, PREPARATION.md §3): 81 documents of every kind a file takes, in
// English and Arabic, each printed and scanned, and photographed, then read by Sila's OCR service (PaddleOCR and
// Tesseract, cross-checked). The service's answers are kept here (fixtures/ocr/measured.json.gz) with each document's
// truth: what it states where that was written down beside it, else its digital original's own reading. The rules read
// the answers as they did when measured; a change that reads fewer fields right, or fills a wrong one as sure, fails.

type Doc = { name: string; lang: "en" | "ar"; type: DocType; labelled: boolean; truth: Record<string, unknown>; scan?: Variant; photo?: Variant };
type Variant = { pages: [number, number][]; svc: unknown };
type RV = { value: unknown; confidence: number };
const flat = (r: Record<string, unknown>) => {
  const o: Record<string, RV> = {};
  for (const [k, v] of Object.entries(r)) {
    if (k === "lines") (v as Record<string, RV>[]).forEach((l, i) => { for (const [a, b] of Object.entries(l)) o[`lines.${i}.${a}`] = b; });
    else if (k !== "covers") o[k] = v as RV;
  }
  return o;
};
const same = (a: unknown, b: unknown) => JSON.stringify(a)?.replace(/\s+/g, "").toLowerCase() === JSON.stringify(b)?.replace(/\s+/g, "").toLowerCase();

const docs = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, "fixtures/ocr/measured.json.gz"))).toString("utf8")) as Doc[];
type Tally = { fields: number; right: number; blank: number; marked: number; sure: number; wrong: string[] };
const tally: Record<string, Tally> = {};

beforeAll(async () => {
  installServerEnv(); loadTariffFile(tariffPath());
  for (const d of docs) for (const v of ["scan", "photo"] as const) {
    const x = d[v];
    if (!x) continue;
    // a scan or a photo has no text of its own: pages of its size, and the OCR's answer for them
    const pdf = await PDFDocument.create();
    for (const [w, h] of x.pages) pdf.addPage([w, h]);
    const answer = JSON.stringify(x.svc);
    const fetcher = (async () => new Response(answer, { status: 200 })) as unknown as typeof fetch;
    const got = flat((await readWithRules(d.type, Buffer.from(await pdf.save()), { url: "http://ocr" }, fetcher)).reading as never);
    const t = (tally[`${d.lang} ${v}`] ??= { fields: 0, right: 0, blank: 0, marked: 0, sure: 0, wrong: [] });
    // (only what the type's table reads, doc-fields.ts: a proforma's codes, origin, packages and validity are the commercial
    // invoice's, ONLY; a field no form of the type has is never read)
    const only = ONLY[d.type as DocType], reads = scalarsOf(d.type as DocType) as string[];
    for (const [k, want] of Object.entries(d.truth)) {
      if (k.startsWith("lines.") ? only && !only.lines.includes(k.split(".").pop() as never) : !k.startsWith("covers.") && !reads.includes(k)) continue;
      const g = got[k];
      t.fields++;
      if (!g) t.blank++;
      else if (same(g.value, want)) t.right++;
      else if (g.confidence < 0.9) t.marked++;
      else { t.sure++; t.wrong.push(`${d.name} ${k}: ${JSON.stringify(want)} read as ${JSON.stringify(g.value)}`); }
    }
  }
}, 120_000);

// what the rules read right from these answers on 26 October, of each group's fields, and the fields filled wrongly as
// sure (the measurement on the scans themselves, infra/ocr/README.md, is within half a point of it). Since 31 October a
// proforma's 26 fields its form no longer asks (codes, origin, packages, validity) aren't measured: the other fields
// read as before (549 of 574 and 563 of 574 then). Since 4 November an Arabic invoice's Incoterm is its rule and the
// place it prints in Arabic ("CFR سانت بطرسبرغ"), as the form asks, where the rule alone was stated before: read so, 67 and 79
// (the rules of 26 October read 64 and 71 of them, and 3 and 2 rules without their place as sure). Since 7 November the
// Horizon Gulf invoices' seller is its whole name, "Horizon Gulf General Trading L.L.C." (its column breaks it before
// "Trading L.L.C."): the digital originals' readings these truths came from had dropped the second line. Since 18
// November only what each type's table reads is measured (doc-fields.ts): an invoice's issuer, a packing list's totals
// and the other fields no form of their type has are no longer read (33 English fields and 12 Arabic, 32 and 10 of
// them read right before, 33 and 12 by photo); every other field reads as before (492, 502, 57, 67: two fields of Russia-only documents are no longer measured).
// Since 1 January 2027 a packing list's totals are its form's again, read as it prints them (doc-fields.ts, RD-09): 18
// English fields and 12 Arabic measured again (512 of 531, 522 of 531, 67 of 96, 79 of 96)
const FLOOR: Record<string, { right: number; of: number; sure: number }> = {
  "en scan": { right: 512, of: 531, sure: 0 }, "en photo": { right: 522, of: 531, sure: 1 },
  "ar scan": { right: 67, of: 96, sure: 0 }, "ar photo": { right: 79, of: 96, sure: 0 },
};

describe("the reader on the measured documents", () => {
  for (const [group, floor] of Object.entries(FLOOR)) {
    it(`${group}: at least ${floor.right} of ${floor.of} fields right, at most ${floor.sure} filled wrongly as sure`, () => {
      const t = tally[group];
      expect(t?.fields, `${group}: the fields measured`).toBe(floor.of);
      expect(t.right, `${group}: ${t.right} right, ${t.blank} blank, ${t.marked} marked for the sender`).toBeGreaterThanOrEqual(floor.right);
      expect(t.sure, t.wrong.join("\n")).toBeLessThanOrEqual(floor.sure);
    });
  }
});
