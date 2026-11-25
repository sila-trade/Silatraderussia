import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { beforeAll, describe, expect, it } from "vitest";
import type { DocType } from "@core/types";
import { compare } from "../src/reader/fields";
import { readLines } from "../src/reader/rules";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { pdfText, type TextLine } from "../src/reader/text";
import { PDFDocument, StandardFonts, degrees } from "pdf-lib";

// The documents of an import into Russia laid out as their official forms and their trades print them (npm run
// reader-forms-ru, seed 29): an EAEU certificate of conformity and declaration of conformity (Решение Коллегии ЕЭК
// № 293), a state registration certificate (Решение Комиссии ТС № 299), veterinary certificates (Решение Комиссии ТС
// № 607, boxes 1.1 to 2.8), phytosanitary certificates (ISPM 12), certificates of origin on form СТ-1 and a Chinese
// chamber's, CMR notes (24 boxes, Russian and English), SMGS waybills (Russian and Chinese), a carrier's bill of lading,
// air waybills, Chinese suppliers' invoices and packing lists, an invoice drawn in a spreadsheet, contracts and transit
// declarations (Решение Комиссии ТС № 257), each with a stamp and a signature. Their text as Sila reads a PDF's own
// (scripts/reader-fixture.ts, fixtures/forms-ru.json.gz), read by the rules: every field each states is read right.
// Their scans, faxes, TIFFs, photos and pages turned are measured with npm run reader-formats and reader-eval
// (infra/ocr/README.md).

type Doc = { name: string; type: DocType; stated: Record<string, unknown>; lines: TextLine[] };
const docs = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, "fixtures/forms-ru.json.gz"))).toString("utf8")) as Doc[];

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

describe("the documents of an import into Russia, as their forms print them", () => {
  it("are 37 documents of 14 kinds", () => {
    expect(docs.length).toBe(37);
    expect(new Set(docs.map((d) => d.type)).size).toBe(14);
  });
  for (const d of docs) it(`${d.name} (${d.type}): every field it states, read right`, () => {
    const outcome = compare(d.type, readLines(d.type, d.lines), d.stated as never);
    const wrong = Object.entries(outcome.fields).filter(([, v]) => v !== "agreed" && v !== "extra").map(([k, v]) => `${k} ${v}`);
    expect(wrong).toEqual([]);
    expect(outcome.total).toBeGreaterThan(1);
  });
});

describe("a stamp's lettering in a PDF's own text", () => {
  it("is no part of a line: text set at a slant is left out, the words beside it kept as printed", async () => {
    const pdf = await PDFDocument.create(), page = pdf.addPage([595, 842]), font = await pdf.embedFont(StandardFonts.Helvetica);
    page.drawText("GUANGZHOU, CHINA SEP.8,2026", { x: 60, y: 300, size: 10, font });
    // (a round stamp's rim, its letters each turned, one of them against the date)
    for (const [i, ch] of [..."CCPIT STAMP"].entries()) page.drawText(ch, { x: 200 + i * 6, y: 300 + Math.sin(i) * 4, size: 9, font, rotate: degrees(20 + i * 12) });
    const t = await pdfText(Buffer.from(await pdf.save()));
    expect(t?.lines.map((l) => l.text)).toEqual(["GUANGZHOU, CHINA SEP.8,2026"]);
  });
});
