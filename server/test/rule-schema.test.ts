import { describe, expect, it } from "vitest";
import { RULES } from "@core/catalog";
import { REGISTRY } from "../src/core/registry";

// The command that adds a document rule takes every rule Sila's own catalog holds: its lists are the core's, never a
// hand copy that drifts from them.

describe("a document rule", () => {
  it("as the catalog holds it, is one the add-rule command takes", () => {
    const failed = RULES.map(({ id, active: _active, ...r }) => ({ id, ok: REGISTRY.addRule!.args.safeParse([r]) }))
      .filter((x) => !x.ok.success).map((x) => `${x.id}: ${x.ok.error?.issues[0]?.path.join(".")} ${x.ok.error?.issues[0]?.message}`);
    expect(failed).toEqual([]);
  });
});
