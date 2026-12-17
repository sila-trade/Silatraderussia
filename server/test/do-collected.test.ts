import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";
import { actsNow } from "@core/workflow/acts";
import { actMsg } from "@core/workflow/act-words";
import { render } from "@core/msg";

// The delivery order of a forwarder that isn't on Sila: its broker collects it at the counter and records it, after the
// bill and the goods' arrival, so it never reads that it issues the order, nor that the order waits on the proforma alone
// (matrix run, laptops FOB Shenzhen under a collection, the importer's forwarder off Sila, 17 December).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
const lead = (id: string) => {
  const v = viewFor(st, "tpartner"), s = v.shipments.find((x) => x.id === id)!, o = v.orgs.tpartner, p = Object.values(v.people).find((x) => x.org === "tpartner")!;
  return planFor(s, { ws: "broker", org: o, person: p, actor: { org: "tpartner", person: p.id }, admin: true, licensed: true, st: v } as never, Date.parse(AT), words as never)?.title;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT);
  Object.assign(st.orgs.severput, { member: false, verified: undefined });
});

describe("the delivery order of a forwarder not on Sila", () => {
  it("is the broker's to collect, once the goods arrive, from the order's acceptance on", () => {
    const id = COMMANDS.createShipment(st, broker, withProducts({ importer: "gorizont", mode: "sea", country: "CN", post: "spb", exporter: "ningbo", forwarder: "severput", currency: "RUB",
      incoterm: "FOB Shenzhen", codes: ["8471300000", "8415109000"], share: true, broker: "tpartner", payment: "cad", collection: "da", billKind: "ebl" })) as string;
    COMMANDS.nameBank(st, imp, id, { name: "Alfa-Bank", email: "collections@alfabank.example", country: "RU" } as never);
    COMMANDS.answerOrder(st, seller, id, true);
    expect(lead(id)).toBe("Collect the delivery order from Severny Put Logistics once the goods arrive");
    const pf = st.shipments.find((s) => s.id === id)!.checklist.find((i) => i.type === "PROFORMA")!;
    FORM.submitDocument(st, seller, id, pf.key, { name: "PF.pdf", size: 1000 }, "link", undefined, { number: "PF-1", currency: "RUB", total: 1000 });
    expect(lead(id)).toBe("Collect the delivery order from Severny Put Logistics once the goods arrive");
  });

  it("held by the broker before the agent is known, it is still collected, never sent (matrix run, chicken, 17 December)", () => {
    const id = COMMANDS.createShipment(st, broker, withProducts({ importer: "gorizont", mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "RUB",
      incoterm: "CFR Saint Petersburg", codes: ["8471300000"], share: true, broker: "tpartner", payment: "cad", collection: "dp", billKind: "paper" })) as string;
    COMMANDS.answerOrder(st, seller, id, true);
    const s = st.shipments.find((x) => x.id === id)!, act = actsNow(st, s, Date.parse(AT)).find((a) => a.act.doc === "DO")!;
    expect(act.org).toBe("tpartner");
    expect(render(actMsg(s, act, "do", st), "en")).toBe("Collect the delivery order");
    expect(render(actMsg(s, act, "other", st), "ru", {}, false)).toBe("получение документа «деливери-ордер»");
  });
});
