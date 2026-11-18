import { appendFileSync } from "node:fs";
import { expect, it } from "vitest";
import { COMMANDS, Missing } from "@core/actions";
import type { Actor } from "@core/policy";
import { Refused } from "../../web/src/lib/sila/refuse";
import type { State } from "@core/types";
import { wsOfKind } from "../src/http/caller";
import { REGISTRY } from "../src/core/registry";
import { outsiders } from "./outsiders";

// No company acts on a file it has no part in (docs/build/MVP-PLAN.md Step 8). The server leaves that to each command's
// own rule (core/execute.ts answers the refusal as a file that doesn't exist), so a command that forgets its rule is a
// hole. Every command the picked walks give on a file, as they give it, is tried again on a copy of the state by each
// company with no part in that file: another importer, a brokerage not on it, a supplier, forwarder, line or bank not on
// it, and customs while the file isn't shared with it. Each must be refused; none may change the copy or crash.

type Finding = { command: string; file: string; org: string; kind: string; how: string };
const findings: Finding[] = [];
const tried = new Map<string, number>();
const once = new Set<string>();

for (const [name, fn] of Object.entries(COMMANDS)) {
  const spec = REGISTRY[name as keyof typeof REGISTRY];
  // the server's own commands are never anyone's to give
  if (!spec || spec.system) continue;
  (COMMANDS as Record<string, unknown>)[name] = (st: State, a: Actor | null, ...rest: unknown[]) => {
    const fileId = typeof rest[0] === "string" ? rest[0] : undefined;
    const file = a && fileId ? st.shipments.find((x) => x.id === fileId) : undefined;
    if (a && fileId && file) {
      for (const o of outsiders(st, fileId)) {
        const kind = st.orgs[o.org].kind;
        // a command for another workspace is refused before it runs (core/execute.ts parseArgs)
        if (spec.ws && !spec.ws.includes(wsOfKind(kind))) continue;
        // (once for each company, command and step of the file: a party's screen offers one command many ways at a step
        // (a document of each kind, from each company), and a rule that forgets who may act fails the first of them; each
        // way again costs a copy of the whole state per company, which made these files the release run's longest)
        const step = `${name}|${o.org}|${fileId}|${file.events.length}`;
        if (once.has(step)) continue;
        once.add(step);
        tried.set(name, (tried.get(name) ?? 0) + 1);
        const copy = structuredClone(st);
        try {
          (fn as (st: State, a: Actor, ...r: unknown[]) => unknown)(copy, o, ...rest);
          findings.push({ command: name, file: fileId, org: o.org, kind, how: "allowed" });
        } catch (e) {
          if (!(e instanceof Refused) && !(e instanceof Missing)) findings.push({ command: name, file: fileId, org: o.org, kind, how: `crashed: ${(e as Error).message.slice(0, 120)}` });
        }
      }
    }
    return (fn as (st: State, a: Actor | null, ...r: unknown[]) => unknown)(st, a, ...rest);
  };
}

// the share of the picked walks (every payment, form of bill and timing) the file loading this one set ("picked:1/4",
// journeys-outsiders-<k>.test.ts), or the walks SILA_OUTSIDERS names ("turns:1/4"): the parties as they act
if (process.env.SILA_OUTSIDERS) (globalThis as { journeys?: string }).journeys = process.env.SILA_OUTSIDERS;
const share = (globalThis as { journeys?: string }).journeys?.startsWith("picked:");
// (every party's screen at every step of these walks is checked here too, and every act a screen offers, which the sweep
// tries by each outsider: journeys.test.ts, run as it stands, walks them all only for what they reach together)
await import("./journeys.test");

it("no company acts on a file it has no part in, whatever command it gives", () => {
  // (the commands tried, for whoever widens the sweep: SILA_OUTSIDERS_REPORT=<file>)
  if (process.env.SILA_OUTSIDERS_REPORT) appendFileSync(process.env.SILA_OUTSIDERS_REPORT, `${[...tried.keys()].join("\n")}\n`);
  const once = [...new Map(findings.map((f) => [`${f.command}|${f.kind}|${f.how}`, f])).values()];
  expect(once.map((f) => `${f.command} by a ${f.kind} (${f.org}) on ${f.file}: ${f.how}`)).toEqual([]);
  // the sweep reached the commands the walks give (the picked walks give the most; a share of them, or a set of the
  // others, fewer)
  expect(tried.size).toBeGreaterThan(process.env.SILA_OUTSIDERS || share ? 20 : 30);
});
