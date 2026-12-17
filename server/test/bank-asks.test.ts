import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { askedOfImporter, stage } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { askRefusal } from "@core/policy";
import { releasedCard } from "@core/link-card";
import { prepareBlockers, submitBlockers } from "@core/procedure";
import { stepsOf } from "@core/process";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { seesDoc, viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The importer's bank asks the importer for a document the way every party on a file asks another, "Request a
// document" (the owner, 31 October: one way to ask): the bank decides what it needs. What its ask must keep, as the
// bank's own ask kept it before (the gap audit of 7 November: the walks still asked the old way, which no screen offers):
// only the bank and the importer see it, the importer's upload goes to the bank, and it holds neither the supplier nor
// the declaration.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.charCodeAt(0).toString(16).padStart(2, "0").repeat(32) });
const take = (id: string) => { const s = file(id); if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s.awaitingBroker)!.id }, id); return id; };
const asked = (payment: "lc" | "cad" = "lc") => {
  const id = take(COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
    codes: ["1006302100"], share: true, broker: "tpartner", payment, ...(payment === "cad" ? { collection: "dp" as const } : {}), billKind: "paper" })) as string);
  if (payment === "lc") {
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("pf"), "link", undefined, { number: "PI-1", currency: "USD", total: 30000 });
    COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [item(id, "PROFORMA")!.doc!], [item(id, "LC")!.key]);
  } else COMMANDS.nameBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" });
  const bank = file(id).bank!;
  return { id, bank, desk: { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id } };
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true }); st = seed(AT); });

describe("the importer's bank asks the importer for a document", () => {
  it("puts it on the importer's list; only the two of them see it; the upload goes to the bank", () => {
    const { id, bank, desk } = asked();
    expect(askRefusal(st, file(id), desk, "INSPOL", "gorizont")).toBeUndefined();
    COMMANDS.askDocument(st, desk, id, "INSPOL", "gorizont");
    const ask = file(id).checklist.find((i) => i.asker === bank)!;
    expect(ask).toMatchObject({ type: "INSPOL", owner: "gorizont", state: "to_submit" });
    for (const org of ["ningbo", "tpartner"]) expect(viewFor(st, org).shipments.find((s) => s.id === id)?.checklist.some((i) => i.key === ask.key) ?? false, org).toBe(false);
    expect(viewFor(st, bank).shipments.find((s) => s.id === id)!.checklist.some((i) => i.key === ask.key)).toBe(true);
    expect(viewFor(st, "gorizont").shipments.find((s) => s.id === id)!.checklist.some((i) => i.key === ask.key)).toBe(true);
    FORM.submitDocument(st, imp, id, ask.key, pdf("ins"), "member", undefined, { number: "POL-77" });
    expect(seesDoc(st, file(id), bank, file(id).checklist.find((i) => i.key === ask.key)!.doc!)).toBe(true);
    expect(seesDoc(st, file(id), "ningbo", file(id).checklist.find((i) => i.key === ask.key)!.doc!)).toBe(false);
  });

  it("holds neither the supplier's step nor the declaration", () => {
    const { id, desk } = asked();
    COMMANDS.askDocument(st, desk, id, "CONTRACT", "gorizont");
    COMMANDS.askDocument(st, desk, id, "PO", "gorizont");
    FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc"), "link", undefined, { number: "LC-1", currency: "USD", total: 30000 });
    const steps = stepsOf(file(id), Date.parse(AT));
    expect(steps.find((x) => x.key === "supplier")!.items.map((i) => i.type)).not.toContain("CONTRACT");
    expect(steps.find((x) => x.key === "supplier")!.state).not.toBe("upcoming");
    const all = { ...file(id), checklist: file(id).checklist.map((i) => (i.asker ? i : { ...i, state: "checked" as const })) };
    expect(all.checklist.filter((i) => i.state !== "checked").map((i) => i.type).sort()).toEqual(["CONTRACT", "PO"]);
    expect(stage(all)).toBe("ready");
    // nor does the broker preparing the declaration hear of it
    const broker = { org: "tpartner", person: Object.values(st.people).find((p) => p.org === "tpartner")!.id };
    expect(prepareBlockers(st, file(id), broker).some((x) => /Sila Test Bank/.test(x.reason.en))).toBe(false);
  });

  it("is the bank's ask everywhere the bank's asks show: on its link, on the importer's credit request, and when it issues", () => {
    const { id, bank, desk } = asked();
    COMMANDS.askDocument(st, desk, id, "CONTRACT", "gorizont");
    // (the importer's credit request lists what its bank asked of it, components/sila/credit-request.tsx)
    expect(askedOfImporter(file(id), bank).map((i) => i.type)).toEqual(["CONTRACT"]);
    expect(releasedCard(st, file(id), bank)?.senders.find((x) => x.data.org === "gorizont")?.asked.map((x) => x.data.item.type)).toEqual(["CONTRACT"]);
    // issuing its credit, the bank is told what it asked for is still out, and isn't stopped
    const flags = submitBlockers(st, file(id), desk, item(id, "LC")!);
    expect(flags.find((x) => x.code === "asks_open")).toMatchObject({ flag: true });
    expect(flags.find((x) => x.code === "asks_open")!.reason.en).toMatch(/the sales contract: not in yet/);
    expect(flags.some((x) => !x.flag)).toBe(false);
    // what another company asked the importer for isn't the bank's
    COMMANDS.askDocument(st, { org: "tpartner", person: Object.values(st.people).find((p) => p.org === "tpartner")!.id }, id, "PO", "gorizont");
    expect(askedOfImporter(file(id), bank).map((i) => i.type)).toEqual(["CONTRACT"]);
  });

  it("asks once; a collection's bank asks too", () => {
    const { id, desk } = asked();
    COMMANDS.askDocument(st, desk, id, "CONTRACT", "gorizont");
    expect(() => COMMANDS.askDocument(st, desk, id, "CONTRACT", "gorizont")).toThrow(expect.objectContaining({ code: "already_asked" }));
    const c = asked("cad");
    COMMANDS.askDocument(st, c.desk, c.id, "PO", "gorizont");
    expect(file(c.id).checklist.some((i) => i.asker === c.bank && i.type === "PO" && i.owner === "gorizont")).toBe(true);
  });
});
