import sharp from "sharp";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { describe, expect, it } from "vitest";
import type { Doc, State } from "@core/types";
import { documentPages, fontsOf } from "../src/pdf/kit";
import { ITEM_COLUMNS } from "../src/pdf/filing";

// A document's own file in the PDFs Sila makes (the filing package, the bank set): its pages, or its photo on a page.

describe("a document's file in Sila's PDFs", () => {
  it("puts a photo of a few KB on its page, as it does a large one", async () => {
    const jpg = await sharp({ create: { width: 120, height: 160, channels: 3, background: "#5a5a5a" } }).jpeg().toBuffer();
    // as the database gives a small file back: inside memory Node shares between small buffers
    const kept = Buffer.concat([jpg]);
    expect(kept.buffer.byteLength).toBeGreaterThan(kept.length);
    const out = await PDFDocument.create();
    const d = { id: "d-1", type: "INV", number: "INV-1", file: { sha256: "a".repeat(64) } } as unknown as Doc;
    const st = { shipments: [], orgs: {} } as unknown as State;
    expect(await documentPages(out, await fontsOf(out), st, d, async () => ({ bytes: kept, mime: "image/jpeg" }))).toBe(1);
    // the photo itself on the page, not the page of its details
    const saved = await PDFDocument.load(await out.save());
    const images = saved.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image"));
    expect(images).toHaveLength(1);
  });
});

describe("the filing package's goods table", () => {
  it("prints an item's three-digit number and the packages' total on one line, never cut across two (DR-10)", async () => {
    const f = await fontsOf(await PDFDocument.create());
    const [no, , , , packages] = ITEM_COLUMNS;
    expect(f.r.widthOfTextAtSize("999", 8)).toBeLessThanOrEqual(no.w);
    expect(f.b.widthOfTextAtSize("299 700", 8)).toBeLessThanOrEqual(packages.w);
    // (the columns don't overlap, and the last ends at the margin)
    ITEM_COLUMNS.slice(1).forEach((c, i) => expect(c.x).toBeGreaterThanOrEqual(ITEM_COLUMNS[i].x + ITEM_COLUMNS[i].w));
  });
});
