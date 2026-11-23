import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { RULES } from "@core/catalog";
import { resetEnv } from "@core/env";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { publishRules, rulesDrift } from "../src/reference/rules";
import { projection } from "../src/core/projection";
import { Slice } from "../src/core/slice";
import { freshDb } from "./db";

// Russia's document rules as each release carries them, published into a database that already runs: what changed
// reaches new files without a reset, and what Sila's staff decided (a rule off, a rule of their own) stays.

let pool: Pool, close: () => Promise<void>;

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
});
afterAll(async () => { await close(); });

describe("the document rules, release by release", () => {
  it("waits for a database that isn't set up yet", async () => {
    expect(await publishRules(pool)).toMatchObject({ waiting: true, added: [] });
    expect((await pool.query("select count(*)::int as n from rules")).rows[0].n).toBe(0);
  });

  it("starts production with the release's rules, the same at every post, and nothing a head set", async () => {
    await loadScenario(pool, "base");
    const posts = (await pool.query<{ id: string; data: object }>("select id, data from posts order by id")).rows;
    expect(posts.map((p) => p.id)).toEqual(["airport", "pogranichny", "novorossiysk", "spb"]);
    expect(posts.filter((p) => Object.keys(p.data).length)).toEqual([]);
    expect(await rulesDrift(pool)).toMatchObject({ rules: RULES.length, off: [], own: 0 });
    // the release is already there: nothing to publish
    expect(await publishRules(pool)).toMatchObject({ added: [], changed: [], retired: [] });
  });

  it("hands the rules out in the release's order, though an edited row moves to its table's end", async () => {
    // (on Test the edited invoice rule came last: a new file's basic documents read packing list, broker appointment,
    // commercial invoice, and where two rules ask one document the later one could name it; 7 November)
    await pool.query("update rules set data = data where id = 'B-INV'");
    const seen = await projection(pool, { kind: "seat", ws: "admin", org: "sila", person: "p-staff" });
    const ids = seen.rules.map((r) => r.id).filter((id) => RULES.some((r) => r.id === id));
    expect(ids).toEqual(RULES.map((r) => r.id).filter((id) => ids.includes(id)));
    expect(ids[0]).toBe("B-INV");
    // (and a command reads them so: what it decides follows the same first rule)
    const slice = new Slice(pool);
    await slice.base();
    expect(slice.st.rules.map((r) => r.id).filter((id) => RULES.some((r) => r.id === id))[0]).toBe("B-INV");
  });

  it("brings an older database up to this release, keeping what Sila's staff decided", async () => {
    const rule = (id: string) => pool.query<{ data: { note: { en: string }; when: object; active: boolean }; active: boolean }>("select data, active from rules where id = $1", [id]).then((r) => r.rows[0]);
    // as an older release left it: a rule it didn't have yet, one worded and scoped differently, one since retired
    await pool.query("delete from rules where id = 'G-GTEC'");
    await pool.query(`update rules set data = jsonb_set(jsonb_set(data, '{note,en}', '"Older wording"'), '{when}', '{"goods": ["meat"]}'), version = version + 1 where id = 'G-HALAL'`);
    await pool.query(`insert into rules (id, data, active) values ('G-OLD', $1, true)`, [{ ...RULES.find((r) => r.id === "G-SDS"), id: "G-OLD" }]);
    // and what Sila's staff did: a rule of their own, and published rules turned off on its rules screen
    await pool.query(`insert into rules (id, data, active) values ('R-ab12c', $1, true)`, [{ ...RULES.find((r) => r.id === "G-SDS"), id: "R-ab12c" }]);
    await pool.query(`update rules set data = data || '{"active": false, "offByAdmin": true}'::jsonb, active = false where id = 'G-CHEM'`);
    await pool.query(`update rules set data = jsonb_set(data, '{note,en}', '"Older wording"') || '{"active": false, "offByAdmin": true}'::jsonb, active = false where id = 'G-TYPE'`);
    // a rule an older release turned off when it stopped carrying it, carried again by this one (G-AGENCY on hosted,
    // retired on 13 October, carried again from 27 October)
    await pool.query(`update rules set data = jsonb_set(data, '{active}', 'false'), active = false where id = 'G-AGENCY'`);
    expect(await rulesDrift(pool)).toMatchObject({ off: ["G-HALAL", "G-TYPE", "G-GTEC"].sort((x, y) => RULES.findIndex((r) => r.id === x) - RULES.findIndex((r) => r.id === y)), retire: ["G-OLD"], back: ["G-AGENCY"], own: 1 });

    const r = await publishRules(pool);
    expect(r).toMatchObject({ added: ["G-GTEC"], changed: ["G-HALAL", "G-TYPE"], retired: ["G-OLD"], back: ["G-AGENCY"] });
    expect(await rulesDrift(pool)).toMatchObject({ off: [], retire: [], back: [], own: 1 });
    expect(await rule("G-AGENCY")).toMatchObject({ active: true });
    const halal = RULES.find((x) => x.id === "G-HALAL")!;
    expect(await rule("G-HALAL")).toMatchObject({ active: true, data: { note: halal.note, when: halal.when } });
    expect(await rule("G-GTEC")).toMatchObject({ active: true });
    expect(await rule("G-OLD")).toMatchObject({ active: false });
    // turned off by Sila's staff, it stays off, in the release's wording
    expect(await rule("G-CHEM")).toMatchObject({ active: false });
    expect(await rule("G-TYPE")).toMatchObject({ active: false, data: { note: RULES.find((x) => x.id === "G-TYPE")!.note } });
    expect(await rule("R-ab12c")).toMatchObject({ active: true });

    // a published rule applies at every post at once: the law's, with nothing for a head of post to sign (ADR 0029)
    expect((await pool.query("select data from notices where data->>'ws' = 'customs'")).rows).toEqual([]);
    // audited as Sila, and in the ledger
    const audit = (await pool.query<{ data: { who: { en: string }; what: { en: string } } }>("select data from audit order by at desc limit 1")).rows[0].data;
    expect(audit.who.en).toBe("Sila");
    expect(audit.what.en).toBe("Sila's document rules published: added G-GTEC; updated G-HALAL, G-TYPE; turned back on G-AGENCY; retired G-OLD");
    expect((await pool.query("select count(*)::int as n from ledger_events where cmd = 'publishRules'")).rows[0].n).toBeGreaterThan(0);

    // published, there's nothing more to publish
    const events = (await pool.query("select count(*)::int as n from ledger_events")).rows[0].n;
    expect(await publishRules(pool)).toMatchObject({ added: [], changed: [], retired: [], back: [] });
    expect((await pool.query("select count(*)::int as n from ledger_events")).rows[0].n).toBe(events);
  });
});
