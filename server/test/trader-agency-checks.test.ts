import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { recheck } from "@core/engine";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Doc, Shipment, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The agencies' rules on the documents, checked for the trade before the goods ship: the sender of a paper that isn't
// for these goods gets it back to put right, so PAFN and PAI don't flag at the port what Sila could tell the trader
// before departure. Food in date on arrival and a health certificate made after the goods (PAFN Resolution 6/2023
// Art. 17, 19, 31); a KUCAS inspection report from an approved body, covering the models and quantity, on a technical
// evaluation still valid (KUCAS guidelines §1–4); the G-mark certificate for List 2 appliances (GSO low-voltage
// regulation, Annex 4).

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const file = (id: string) => st.shipments.find((x) => x.id === id)!;
const doc = (s: Shipment, type: string) => st.docs[s.checklist.find((i) => i.type === type)!.doc!] as Doc;
const check = (s: Shipment, key: string) => { recheck(st, s); return s.checks.find((c) => c.key === key); };
const row = (s: Shipment, type: string) => s.checklist.find((i) => i.type === type)!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("food (PAFN Resolution 6/2023)", () => {
  const FOOD = "SF-26-0398";

  it("food that runs out before it arrives goes back to the seller, on the packing list", () => {
    const s = file(FOOD), pl = doc(s, "PL");
    expect(check(s, "shelf-life")?.state).toBe("pass");
    pl.lines![0].expires = s.eta!.slice(0, 10);
    const c = check(s, "shelf-life")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toMatch(/runs out on .*, by the time it arrives/);
    expect(row(s, "PL").state).toBe("needs_correction");
  });

  it("a packing list without a food item's expiry date goes back to the seller: it gives every item's (Art. 15)", () => {
    const s = file(FOOD), pl = doc(s, "PL");
    delete pl.lines![0].expires;
    const c = check(s, "shelf-life")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toContain(`The packing list gives no expiry date for ${pl.lines![0].desc.en}`);
    expect(c.detail.en).toContain("Art. 15");
    expect(row(s, "PL").state).toBe("needs_correction");
  });

  it("a health certificate dated before the goods were made is no certificate for them", () => {
    const s = file(FOOD), hc = doc(s, "HEALTH");
    expect(check(s, "certificate-goods")?.state).toBe("pass");
    hc.produced = "2026-09-20";
    hc.date = "2026-09-10";
    const c = check(s, "certificate-goods")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toMatch(/is dated 10 Sept? 2026, before the goods were made \(20 Sept? 2026\)/);
    expect(row(s, "HEALTH").state).toBe("needs_correction");
  });

  it("a health certificate in before the packing list is matched to it once it comes: one for another batch goes back (D176)", () => {
    const s = file(FOOD), hc = doc(s, "HEALTH"), plRow = row(s, "PL"), pl = plRow.doc;
    hc.covers = { ...hc.covers, batches: ["B-9"] };
    // (the packing list not in yet, and the invoice giving no batch: nothing to match it to)
    plRow.doc = undefined;
    for (const l of doc(s, "INV").lines ?? []) delete l.batch;
    expect(check(s, "certificate-goods")?.state).not.toBe("fail");
    expect(row(s, "HEALTH").state).not.toBe("needs_correction");
    // the packing list comes: the certificate names a batch it doesn't ship, and goes back to its sender
    plRow.doc = pl;
    const c = check(s, "certificate-goods")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toMatch(/names batch B-9, not on the packing list/);
    expect(row(s, "HEALTH").state).toBe("needs_correction");
  });
});

describe("KUCAS goods (PAI)", () => {
  const FRIDGES = "SF-26-0377";

  it("an inspection report from a body PAI doesn't approve, or one not covering the models, goes back to its sender", () => {
    const s = file(FRIDGES), r = doc(s, "KTIR");
    // (before the declaration: what the checks find goes back to the senders)
    s.declaration = { ...s.declaration, state: "not_ready" };
    expect(check(s, "inspection-report")?.state).toBe("pass");
    r.body = "Acme Testing Labs";
    let c = check(s, "inspection-report")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toMatch(/issued by Acme Testing Labs, which the Public Authority for Industry doesn't approve/);
    expect(row(s, "KTIR").state).toBe("needs_correction");
    r.body = "SGS-CSTC Standards Technical Services";
    doc(s, "INV").lines![0].model = "RF-450";
    r.covers = { ...r.covers, models: ["OTHER-1"] };
    c = check(s, "inspection-report")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toMatch(/doesn't cover model/);
  });

  it("a technical evaluation that runs out before the goods arrive, unless a GCC conformity certificate stands for it", () => {
    const s = file(FRIDGES), r = doc(s, "KTIR");
    r.gcc = undefined;
    r.ter = { number: "TR-2020-01", tested: "2023-01-01", cb: false };
    expect(check(s, "inspection-report")?.detail.en).toMatch(/test report TR-2020-01 \(tested 1 Jan 2023\) runs out before the goods arrive/);
    r.gcc = "GCC-COC-7781";
    expect(check(s, "inspection-report")?.state).toBe("pass");
  });

  it("the G-mark certificate for List 2 appliances, in force when they arrive", () => {
    const s = file(FRIDGES), g = doc(s, "GTEC");
    s.declaration = { ...s.declaration, state: "not_ready" };
    expect(check(s, "gmark")?.state).toBe("pass");
    // the day before the goods arrive
    g.validUntil = new Date(Date.parse(s.eta ?? AT) - 86_400_000).toISOString().slice(0, 10);
    const c = check(s, "gmark")!;
    expect(c.state).toBe("fail");
    // (a day that has come reads in the past, as the validity check says it: one message for both, msg-catalogue.ts)
    expect(c.detail.en).toMatch(Date.parse(g.validUntil) < Date.parse(AT) ? /^G-mark certificate \S+ ran out on [^,]+$/ : /^G-mark certificate \S+ runs out on .*, before the goods arrive$/);
    expect(row(s, "GTEC").state).toBe("needs_correction");
  });
});
