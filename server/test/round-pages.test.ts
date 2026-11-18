import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { remindInPages } from "../src/ops/round";
import { REMINDED } from "../src/core/registry";
import { freshDb } from "./db";
import { dbState } from "./state";

// The daily reminders a page of files at a time (security finding O4, ops/round.ts): the same reminders as one command
// over every open file, each page once a day.

let pool: Pool, close: () => Promise<void>;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  // two open files on different pages with the same invoice number, the second with a document due: the reuse check
  // loads it beside the first one's page (read only), and only its own page reminds it
  const st = await dbState(pool);
  const ids = (await pool.query<{ id: string }>(`select id from shipments where ${REMINDED} order by id`)).rows.map((r) => r.id);
  const inv = (id: string) => st.shipments.find((s) => s.id === id)!.checklist.find((i) => i.type === "INV" && i.doc)?.doc;
  const owes = (id: string) => st.shipments.find((s) => s.id === id)!.checklist.some((i) => (i.state === "to_submit" || i.state === "needs_correction") && !!i.dueAt && Date.parse(i.dueAt) - Date.now() < 2 * 86_400_000);
  const due = ids.find((id) => inv(id) && owes(id))!;
  const other = ids.find((id) => inv(id) && Math.floor(ids.indexOf(id) / 2) !== Math.floor(ids.indexOf(due) / 2))!;
  expect([due, other].every(Boolean)).toBe(true);
  await pool.query("update docs set number = $1, data = jsonb_set(data, '{number}', to_jsonb($1::text)) where id = $2", [st.docs[inv(due)!].number, inv(other)]);
});
afterAll(async () => { await close(); });

describe("the daily reminders in pages", () => {
  it("remind whoever owes a document due soon or overdue, page after page, and only once a day", async () => {
    const before = await dbState(pool);
    const due = before.shipments.filter((s) => !s.cancelled && s.declaration.state !== "released")
      .flatMap((s) => s.checklist.filter((i) => (i.state === "to_submit" || i.state === "needs_correction") && !!i.dueAt && Date.parse(i.dueAt) - Date.now() < 2 * 86_400_000).map((i) => ({ s, i })));
    expect(due.length).toBeGreaterThan(0);
    // pages of two files: several pages for the scenario's open files
    const r = await remindInPages(pool, "day-p", { publicUrl: "http://localhost:8080" }, 2);
    expect(r.pages).toBe(Math.max(1, Math.ceil(r.files / 2)));
    expect(r.pages).toBeGreaterThan(2);
    const st = await dbState(pool);
    for (const { s, i } of due) expect(st.shipments.find((x) => x.id === s.id)!.checklist.find((x) => x.key === i.key)!.remindedAt, `${s.id} ${i.key}`).toBeTruthy();
    // the same day again (a restart mid-round): every page is taken as done, nothing sent twice
    const again = await remindInPages(pool, "day-p", { publicUrl: "http://localhost:8080" }, 2);
    expect(again.shipments).toEqual([]);
    const after = await dbState(pool);
    expect([after.mails.length, after.notices.length]).toEqual([st.mails.length, st.notices.length]);
  });
});
