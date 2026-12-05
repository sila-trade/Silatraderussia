import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Every migration runs, at a deploy, on a database that holds data (Production's since 2 November): a step that only
// works on an empty table stops the deploy there. The tests' database is always new, so they never meet it (the gap
// audit of 7 November); this reads each migration for the steps that fail on a table with rows.

const dir = path.resolve(new URL("..", import.meta.url).pathname, "drizzle");
const files = fs.readdirSync(dir).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort();
const statements = (f: string) => fs.readFileSync(path.join(dir, f), "utf8").split("--> statement-breakpoint").map((s) => s.trim()).filter(Boolean);

/** what in one migration would fail on a table an earlier migration made, once it has rows */
function unsafe(sqls: string[], made: Set<string>): string[] {
  const here = new Set<string>(), filled = new Set<string>(), out: string[] = [];
  for (const s of sqls) {
    const created = /^CREATE TABLE (?:IF NOT EXISTS )?"(\w+)"/i.exec(s)?.[1];
    if (created) here.add(created);
    const updated = /^UPDATE "(\w+)"/i.exec(s)?.[1];
    if (updated) filled.add(updated);
    const old = (t: string) => made.has(t) && !here.has(t);
    // a column that must have a value, with none given for the rows already there
    for (const m of s.matchAll(/ALTER TABLE "(\w+)" ADD COLUMN "(\w+)" ([^;]*)/gi)) {
      if (old(m[1]) && /NOT NULL/i.test(m[3]) && !/DEFAULT/i.test(m[3])) out.push(`${m[1]}.${m[2]}: NOT NULL with no DEFAULT`);
    }
    // a column made required without its rows given a value first in the same migration
    for (const m of s.matchAll(/ALTER TABLE "(\w+)" ALTER COLUMN "(\w+)" SET NOT NULL/gi)) {
      if (old(m[1]) && !filled.has(m[1])) out.push(`${m[1]}.${m[2]}: SET NOT NULL with no UPDATE before it`);
    }
  }
  for (const t of here) made.add(t);
  return out;
}

describe("the migrations, on a database with data", () => {
  it("none adds a required column with no value for the rows already there", () => {
    const made = new Set<string>(), found: string[] = [];
    for (const f of files) found.push(...unsafe(statements(f), made).map((x) => `${f}: ${x}`));
    expect(found).toEqual([]);
    expect(made.size).toBeGreaterThan(20);
  });
  it("finds such a step (the check itself)", () => {
    const made = new Set(["users"]);
    expect(unsafe(['ALTER TABLE "users" ADD COLUMN "tier" text NOT NULL;'], made)).toEqual(["users.tier: NOT NULL with no DEFAULT"]);
    expect(unsafe(['ALTER TABLE "users" ADD COLUMN "tier" text DEFAULT \'basic\' NOT NULL;'], made)).toEqual([]);
    expect(unsafe(['ALTER TABLE "users" ALTER COLUMN "lang" SET NOT NULL;'], made)).toEqual(["users.lang: SET NOT NULL with no UPDATE before it"]);
    expect(unsafe(['UPDATE "users" SET "lang" = \'en\' WHERE "lang" IS NULL;', 'ALTER TABLE "users" ALTER COLUMN "lang" SET NOT NULL;'], made)).toEqual([]);
    // (a table made in the same migration has no rows yet)
    expect(unsafe(['CREATE TABLE "notes" ("id" text PRIMARY KEY);', 'ALTER TABLE "notes" ADD COLUMN "body" text NOT NULL;'], made)).toEqual([]);
  });
  it("each from 0039 on can be taken back: its down beside it (AR-07, db/migrate.ts migrateDown)", () => {
    expect(files.filter((f) => f >= "0039_" && !fs.existsSync(path.join(dir, "down", f)))).toEqual([]);
  });
});
