import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM, dtNo } from "./form";
import { isOpen, preparable } from "@core/engine";
import { resetEnv } from "@core/env";
import { planFor } from "@core/plan";
import { approveBlockers, outOfOrder, preliminaryLapse, prepareBlockers } from "@core/procedure";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The declaration is filed before the goods arrive and without the delivery order (ТК ЕАЭС ст. 104, 114): the broker
// prepares it as soon as everything it is made from is in and checked, the authorised signatory approves it, and it is
// filed. The line's delivery order collects the goods from the terminal once customs releases them.

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0412";
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const brokerActor = () => { const s = file(); return { org: s.broker!, person: Object.values(st.people).find((p) => p.org === s.broker && !p.left)!.id }; };
const planOf = (org: string) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === FILE)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, Date.parse(AT), words as never);
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); st = seed(AT);
  // everything the declaration is made from is in, checked and sent on to the broker; the goods are still at sea
  const s = file(), bl = s.checklist.find((i) => i.type === "BL")!;
  const by = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
  FORM.submitDocument(st, by(bl.owner), FILE, bl.key, { name: "BL-0412.pdf", size: 1000 }, "link", undefined, { number: "BL-0412", date: AT.slice(0, 10), consignee: s.importer });
  for (const i of s.checklist) if (i.type !== "DO") {
    if (!i.doc) { const id = `DOC-${i.type}-${FILE}`; st.docs[id] = { id, type: i.type, number: `${i.type}-0412`, shipment: FILE, issuer: i.owner, submittedBy: i.owner, at: AT } as never; i.doc = id; }
    i.state = "checked"; i.held = undefined;
  }
  s.checks = []; s.openElsewhere = undefined;
  COMMANDS.releaseDocuments(st, by(s.importer), FILE, [s.broker!], s.checklist.filter((i) => i.type !== "DO" && i.type !== "MANDATE").map((i) => i.doc!));
});

describe("the declaration before the goods arrive (preliminary declaration, ТК ЕАЭС ст. 114)", () => {
  it("is prepared without the delivery order, and the authorised signatory signs it as soon as it is", () => {
    const s = file();
    expect(isOpen(s.checklist.find((i) => i.type === "DO")!)).toBe(true);
    expect(preparable(s)).toBe(true);
    expect(prepareBlockers(st, s, brokerActor()).map((b) => b.code)).toEqual([]);
    // (signing approves it too: nothing waits for the line's order or the arrival)
    expect(planOf(s.broker!)?.title).toMatch(/^Approve and sign the (customs )?declaration$/);
    // (nor does its step say it waits for the order: it read "approved and filed against the delivery order" by sea and
    // air, 29 November)
    expect(planOf(s.broker!)?.body ?? "").not.toMatch(/delivery order|arriv/);
  });

  it("is approved and filed without the delivery order; the order collects the goods once they have arrived", () => {
    COMMANDS.prepareDeclaration(st, brokerActor(), FILE);
    const s = file();
    expect(s.declaration.state).toBe("draft");
    expect(outOfOrder(st).filter((x) => x.shipment === FILE).map((x) => x.code)).not.toContain("prepared_without");
    expect(approveBlockers(st, s, brokerActor()).map((b) => b.code)).not.toContain("no_delivery_order");
    expect(approveBlockers(st, s, brokerActor()).map((b) => b.code)).not.toContain("not_arrived");
    // a declaration filed before arrival lapses unless the goods are placed within 30 days after its registration: one
    // signed 45 days ahead of them is flagged, with the law and the day to file from (ТК ЕАЭС ст. 114 п. 6; QA WL-06)
    const eta = s.eta, ahead = (days: number) => { s.eta = new Date(Date.now() + days * 86_400_000).toISOString(); return approveBlockers(st, s, brokerActor()).find((b) => b.code === "arrives_late"); };
    expect(ahead(45)).toMatchObject({ flag: true, reason: { ru: expect.stringMatching(/таможня отказывает в выпуске.+\(ТК ЕАЭС ст\. 114 п\. 6\)\. Подавайте ее не ранее /) } });
    expect(ahead(30)).toBeUndefined();
    s.eta = eta;
    COMMANDS.approveDeclaration(st, brokerActor(), FILE);
    expect(file().declaration.state).toBe("approved");
    expect(planOf(file().broker!)?.title).toMatch(/^File the (customs )?declaration in the customs system/);
    COMMANDS.recordFiled(st, brokerActor(), FILE, dtNo(file(), "0012345"));
    // the goods are in, and the original bills of lading with the importer: the agent's order is due, against one of
    // them (КТМ РФ ст. 146, 160); the broker, who clears the goods, collects it at the agent's counter (outside Sila), and
    // the agent issues it into the file
    file().eta = new Date(Date.parse(AT) - 86_400_000).toISOString();
    COMMANDS.sendOriginals(st, actor(file().exporter), FILE, "DHL", "DHL-0412");
    COMMANDS.receiveBills(st, actor(file().importer), FILE);
    const q = planOf(file().broker!);
    expect(q?.title).toMatch(/^Collect the delivery order from /);
    expect(q?.offline).toBe(true);
  });
});

// the 30 days of a declaration filed before the goods arrive, from its registration (ТК ЕАЭС ст. 114 п. 6): its last day, and
// whether the arrival is past it (A1-01)
describe("the 30 days of a declaration filed before the goods arrive", () => {
  const filed = (eta: string) => ({ declaration: { tempNo: "10228020/011226/0000417" }, eta, post: "spb" }) as never;
  it("end on the 31st for one registered on 1 December, and the arrival past it is late", () => {
    expect(preliminaryLapse(filed("2026-12-31T09:00:00.000Z"))).toMatchObject({ from: "2026-12-01", last: "2026-12-31T00:00:00.000Z", late: false, registered: true });
    expect(preliminaryLapse(filed("2027-01-20T09:00:00.000Z"))).toMatchObject({ late: true, registered: true });
    expect(preliminaryLapse({ declaration: {}, post: "spb" } as never)).toBeUndefined();
  });
});
