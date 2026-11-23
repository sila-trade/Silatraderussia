import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { originalsOwed } from "@core/originals";
import { planFor } from "@core/plan";
import { viewFor } from "@core/view";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A paper bill corrected once its originals were out: the full set goes back from whoever holds it to the bill's
// sender, and the carrier issues the corrected bill against it, so no earlier original stays in circulation. Through the
// banks the set is the bank's to hold: the importer can't ask for the correction around it.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const bill = (id: string) => file(id).checklist.find((i) => i.type === "BL")!;
const open = () => {
  const id = COMMANDS.createShipment(st, imp, {
    mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg", payment: "open", billKind: "paper",
    share: true, broker: "tpartner", codes: ["9403301100"],
  }) as string;
  if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
  return id;
};
const planOf = (id: string, org: string) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, p = Object.values(v.people).find((x) => x.org === org)!;
  return planFor(s, { ws: "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: false, st: v } as never, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
};
const sender = (id: string) => ({ org: bill(id).owner, person: Object.values(st.people).find((p) => p.org === bill(id).owner)!.id });
const issue = (id: string, number: string) => FORM.submitDocument(st, sender(id), id, bill(id).key, { name: `${number}.pdf`, size: 1000 }, "member",
  { dates: { etd: "2026-10-05", eta: "2026-10-25" }, originals: { issued: 3 } }, { number, consignee: "gorizont" });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("a paper bill corrected once its originals were out", () => {
  it("goes back to its sender in full before the corrected bill comes in, whose own originals then travel", () => {
    const id = open();
    issue(id, "BL-1");
    file(id).originalsSent = { by: sender(id).person, at: AT, courier: "DHL", ref: "D-1" };
    COMMANDS.returnItem(st, imp, id, bill(id).key, { en: "The notify party is not ours", ar: "طرف الإشعار ليس لنا" });
    expect(file(id).originalsBack).toMatchObject({ from: "gorizont", to: bill(id).owner });
    // the importer is told to send the set back, not to record it received for the delivery order (B5 by hand on Test,
    // 8 November: the set still on its way when the bill went back)
    expect(planOf(id, "gorizont")).toMatchObject({ tone: "do", title: expect.stringMatching(/^Send the original bills of lading back to /) });
    // the corrected bill waits for the set
    expect(() => issue(id, "BL-2")).toThrow(expect.objectContaining({ code: "originals_out" }));
    // only the importer, which holds it, sends it back, naming the courier
    expect(() => COMMANDS.returnOriginals(st, sender(id), id, "Aramex", "A-1")).toThrow(expect.objectContaining({ code: "not_yours" }));
    expect(() => COMMANDS.returnOriginals(st, imp, id, " ", "A-1")).toThrow(expect.objectContaining({ code: "no_courier" }));
    COMMANDS.returnOriginals(st, imp, id, "Aramex", "A-1");
    expect(file(id).originalsBack?.sent).toMatchObject({ courier: "Aramex", ref: "A-1" });
    issue(id, "BL-2");
    expect(file(id).originalsBack).toBeUndefined();
    expect(file(id).originalsSent).toBeUndefined();
    expect(st.docs[bill(id).doc!]).toMatchObject({ number: "BL-2", version: 2 });
  });

  it("before its originals left, the sender corrects it with nothing to send back", () => {
    const id = open();
    issue(id, "BL-1");
    COMMANDS.returnItem(st, imp, id, bill(id).key, { en: "The notify party is not ours", ar: "طرف الإشعار ليس لنا" });
    expect(file(id).originalsBack).toBeUndefined();
    issue(id, "BL-2");
    expect(st.docs[bill(id).doc!]).toMatchObject({ number: "BL-2", version: 2 });
  });

  it("isn't asked around the bank that holds the set", () => {
    const id = open();
    issue(id, "BL-1");
    Object.assign(file(id), { payment: "lc", bank: "severny", originals: { how: "bank", issued: 3 }, originalsSent: { by: sender(id).person, at: AT } });
    expect(() => COMMANDS.returnItem(st, imp, id, bill(id).key, { en: "The notify party is not ours", ar: "طرف الإشعار ليس لنا" }))
      .toThrow(expect.objectContaining({ code: "originals_at_bank" }));
    expect(bill(id).returnedBy).toBeUndefined();
    expect(file(id).originalsBack).toBeUndefined();
  });
});

describe("a paper bill found wrong before its originals go out", () => {
  it("asks for no originals until it is corrected: the seller doesn't courier a set the carrier must take back (B5 by hand on Test, 8 November)", () => {
    const id = open();
    // a bill naming another consignee than the importer holding the licence: sent back for correction as it comes in
    FORM.submitDocument(st, sender(id), id, bill(id).key, { name: "BL-1.pdf", size: 1000 }, "member",
      { dates: { etd: "2026-10-05", eta: "2026-10-25" }, originals: { issued: 3 } }, { number: "BL-1", consignee: "" } as never);
    expect(bill(id).state).toBe("needs_correction");
    expect(originalsOwed(st, file(id))).toBeUndefined();
    expect(() => COMMANDS.sendOriginals(st, sender(id), id, "DHL", "D-1")).toThrow(expect.objectContaining({ code: "not_yours" }));
    // corrected, its originals travel
    issue(id, "BL-1");
    expect(bill(id).state).toBe("checked");
    expect(originalsOwed(st, file(id))).toMatchObject({ bills: true, to: "gorizont" });
    COMMANDS.sendOriginals(st, sender(id), id, "DHL", "D-2");
    expect(file(id).originalsSent).toMatchObject({ courier: "DHL", ref: "D-2" });
  });
});
