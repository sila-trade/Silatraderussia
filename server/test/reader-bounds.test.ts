import type { Pool } from "pg";
import { PDFDocument } from "pdf-lib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { drainReads } from "../src/reader/reader";
import { linesOf, MAX_RUNS_PAGE, pdfText, type TextLine, type Word } from "../src/reader/text";
import { freshDb } from "./db";

// The reader on files made to tie it up: its work grows with the file, not with its square, a page with tens of
// thousands of text runs is unreadable rather than read, and a document whose read keeps stopping the process is set
// aside after six tries.

/** the grouping as it was (each word against every line so far), to hold the faster one to the same answer */
function before(page: number, words: Word[]): TextLine[] {
  const sorted = [...words].sort((a, b) => b.y - a.y || a.x - b.x);
  const out: TextLine[] = [];
  const shared = (l: TextLine, w: Word) => { const f = l.words[0]; return (Math.min(f.y + f.h, w.y + w.h) - Math.max(f.y, w.y)) / Math.min(f.h, w.h); };
  for (const w of sorted) {
    const tol = Math.max(2, w.h * 0.5);
    const line = out.find((l) => l.page === page && (Math.abs(l.y - w.y) <= tol || (w.c !== undefined && shared(l, w) >= 0.5)));
    if (line) line.words.push(w);
    else out.push({ page, y: w.y, words: [w], text: "" });
  }
  return out;
}

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe("grouping words into lines", () => {
  it("gives the same lines as before, for a document's text and for an OCR's boxes", () => {
    for (let round = 0; round < 40; round++) {
      const ocr = round % 2 === 1;
      const words: Word[] = Array.from({ length: 300 }, (_, i) => ({ s: `w${i}`, x: Math.round(rnd() * 500), y: Math.round(rnd() * 120) * 6 + rnd() * 3, w: 20, h: 6 + rnd() * 8, ...(ocr ? { c: rnd() } : {}) }));
      const key = (ls: TextLine[]) => ls.map((l) => l.words.map((w) => w.s).sort().join(",")).sort().join("|");
      expect(key(linesOf(1, words))).toBe(key(before(1, words).filter((l) => l.words.length)));
    }
  });

  it("takes time in proportion to the words, not their square", () => {
    const words: Word[] = Array.from({ length: 40_000 }, (_, i) => ({ s: "a", x: 10, y: i * 20, w: 5, h: 8 }));
    const t = Date.now();
    expect(linesOf(1, words)).toHaveLength(40_000);
    // the old grouping took about 3 seconds here
    expect(Date.now() - t).toBeLessThan(1000);
  });
});

describe("a page with more text runs than a document carries", () => {
  it("is unreadable, not read", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([600, 800]);
    for (let i = 0; i <= MAX_RUNS_PAGE; i++) page.drawText("x", { x: (i % 100) * 5, y: 10 + Math.floor(i / 100) * 9, size: 4 });
    expect(await pdfText(Buffer.from(await doc.save()))).toBeNull();
    const ok = await PDFDocument.create();
    ok.addPage([600, 800]).drawText("Commercial invoice INV-2026-0412", { x: 50, y: 700, size: 12 });
    expect((await pdfText(Buffer.from(await ok.save())))?.text).toContain("INV-2026-0412");
  });
});

describe("a read that keeps stopping the process", () => {
  let pool: Pool, close: () => Promise<void>;
  beforeAll(async () => { ({ pool, close } = await freshDb()); });
  afterAll(async () => { await close(); });

  it("is set aside after six tries, not leased again", async () => {
    const quiet = { info: () => {}, warn: () => {} };
    // leased six times, never answered: each time it took the process down before its catch ran
    await pool.query("insert into outbox (kind, ref, payload, status, attempts, next_at) values ('reader', 'D-STUCK', '{}', 'working', 6, now() - interval '1 minute')");
    expect(await drainReads(pool, null, quiet)).toBe(0);
    const row = (await pool.query<{ status: string; attempts: number }>("select status, attempts from outbox where ref = 'D-STUCK'")).rows[0];
    expect(row).toMatchObject({ status: "failed", attempts: 6 });
  });
});
