import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// A test that resets the shared settings (env.ts resetEnv) is back on the demo's: documents made up, the forms' rules
// skipped (actions.ts formStated). The tests hold the server's rules, as the real product runs: each one that resets
// switches made-up data off again (setEnv({ fabricate: false }), or the server's settings in full), after building its
// fixture where it builds one from the demo's seed. Twenty did not, and passed on what the server refuses (D599).

const DIR = path.dirname(new URL(import.meta.url).pathname);

describe("the tests run on the server's rules", () => {
  it("every test that resets the settings switches made-up data off again", () => {
    const left = fs.readdirSync(DIR).filter((f) => f.endsWith(".test.ts") && f !== "server-rules.test.ts")
      .filter((f) => { const src = fs.readFileSync(path.join(DIR, f), "utf8"); return /resetEnv\(\)/.test(src) && !/installServerEnv\(\)|fabricate: false/.test(src); });
    expect(left).toEqual([]);
  });
});
