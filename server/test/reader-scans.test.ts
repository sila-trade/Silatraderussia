import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { scalarsOf } from "../src/reader/fields";
import { readWithRules } from "../src/reader/rules";
import type { DocType } from "@core/types";

// Scans read by the OCR as the reader reads them (A6): what Sila's OCR service answered for scanned copies of six test
// documents (printed, scanned at 150-200 dpi in grey, turned up to a degree and a half, specked, saved as JPEG), read by
// the same rules as their digital originals, and the readings compared field by field. The service's own answers are
// kept (fixtures/ocr), so the rules are held to them without the service.

const DIR = path.join(__dirname, "fixtures/ocr");
const digital = JSON.parse(fs.readFileSync(path.join(DIR, "digital.json"), "utf8")) as Record<string, Record<string, unknown>>;
const values = (r: Record<string, { value: unknown } | Record<string, { value: unknown }>[]>) => Object.fromEntries(Object.entries(r).map(([k, v]) =>
  [k, k === "lines" ? (v as Record<string, { value: unknown }>[]).map((l) => Object.fromEntries(Object.entries(l).map(([a, b]) => [a, b.value]))) : (v as { value: unknown }).value]));
/** the words alone: an OCR's spacing in a description ("broilerchickens") and its "l" read as "I" ("806 Im") are the
 * sender's to correct, not the rules' */
const words = (x: unknown) => String(JSON.stringify(x)).replace(/\s+/g, "").replace(/(?<="desc":"[^"]*)I/g, "l");

async function scanned(name: string, type: DocType) {
  // a page with no text of its own: the reader asks the OCR, which answers as it did for the scan
  const d = await PDFDocument.create(); d.addPage([595, 842]);
  const answer = fs.readFileSync(path.join(DIR, `${name}.json`), "utf8");
  const fetcher = (async () => new Response(answer, { status: 200 })) as unknown as typeof fetch;
  return values((await readWithRules(type, Buffer.from(await d.save()), { url: "http://ocr" }, fetcher)).reading as never);
}

describe("a scan reads as its digital original", () => {
  for (const [name, type] of [["inv-chicken", "INV"], ["pl-chicken", "PL"], ["coo-chicken", "COO"], ["bl-chicken", "BL"], ["do-rice", "DO"], ["pl-lamps", "PL"]] as const) {
    it(`${name}: every field the original gives`, async () => {
      // (what its type's table reads: a packing list's totals and an invoice's issuer, which no form of theirs has, aren't
      // read since 18 November, doc-fields.ts)
      const scan = await scanned(name, type), want = digital[name], reads = new Set<string>(scalarsOf(type));
      for (const k of Object.keys(want).filter((x) => x === "lines" || x === "covers" || reads.has(x))) expect(words(scan[k]), k).toBe(words(want[k]));
    });
  }
});
