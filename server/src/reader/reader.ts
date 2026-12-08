import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import type { Entered } from "@core/actions";
import { entryKind } from "@core/catalog";
import type { Doc, DocType } from "@core/types";
import type { Config } from "../config";
import { execute, HttpError, systemCaller } from "../core/execute";
import { readBlob } from "../core/blobs";
import { readWithClaude, Unreadable, type ReaderConfig } from "./claude";
import { compare, prefill, sureReads, type Reading } from "./fields";
import type { OcrConfig } from "./ocr";
import { pagesRead, readWithRules, RULES_VERSION, splitOf, titleIn } from "./rules";
import { Unfinished } from "./text";
import { isWorkbook } from "../lib/workbook";
import { engineLimits, inBackground } from "./engine";

// The reader in Sila (research/21, docs/adr/0012). Sila's own reader reads a PDF's text, or a scan's through Sila's
// OCR, by fixed rules on its server (reader/rules.ts: nothing leaves it) onto the sender's form for every type, unless
// Sila sets a type back to the background. A model reader (Claude, through an in-country gateway) is off unless
// configured, and reads onto the form only a type whose readings have agreed with what senders state often enough, over
// enough documents. Every document a sender states from an uploaded file is read in the background and compared, field
// by field, with what the sender stated and signed: that is how either reader is measured. The sender asks for the
// reading (Autofill) and checks every field it fills; one read with low confidence is marked. Readings are kept by the
// file's fingerprint and the reader's version, so a file is read once.

/** The version of the fields and the instructions: a change makes a new reader, measured from scratch. */
export const FIELDS_VERSION = "v11";
export type ReaderCtx = { engine: "rules" | "claude"; cfg?: ReaderConfig; ocr?: OcrConfig; id: string; bar: number; min: number; checkBelow: number; fetcher?: typeof fetch;
  /** how long the sender's Autofill waits on a reading before the form says Sila is reading it (QA RD-10) */
  waitMs?: number };

export function readerFrom(c: Config): ReaderCtx {
  // with the OCR, a scan read before as unreadable is read again: the reader's name says it reads scans
  const ocr: OcrConfig | undefined = c.READER_OCR_URL ? { url: c.READER_OCR_URL, token: c.READER_OCR_TOKEN } : c.READER_OCR === "local" ? { local: true } : undefined;
  engineLimits({ pages: c.READER_OCR_PAGES, atOnce: c.READER_OCR_AT_ONCE });
  const waitMs = c.READER_WAIT_SECONDS * 1000;
  if (c.READER_PROVIDER === "claude" && c.ANTHROPIC_API_KEY) return {
    engine: "claude", cfg: { apiKey: c.ANTHROPIC_API_KEY, model: c.READER_MODEL, baseUrl: c.ANTHROPIC_BASE_URL, version: FIELDS_VERSION }, ocr,
    id: `claude:${c.READER_MODEL}:${FIELDS_VERSION}`, bar: c.READER_BAR, min: c.READER_MIN, checkBelow: c.READER_CHECK_BELOW, waitMs,
  };
  return { engine: "rules", ocr, id: rulesId(ocr), bar: c.READER_BAR, min: c.READER_MIN, checkBelow: c.READER_CHECK_BELOW, waitMs };
}
const rulesId = (ocr?: OcrConfig) => `rules:${RULES_VERSION}${ocr ? "+ocr" : ""}:${FIELDS_VERSION}`;
/** Where a type's readings go unless Sila chose: Sila's own reader onto the form, a model's to the background. */
// Autofill is on for every document type from the first document, whatever reads it: the sender checks each field
// (research/21 §4); Sila may set a type back to measuring only
const byDefault = (_r: ReaderCtx) => "prefill" as const;

type Row = { id: string; reading: Reading | null; error: string | null };

/** The file read as this type: from the readings already made, or read now (and kept). */
export async function readFile(pool: Pool, r: ReaderCtx, sha256: string, type: DocType): Promise<Row> {
  const kept = (await pool.query<Row>("select id, reading, error from readings where sha256 = $1 and type = $2 and reader = $3", [sha256, type, r.id])).rows[0];
  if (kept) return kept;
  const file = await readBlob(pool, sha256);
  if (!file) throw new HttpError(404, "not_found");
  const { bytes, mime } = file;
  const id = randomUUID();
  try {
    // (a workbook's cells are read by Sila's own rules, whoever reads the rest: a model takes pictures and PDFs)
    const read = r.engine === "claude" && !isWorkbook(mime) ? await readWithClaude(r.cfg!, type, bytes, mime, r.fetcher) : await readWithRules(type, bytes, r.ocr, r.fetcher);
    await pool.query("insert into readings (id, sha256, type, reader, reading, ms, tokens) values ($1, $2, $3, $4, $5, $6, $7) on conflict do nothing", [id, sha256, type, r.id, read.reading, read.ms, ("tokens" in read && read.tokens) || null]);
  } catch (e) {
    // a file the reader can't take is kept as such (and not tried again); anything else is tried again later
    if (!(e instanceof Unreadable)) throw e;
    await pool.query("insert into readings (id, sha256, type, reader, error) values ($1, $2, $3, $4, $5) on conflict do nothing", [id, sha256, type, r.id, e.message]);
  }
  return (await pool.query<Row>("select id, reading, error from readings where sha256 = $1 and type = $2 and reader = $3", [sha256, type, r.id])).rows[0];
}

/** What a stored document states, in the form's terms (what the sender confirmed and signed). */
const stated = (d: Doc): Entered => ({ ...d, issuingBody: d.issuingBody?.en, pol: d.pol?.en, pod: d.pod?.en } as unknown as Entered);

/** The background job for a document just stated from a file: read the file, compare, keep the outcome. */
export async function measure(pool: Pool, r: ReaderCtx | null, docId: string): Promise<string> {
  if (!r) return "OFF";
  const d = (await pool.query<{ data: Doc }>("select data from docs where id = $1", [docId])).rows[0]?.data;
  if (!d?.file?.sha256 || !entryKind(d.type)) return "SKIP";
  const row = await readFile(pool, r, d.file.sha256, d.type);
  if (!row.reading) return "UNREADABLE";
  const o = compare(d.type, row.reading, stated(d));
  await pool.query("update readings set doc = $2, outcome = $3, agreed = $4, total = $5, compared_at = now() where id = $1", [row.id, docId, o.fields, o.agreed, o.total]);
  // what it read sure that the sender stated otherwise stays on the document, for customs to see (core: fileRead)
  const sure = sureReads(row.reading, r.checkBelow);
  if (Object.keys(sure).length) await execute(pool, systemCaller(), "fileRead", [docId, sure], `file-read:${docId}:${r.id}`);
  return `${o.agreed}/${o.total}`;
}

export type TypeStats = { type: string; mode: "shadow" | "prefill"; documents: number; agreed: number; total: number; rate: number | null; cleared: boolean };

/** How the reader performs, per document type: documents compared, fields agreed of all, and whether it cleared the bar. */
export async function stats(pool: Pool, r: ReaderCtx | null): Promise<{ on: boolean; reader: string | null; bar: number; min: number; types: TypeStats[] }> {
  const rows = r ? (await pool.query<{ type: string; documents: number; agreed: number; total: number }>(
    "select type, count(*)::int as documents, coalesce(sum(agreed), 0)::int as agreed, coalesce(sum(total), 0)::int as total from readings where reader = $1 and compared_at is not null group by type order by type", [r.id])).rows : [];
  const modes = new Map((await pool.query<{ type: string; mode: "shadow" | "prefill" }>("select type, mode from reader_types")).rows.map((x) => [x.type, x.mode]));
  const bar = r?.bar ?? 1, min = r?.min ?? 1;
  const types = [...new Set([...rows.map((x) => x.type), ...modes.keys()])].sort().map((type) => {
    const s = rows.find((x) => x.type === type) ?? { documents: 0, agreed: 0, total: 0 };
    const rate = s.total ? s.agreed / s.total : null;
    return { type, mode: modes.get(type) ?? (r ? byDefault(r) : "shadow"), documents: s.documents, agreed: s.agreed, total: s.total, rate, cleared: rate !== null && rate >= bar && s.documents >= min };
  });
  return { on: !!r, reader: r?.id ?? null, bar, min, types };
}

/** Sila sets a type back to measuring only, or onto senders' forms again (where every type starts). */
export async function setMode(pool: Pool, _r: ReaderCtx | null, type: DocType, mode: "shadow" | "prefill", by: string) {
  if (!entryKind(type)) throw new HttpError(422, "nothing_to_read");
  await pool.query("insert into reader_types (type, mode, changed_by) values ($1, $2, $3) on conflict (type) do update set mode = $2, changed_by = $3, changed_at = now()", [type, mode, by]);
}

/** For the sender's form: the file read as this type when the type is read onto the form; nothing otherwise. */
export async function forForm(pool: Pool, r: ReaderCtx | null, sha256: string, type: DocType) {
  // Sila's own rules read any type (one with no form of its own for its number and date); a model only the forms' types
  if (!r || (!entryKind(type) && r.engine !== "rules")) return { mode: "off" as const };
  const mode = (await pool.query<{ mode: string }>("select mode from reader_types where type = $1", [type])).rows[0]?.mode ?? byDefault(r);
  if (mode !== "prefill") return { mode: "shadow" as const };
  // one reading of a file at a time, whoever asks: a sender asking again joins the reading under way (QA RD-10)
  const key = `${r.id}:${sha256}:${type}`;
  let reading = underWay.get(key);
  if (!reading) {
    // a model out of reach as the sender presses Autofill: Sila's own rules read the file instead, as they read every type
    // (it read "Sila doesn't read this kind of document" on a first-time run, 7 November)
    reading = readFile(pool, r, sha256, type).catch((e) => {
      if (r.engine === "rules" || e instanceof HttpError) throw e;
      return readFile(pool, { ...r, engine: "rules", cfg: undefined, id: rulesId(r.ocr) }, sha256, type);
    }).catch((e) => {
      // (the OCR stopped before it finished: nothing kept, the sender told to try again later: QA RD-13)
      if (e instanceof Unfinished) return null;
      throw e;
    }).finally(() => underWay.delete(key));
    underWay.set(key, reading);
    reading.catch(() => {});
  }
  // a scan read slowly (minutes on a small server) holds no request open: past the wait, the form says Sila is reading
  // it and asks again, and the reading goes on (QA RD-10)
  let timer: NodeJS.Timeout | undefined;
  const row = await Promise.race([reading, new Promise<"reading">((res) => { timer = setTimeout(() => res("reading"), r.waitMs ?? 25_000); })]).finally(() => clearTimeout(timer));
  if (row === "reading") return { mode: "prefill" as const, pending: true };
  if (!row) return { mode: "prefill" as const, unfinished: true };
  if (!row.reading) return { mode: "prefill" as const, unreadable: true };
  // (the document's own title, for the form to say when the file names another document: rules.ts titleOf)
  const blob = await readBlob(pool, sha256).catch(() => null);
  const title = blob ? await titleOfFile(r, sha256, blob.bytes) : undefined;
  // (a file longer than Sila reads: the sender told which pages it read, QA RD-08)
  const pages = blob ? await pagesRead(blob.bytes) : undefined;
  // (a PDF that holds several documents: where each begins, for the sender to confirm the split)
  const split = blob ? await splitOf(blob.bytes) : undefined;
  return { mode: "prefill" as const, reading: row.id, ...prefill(row.reading, r.checkBelow), ...(title ? { title } : {}), ...(pages ? { pages } : {}), ...(split ? { split } : {}) };
}

/** the readings under way, by reader, file and type */
const underWay = new Map<string, Promise<Row | null>>();

/** a file's title by its OCR, once per file while the server runs: a scan's is read again on every Autofill otherwise */
const titles = new Map<string, DocType | undefined>();
async function titleOfFile(r: ReaderCtx, sha256: string, bytes: Buffer): Promise<DocType | undefined> {
  if (titles.has(sha256)) return titles.get(sha256);
  // (an OCR that couldn't finish: no title this time, asked again next time)
  const title = await titleIn(bytes, r.ocr, r.fetcher).catch(() => null);
  if (title === null) return undefined;
  if (titles.size >= 1000) titles.clear();
  titles.set(sha256, title);
  return title;
}
export type Log = { info: (o: object, m?: string) => void; warn: (o: object, m?: string) => void };

/** Measure the documents that are due, one at a time, each leased while it runs. Off: they are set aside as skipped. */
export async function drainReads(pool: Pool, r: ReaderCtx | null, log: Log, max = 5): Promise<number> {
  let n = 0;
  // a read leased six times that never came back (it stopped the process each time) is set aside, not tried forever
  await pool.query("update outbox set status = 'failed', last_error = 'the read stopped before it finished, six times' where kind = 'reader' and status = 'working' and attempts >= 6 and next_at <= now()");
  for (; n < max; n++) {
    const row = (await pool.query<{ id: number; ref: string; attempts: number }>(
      "update outbox set status = 'working', attempts = attempts + 1, next_at = now() + interval '10 minutes' where id = (select id from outbox where kind = 'reader' and status in ('pending', 'working') and attempts < 6 and next_at <= now() order by id limit 1 for update skip locked) returning id, ref, attempts")).rows[0];
    if (!row) break;
    try {
      // (nobody waits on it: a sender's read goes first, QA RD-10)
      const code = await inBackground(() => measure(pool, r, row.ref));
      await pool.query("update outbox set status = $2, sent_at = now(), last_error = null, payload = payload || $3 where id = $1", [row.id, code === "OFF" ? "skipped" : "sent", { code }]);
      if (code !== "OFF") log.info({ doc: row.ref, code }, "reader");
    } catch (e) {
      const msg = String((e as Error).message).slice(0, 500);
      await pool.query("update outbox set status = $2, last_error = $3, next_at = now() + ($4 || ' seconds')::interval where id = $1", [row.id, row.attempts >= 6 ? "failed" : "pending", msg, String(Math.min(3600, 2 ** row.attempts * 30))]);
      log.warn({ doc: row.ref, err: msg, attempts: row.attempts }, "reader");
    }
  }
  return n;
}
