import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { deskPage } from "@core/desk-page";
import { endingOf } from "@core/ending";
import { resetEnv, setEnv } from "@core/env";
import { personName } from "@core/parties";
import { approveBlockers } from "@core/procedure";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Fixes from the live run of 14 December on sila-ru (demo shipments 4 and 5, the user login at every seat), each held at
// its fact: a released file off the bank's desk, an arrival a supplier's document gave kept and said, who lets the goods
// out by how they came, the warehouse's DO-1 report for boxes 29 and 30, and a person's name where the seat has one.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, sup = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const meOf = (org: string) => { const v = viewFor(st, org), p = Object.values(v.people).find((x) => x.org === org && !x.left)!;
  return { ws: "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof deskPage>[0]; };
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD",
  incoterm: "CFR Saint Petersburg", codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", ...more }) as NewShipment) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the live run of 14 December", () => {
  it("a bank's desk drops a file once its goods are released, as every desk does", () => {
    const id = "SF-26-0415", bank = file(id).bank!;
    expect(JSON.stringify(deskPage(meOf(bank), Date.parse(AT)))).toContain(id);
    file(id).declaration = { ...file(id).declaration, state: "filed", release: { on: AT, by: "p-sokolova", org: "gorizont", at: AT } };
    const page = deskPage(meOf(bank), Date.parse(AT));
    expect(JSON.stringify(page)).not.toContain(id);
    if (!st.shipments.some((s) => s.id !== id && (s.bank === bank || s.sellerBank === bank))) expect(page.find((x) => x.id === "no files")).toMatchObject({ line: { en: "None at the moment" } });
  });

  it("an arrival a supplier's document gives, already come, stays off the file and is said to the broker", () => {
    const id = open({ etd: "2026-09-10T00:00:00.000Z" });
    if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, actor("tpartner"), id);
    const bl = file(id).checklist.find((x) => x.type === "BL")!.key;
    COMMANDS.submitDocument(st, sup, id, bl, { name: "bl.pdf", size: 1000 }, "member", { dates: { etd: "2026-09-12T00:00:00.000Z", eta: "2026-09-30T00:00:00.000Z" } }, { number: "BL-1", consignee: "gorizont" });
    expect(file(id).eta).toBeUndefined();
    const no = approveBlockers(st, file(id), actor("tpartner")).find((x) => x.code === "no_arrival")!;
    expect(no.reason.en).toMatch(/^The bill of lading gives .*30.* as the arrival, a day that has come: .+ doesn't record the goods' arrival, so it isn't on the file\. Set the arrival date under Change dates/);
  });

  it("the gate pass says who lets the goods out by how they came", () => {
    const id = open({ etd: "2026-09-20T00:00:00.000Z", eta: "2026-10-10T00:00:00.000Z" });
    file(id).declaration = { ...file(id).declaration, state: "filed", approvedAt: AT, approvedBy: "p-orlov", tempNo: "T-26-0001", filedAt: AT, duty: { amount: 120 } };
    const gate = (mode: "sea" | "air" | "land" | "rail") => endingOf(st, { ...file(id), mode }).find((x) => x.id === "gate")!.hint!.en;
    expect(gate("sea")).toMatch(/^The port lets the goods out/);
    expect(gate("air")).toMatch(/^The airport's temporary storage warehouse/);
    expect(gate("land")).toMatch(/^The truck leaves the customs control zone/);
    expect(gate("rail")).toMatch(/^The station's temporary storage warehouse/);
  });

  it("at a port of several control posts, boxes 29 and 30 ask the warehouse's DO-1 report once the goods are in", () => {
    const id = "SF-26-0398";
    const codes = () => approveBlockers(st, file(id), actor(file(id).broker!)).map((x) => x.code);
    file(id).post = "spb";
    file(id).eta = "2026-12-01T00:00:00.000Z";
    expect(codes()).not.toContain("no_storage_report");
    file(id).eta = "2026-09-20T00:00:00.000Z";
    expect(codes()).toContain("no_storage_report");
    COMMANDS.addDocument(st, actor(file(id).importer), id, "DO1", { name: "do1.pdf", size: 900 }, { number: "DO1-77", storedOn: "2026-09-21T09:00:00.000Z", warehouse: "SVH Test" } as never);
    expect(codes()).not.toContain("no_storage_report");
  });

  it("a person's name stands where the seat has one, never a seat nobody named", () => {
    const p = Object.values(st.people).find((x) => x.org === "gorizont")!;
    expect(personName(st, p.id)).toEqual(p.name);
    expect(personName({ people: { ...st.people, [p.id]: { ...p, unnamed: true } } }, p.id)).toBeUndefined();
    expect(personName(st, undefined)).toBeUndefined();
  });
});
