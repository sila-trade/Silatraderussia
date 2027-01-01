import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { REGISTRY } from "../src/core/registry";

// Every command's data needs (core/registry.ts `need`) read only what its arguments must carry: a field its schema leaves
// optional may be absent, and the need is worked out without it. A broker recording a client by its name and e-mail
// alone (the owner, c30) was refused with "Sila couldn't save this", because the need read the client's ИНН, which the
// form doesn't ask (the real shipments' run, 1 January 2027). Held here over every command, with the least each takes.

type Def = { type: string; [k: string]: unknown };
const def = (s: z.ZodType): Def => (s as unknown as { _zod: { def: Def } })._zod.def;
const STRINGS = ["x", "1", "0000000000", "2026-10-01", "2026-10-01T00:00:00.000Z", "SF-26-01001", "a@b.example", "RU", "USD", "spb", "0417/00", "a".repeat(64), "1127847518809"];

/** The least value a schema takes: every optional field left out; undefined when none is found. */
function least(s: z.ZodType, depth = 0): unknown {
  if (depth > 12) return undefined;
  const d = def(s);
  const ok = (v: unknown) => (s as z.ZodType).safeParse(v).success;
  switch (d.type) {
    case "tuple": { const out: unknown[] = []; for (const it of d.items as z.ZodType[]) { if (def(it).type === "optional") break; out.push(least(it, depth + 1)); } return out; }
    case "object": { const o: Record<string, unknown> = {}; for (const [k, v] of Object.entries(d.shape as Record<string, z.ZodType>)) if (def(v).type !== "optional") o[k] = least(v, depth + 1); return o; }
    case "optional": case "nullable": case "default": case "prefault": case "readonly": case "catch": return least(d.innerType as z.ZodType, depth + 1);
    case "pipe": return least(d.in as z.ZodType, depth + 1);
    case "lazy": return least((d.getter as () => z.ZodType)(), depth + 1);
    case "string": return STRINGS.find(ok);
    case "number": case "int": return [0, 1, 2026].find(ok);
    case "boolean": return false;
    case "enum": return Object.values(d.entries as Record<string, unknown>)[0];
    case "literal": return (d.values as unknown[])[0];
    case "array": return [];
    case "record": return {};
    case "union": for (const o of d.options as z.ZodType[]) { const v = least(o, depth + 1); if (o.safeParse(v).success) return v; } return undefined;
    default: return undefined;
  }
}

describe("a command's data needs read nothing its arguments may leave out", () => {
  it("every command, with the least its schema takes", () => {
    const actor = { org: "gorizont", person: "p-sokolova" };
    const broken: string[] = []; let run = 0;
    for (const [name, spec] of Object.entries(REGISTRY)) {
      const args = least(spec!.args as z.ZodType);
      if (!(spec!.args as z.ZodType).safeParse(args).success) continue;
      run++;
      try { spec!.need(args as never, actor as never, undefined as never); } catch (e) { broken.push(`${name}: ${(e as Error).message}`); }
    }
    expect(broken).toEqual([]);
    // (the least arguments are found for nearly every command; one whose schema this can't fill is left to its walk)
    expect(run).toBeGreaterThan(150);
  });
});
