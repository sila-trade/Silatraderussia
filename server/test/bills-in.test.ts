import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { billsAwaited, isActionable } from "@core/engine";
import { originalsAt } from "@core/bills";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { originalsCard } from "@core/file-page";
import { billsOnTheWay, canReceiveBills, canSendOriginals, canRecordGuarantee, canReturnGuarantee } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { observe } from "@core/workflow/trace";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Outside the banks (paid in advance, on open account, or nothing paid), a paper bill's originals come to the importer by
// courier from whoever holds them; the shipping agent issues the delivery order against one handed in, endorsed by the
// importer (КТМ РФ ст. 148, 158). The importer records them received. The goods in before they are, its
// bank's shipping guarantee to the carrier stands in, as it does under a credit or a collection; once they reach it, one
// goes to the agent, which returns the guarantee.

const AT = "2026-10-01T09:00:00.000Z", DAY = 86_400_000;
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State, now = Date.parse(AT);
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const by = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const open = (more: Record<string, unknown> = {}) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({
    mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
    codes: ["8414510000"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: "2026-10-06", eta: "2026-10-21", ...more,
  })) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
  COMMANDS.setDistribution(st, imp, id, true);
  // (the shipping agent at Saint Petersburg, on Sila, issues the delivery order)
  const s = file(id); s.agent = "gma"; item(id, "DO").owner = "gma";
  // (the deal struck and the supplier's documents in, as a file stands once its goods ship: the bill's originals are
  // what this file is about)
  // (each row as it stands when its turn comes: the invoice in, the proforma is no longer asked on open account)
  for (let n = 0; n < 3; n++) for (const i of file(id).checklist.filter((x) => x.owner === "ningbo" && x.type !== "BL" && !x.doc)) if (file(id).checklist.includes(i)) FORM.submitDocument(st, by(i.owner), id, i.key, pdf(`${i.type}-${id}-${n}`), "link");
  // (and the importer's own, which the declaration is made from: its contract with the supplier, the goods' conformity
  // document; ТК ЕАЭС ст. 108)
  for (const i of file(id).checklist.filter((x) => x.owner === "gorizont" && !x.doc && x.type !== "MANDATE")) FORM.submitDocument(st, imp, id, i.key, pdf(`${i.type}-${id}`), "link", undefined, { number: `${i.type}-77/2026` } as never);
  return id;
};
const shipped = (id: string) => { const bl = item(id, "BL"); FORM.submitDocument(st, by(bl.owner), id, bl.key, pdf(`BL-${id}`), "link", undefined, { number: "BL-1", date: AT.slice(0, 10), consignee: "gorizont" }); };
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
function planOf(org: string, id: string) {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, now, words as never);
}

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ fabricate: false, sandbox: true, now: () => now }); st = seed(AT); });

describe("the original bills outside the banks", () => {
  it("the delivery order waits for one in the importer's hands; the importer records them received once they come", () => {
    const id = open();
    shipped(id);
    const s = file(id), dlv = item(id, "DO");
    expect(billsOnTheWay(s)).toBe(true);
    expect(billsAwaited(s)).toBe(true);
    now += 25 * DAY;
    expect(isActionable(dlv, s, now)).toBe(false);
    expect(planOf("gma", id).title).toBe("Waiting for an original bill of lading");
    // where the originals are, as bills.ts originalsLine says it to the agent: to come until the supplier records sending
    // them (manual run E7, file B: the agent read "on their way" before the supplier had sent them)
    expect(planOf("gma", id).body).toMatch(/^The original bills of lading come to .+ by courier\. .+ collects the delivery order from you against one of them, endorsed by .+\.$/);
    // sent by courier, the importer records them received
    COMMANDS.sendOriginals(st, by(s.exporter), id, "DHL", "DHL-1");
    expect(planOf("gma", id).body).toMatch(/^The original bills of lading are on their way to .+ by DHL\. /);
    expect(canReceiveBills(st, s, imp)).toBe(true);
    expect(canReceiveBills(st, s, by("tpartner"))).toBe(false);
    const p = planOf("gorizont", id);
    expect(p.primary?.kind === "billsIn" || p.secondary?.kind === "billsIn" || /original bills of lading/.test(p.title)).toBe(true);
    COMMANDS.receiveBills(st, imp, id);
    expect(s.originals?.receivedAt).toBeTruthy();
    expect([...observe(st, s, now)]).toContain("bill:in");
    expect(st.notices.some((n) => n.org === "tpartner" && n.title.en === `Original bills of lading received · ${id}`)).toBe(true);
    // (the agent is asked for the delivery order now, its one notice: the act table, C2)
    expect(st.notices.some((n) => n.org === "gma" && /needs your delivery order/.test(n.title.en))).toBe(true);
    // (its role named in Arabic, the verb agreeing, as the agent's own page says it: manual run 1, round 2, R1-F5)
    expect(isActionable(dlv, s, now)).toBe(true);
    expect(() => COMMANDS.receiveBills(st, imp, id)).toThrow(expect.objectContaining({ code: "not_now" }));
  });

  it("the goods in before them: the importer's bank's shipping guarantee stands in; once they reach it, one goes to the agent", () => {
    const id = open();
    shipped(id);
    const s = file(id), dlv = item(id, "DO");
    // not before the goods are in
    expect(canRecordGuarantee(st, s, imp)).toBe(false);
    now += 25 * DAY;
    expect(canRecordGuarantee(st, s, imp)).toBe(true);
    COMMANDS.recordGuarantee(st, imp, id, "NBK-SG-9");
    expect(isActionable(dlv, s, now)).toBe(true);
    dlv.doc = "doc-do"; dlv.state = "checked";
    // nothing to hand in until the originals reach the importer
    expect(canReturnGuarantee(st, s, imp)).toBe(false);
    expect(planOf("gorizont", id)).toMatchObject({ tone: "wait", title: expect.stringMatching(/^Waiting for (the|.+ to send the) original bills of lading$/), primary: { kind: "billsIn" } });
    COMMANDS.sendOriginals(st, by(s.exporter), id, "DHL", "DHL-2");
    expect(planOf("gorizont", id)).toMatchObject({ tone: "do", title: "Record the original bills of lading received", primary: { kind: "billsIn" } });
    expect(planOf("gorizont", id).body).toMatch(/shipping guarantee NBK-SG-9\. .* sent the original bills by DHL on .*hand one in to .*, endorsed by you/);
    COMMANDS.receiveBills(st, imp, id);
    expect(canReturnGuarantee(st, s, imp)).toBe(true);
    const p = planOf("gorizont", id);
    expect(p.primary?.kind).toBe("guaranteeBack");
    expect(p.body).toMatch(/Now that the original bills have reached you/);
  });

  it("with the guarantee standing and the delivery order still to come, an original goes in its place (by hand, 30 Nov)", () => {
    const id = open();
    shipped(id);
    const s = file(id);
    now += 25 * DAY;
    COMMANDS.recordGuarantee(st, imp, id, "NBK-SG-9");
    COMMANDS.sendOriginals(st, by(s.exporter), id, "DHL", "DHL-2");
    const p = planOf("gorizont", id);
    expect(p).toMatchObject({ title: "Record the original bills of lading received", primary: { kind: "billsIn" } });
    expect(p.body).toMatch(/one, endorsed by you, goes to .+ in place of your bank's shipping guarantee, and .+ then returns the guarantee to /);
    expect(p.body).not.toMatch(/can collect the delivery order/);
  });

  it("the delivery order issued against one, an original is with the agent: nobody is asked to record them received (manual run E1)", () => {
    const id = open();
    shipped(id);
    const s = file(id), dlv = item(id, "DO");
    COMMANDS.sendOriginals(st, by(s.exporter), id, "DHL", "DHL-3");
    expect(canReceiveBills(st, s, imp)).toBe(true);
    // (the agent issued its delivery order: an original was handed in to it, so the importer had them)
    dlv.doc = "doc-do"; dlv.state = "checked";
    expect(originalsAt(st, s)).toBe("agent");
    expect(billsOnTheWay(s)).toBe(false);
    expect(canReceiveBills(st, s, imp)).toBe(false);
    const p = planOf("gorizont", id);
    expect([p.primary?.kind, p.secondary?.kind]).not.toContain("billsIn");
  });

  it("one answer for where the originals are: with the agent, they are never on their way too, on any seeded file", () => {
    for (const s of st.shipments) for (const handed of [false, true]) {
      const dlv = s.checklist.find((i) => i.type === "DO");
      if (handed && dlv && !dlv.doc) { dlv.doc = "doc-do"; dlv.state = "checked"; }
      const at = originalsAt(st, s);
      if (at === "agent") expect([s.id, billsOnTheWay(s), canReceiveBills(st, s, { org: s.importer, person: by(s.importer).person })]).toEqual([s.id, false, false]);
      if (billsOnTheWay(s)) expect([s.id, at]).toEqual([s.id, "toImporter"]);
    }
  });

  it("released by telex, no original is needed for the delivery order", () => {
    const t = open({ telex: true });
    shipped(t);
    now += 25 * DAY;
    expect(billsAwaited(file(t))).toBe(false);
    expect(isActionable(item(t, "DO"), file(t), now)).toBe(true);
  });
});

describe("the originals still expected from the supplier", () => {
  it("are asked of it until customs releases the goods, then neither the card nor the right to record sending remains", () => {
    const id = open();
    shipped(id);
    const s = file(id), sup = by(s.exporter);
    expect(canSendOriginals(st, s, sup)).toBe(true);
    expect(originalsCard(st, s, s.exporter, sup)?.sent).toBe(false);
    s.declaration.release = { on: AT.slice(0, 10), by: "p-vasiliev", org: "fts", at: AT };
    expect(canSendOriginals(st, s, sup)).toBe(false);
    expect(originalsCard(st, s, s.exporter, sup)).toBeUndefined();
  });
});
