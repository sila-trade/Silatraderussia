import { beforeAll, expect, it } from "vitest";
import { accountsWorld } from "@core/demo-accounts";
import { reusedOn } from "@core/engine";
import { digest } from "@core/env";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { scenarioState } from "../src/core/fixtures";
import { shifted, showcaseCases, showcaseSeats, withShowcase } from "../src/core/showcase";

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

it("the showcase: the demo's files and one per case, as of the day it loads, each its own, seats at every company", () => {
  const cases = showcaseCases(), full = scenarioState("demo");
  const { state, seats } = accountsWorld(full, ["demo", "user"]);
  const at = Date.parse("2027-03-01T09:00:00.000Z");
  withShowcase(state, full, at, cases);
  const ids = state.shipments.map((s) => s.id);
  expect(ids.length).toBe(full.shipments.length + cases.length);
  expect(new Set(ids).size).toBe(ids.length);
  // (moved to the day: a case's walk day is the load day)
  expect(shifted({ a: "2026-10-01T09:00:00.000Z", d: "2026-10-05", n: "INV-1" }, 3)).toEqual({ a: "2026-10-04T09:00:00.000Z", d: "2026-10-08", n: "INV-1" });
  const c = cases[0], s = state.shipments.find((x) => x.id === c.n)!;
  expect(Math.abs(Date.parse(s.createdAt) - Date.parse(c.part.shipments![0].createdAt) - Math.round((at - c.now) / 86_400_000) * 86_400_000)).toBe(0);
  // (no paper of one case met again on another's file, and each history chained over its moved times)
  const mine = state.shipments.filter((y) => cases.some((k) => k.n === y.id));
  expect(mine.filter((x) => reusedOn(state, x).length).map((x) => x.id)).toEqual([]);
  for (const x of mine) {
    let prev = "0".repeat(64);
    for (const e of x.events) { expect(e.hash).toBe(digest(prev + e.at + e.action.en)); prev = e.hash; }
  }
  // (one company per name: the forwarder every walk names once, not once per case)
  const names = Object.values(state.orgs).map((o) => `${o.world ?? ""}|${JSON.stringify(o.name)}`);
  expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  // (a seat at each company of the account's world, the importer, the bank and customs among them)
  const sat = showcaseSeats(state, seats.demo).map((p) => state.people[p]?.org);
  for (const o of ["gorizont", "severny", "tpartner", "ningbo", "fts"]) expect(sat).toContain(o);
});

it("an account added to a database that has the others: its own companies and seats, nothing of anyone else's, no files", async () => {
  const { accountPart } = await import("../src/auth/password-signin");
  const { state, seats } = accountsWorld(scenarioState("demo"), ["demo", "user", "start"]);
  const part = accountPart(state, ["start"]);
  expect(Object.values(part.orgs).every((o) => o.world === "start" && o.id.startsWith("start-"))).toBe(true);
  expect(part.orgs["start-gorizont"]).toBeTruthy();
  expect(seats.start.every((p) => part.people[p])).toBe(true);
  expect(part.mandates.length).toBeGreaterThan(0);
  expect(part.papers.every((x) => part.docs[x.doc])).toBe(true);
  expect(part.shipments).toEqual([]);
});
