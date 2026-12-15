import fs from "node:fs";
import { expect } from "vitest";
import { COMMANDS } from "@core/actions";
import { afterFilingOn, agenciesAct, agenciesOn, clock, eblOn, inSandbox } from "@core/env";
import { REGISTRY } from "../src/core/registry";

// With SILA_RECORD=<dir> (walk-commands.test.ts): every command a rules test uses, the walks' among them, records its
// first successful use, with the whole state just before it, for the server to run again from the same state. Loaded as
// a setup file for that run alone (vitest.config.ts, only with SILA_RECORD).

const RECORD = process.env.SILA_RECORD;
if (RECORD) {
  const all = COMMANDS as unknown as Record<string, (...a: unknown[]) => unknown>;
  for (const [name, f] of Object.entries(all)) {
    if ((f as { recorded?: true }).recorded) continue;
    const wrapped = (...a: unknown[]) => {
      const out = `${RECORD}/${name}.json`;
      // (a use the server would refuse at its door, a test's made-up value, isn't one it runs: a later use is recorded)
      const spec = (REGISTRY as Record<string, { args: { safeParse: (v: unknown) => { success: boolean } } } | undefined>)[name];
      // (nor the audit's proofs, test/zz-audit: they are its acceptance and record no command a walk doesn't; CI's coverage
      // run records with them in, for walk-commands.test.ts after it: audit SR-10)
      if (fs.existsSync(out) || (spec && !spec.args.safeParse(a.slice(2)).success) || expect.getState().testPath?.includes("/zz-audit/")) return f(...a);
      const before = JSON.stringify({ name, actor: a[1] ?? null, args: a.slice(2), now: clock(),
        env: { agenciesAct: agenciesAct(), agencies: agenciesOn(), afterFiling: afterFilingOn(), ebl: eblOn(), sandbox: inSandbox() }, state: a[0] });
      // (never the demo's stand-ins, `fabricate`: both runs take the server's own setting, as hosted does)
      const r = f(...a);
      // (the first test to use it keeps it)
      try { fs.writeFileSync(out, before, { flag: "wx" }); } catch { /* kept theirs */ }
      return r;
    };
    (wrapped as { recorded?: true }).recorded = true;
    all[name] = wrapped;
  }
}
