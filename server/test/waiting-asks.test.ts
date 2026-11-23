import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { isDeclared } from "@core/engine";
import { clock, resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { isLicensed } from "@core/roles";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The owner, 3 November: every screen shows exactly where the file stands, so the next step is clear. What a party
// asked others for and still waits on is on its step: with nothing of its own to do, the oldest ask leads; with a step
// of its own, a line under it for each.

const AT = "2026-10-01T09:00:00.000Z", FILE = "SF-26-0415";
const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
const ar = { L: (x: { ar: string }) => x.ar, tx: (_: string, a: string) => a, lang: "ar" as const };
let st: State;
const planOf = (org: string, w: object = words) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === FILE)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org && !x.left)!;
  return planFor(s, { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: isLicensed(p), st: v } as never, clock(), w as never);
};
const file = () => st.shipments.find((s) => s.id === FILE)!;
const imp = { org: "kap", person: "p-kap" };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("what a party asked for and still waits on", () => {
  // (the seed's file: Sila's checks sent the supplier's bill of lading back, undated; under the
  // credit the importer waits for the presentation to its bank)
  it("Sila's checks sending documents back: the importer waits on the supplier's corrections, the presentation under them", () => {
    const p = planOf("kap");
    expect(p).toMatchObject({ tone: "wait", title: "Waiting for Siam Tyre Industry to correct the bill of lading" });
    expect(p.body).toMatch(/^What to correct: The consignee on the B\/L/);
    expect(p.primary).toMatchObject({ kind: "message", org: "siam" });
    expect(p.also).toEqual(["Waiting for Siam Tyre Industry to present its documents"]);
    expect(planOf("kap", ar).title).toMatch(/^بانتظار تصحيح سند الشحن من /);
  });

  it("a document the importer sends back leads, dated, with what to correct", () => {
    const inv = file().checklist.find((i) => i.type === "INV" && !!i.doc)!;
    COMMANDS.returnItem(st, imp, FILE, inv.key, { en: "Wrong HS code on line 1", ar: "رمز خاطئ في السطر 1" });
    expect(file().checklist.find((i) => i.key === inv.key)?.returnedAt).toBe(AT);
    const p = planOf("kap");
    expect(p).toMatchObject({ tone: "wait", title: "Waiting for Siam Tyre Industry to correct the commercial invoice" });
    expect(p.body).toMatch(/^What to correct: Wrong HS code on line 1\./);
    expect(p.also?.[0]).toBe("Waiting for Siam Tyre Industry to correct the bill of lading");
  });

  it("a document asked of the supplier leads, dated", () => {
    COMMANDS.askDocument(st, imp, FILE, "OTHER", "siam", "Test report");
    const p = planOf("kap");
    expect(p).toMatchObject({ tone: "wait", title: "Waiting for Siam Tyre Industry to send the test report" });
    expect(p.body).toMatch(/^You asked for it today\./);
    expect(p.primary).toMatchObject({ kind: "message", org: "siam" });
  });

  it("the credit's amendment, asked of the bank", () => {
    const lc = file().checklist.find((i) => i.type === "LC")!;
    COMMANDS.returnItem(st, imp, FILE, lc.key, { en: "Extend the latest shipment date to 30 Nov", ar: "تمديد آخر موعد للشحن" });
    const p = planOf("kap");
    expect(p).toMatchObject({ tone: "wait", title: "Waiting for Severny Kapital Bank to amend the letter of credit" });
    expect(p.body).toMatch(/^You asked for: Extend the latest shipment date to 30 Nov\./);
  });

  it("the broker named by e-mail, until it registers and accepts", () => {
    delete file().broker;
    COMMANDS.appointBrokerByEmail(st, imp, "new.broker@example.com", false, FILE);
    const p = planOf("kap"), all = [p.title, ...(p.also ?? [])].join(" | ");
    expect(all).toMatch(/Waiting for new\.broker@example\.com to register on Sila/);
  });

  it("an importer with a step of its own keeps it: what it waits on is a line under it", () => {
    const planIn = (id: string, org: string) => { const w = viewFor(st, org), o = w.orgs[org], p = Object.values(w.people).find((x) => x.org === org && !x.left)!;
      return planFor(w.shipments.find((x) => x.id === id)!, { ws: "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: isLicensed(p), st: w } as never, clock(), words as never); };
    // (a file still collecting: once declared, nothing more is asked of anyone on it)
    const s = st.shipments.find((x) => !x.cancelled && !isDeclared(x) && x.exporter && planIn(x.id, x.importer).tone === "do" && !planIn(x.id, x.importer).also)!;
    const before = planIn(s.id, s.importer);
    const person = Object.values(st.people).find((x) => x.org === s.importer && !x.left)!;
    COMMANDS.askDocument(st, { org: s.importer, person: person.id }, s.id, "OTHER", s.exporter, "Calibration certificate");
    const after = planIn(s.id, s.importer);
    expect(after.title).toBe(before.title);
    expect(after.also).toEqual([expect.stringMatching(/^Waiting for .* to send the calibration certificate · asked today$/)]);
  });

  it("with a step of its own, what it waits on is a line under it", () => {
    const v = viewFor(st, "gorizont"), id = v.shipments.find((s) => s.importer === "gorizont" && !s.cancelled)!.id;
    const of = () => { const w = viewFor(st, "gorizont"), o = w.orgs.gorizont, p = Object.values(w.people).find((x) => x.org === "gorizont" && !x.left)!;
      return planFor(w.shipments.find((x) => x.id === id)!, { ws: "trade", org: o, person: p, actor: { org: "gorizont", person: p.id }, admin: true, licensed: isLicensed(p), st: w } as never, clock(), words as never); };
    const before = of();
    // (before the ask, nothing names it: a line under the step may name another wait, the supplier's answer to the order)
    expect(`${before.title} ${before.body} ${before.also?.join(" ") ?? ""}`).not.toMatch(/test report/i);
    const s = st.shipments.find((x) => x.id === id)!, owner = s.exporter;
    COMMANDS.askDocument(st, { org: "gorizont", person: "p-sokolova" }, id, "OTHER", owner, "Test report");
    const after = of();
    // (the step names it already, among what the supplier sends once it accepts the order: no line repeats it)
    expect(`${after.title} ${after.body} ${after.also?.join(" ") ?? ""}`).toMatch(/test report/i);
    if (before.tone === "do" || before.tone === "fix") expect(after.title).toBe(before.title);
  });
});
