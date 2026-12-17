import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { signalsOf } from "@core/signals";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// When customs and a desk get a file (docs/build/STAGE-B-PLAN.md §7.2). Customs gets it with the supplier's invoice and
// packing list, and before the goods ship ranks it on risk alone: a document still being corrected is the trade's. A
// desk gets it at whichever comes first: the goods ship, every document it uses is in and checked, or its head's
// number of days before arrival (five unless set), which the daily round keeps.

const AT = "2026-10-01T09:00:00.000Z";
const day = (n: number) => new Date(Date.parse(AT) + n * 86_400_000).toISOString();
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
const system = { org: "system", person: "system" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const person = (org: string) => Object.values(st.people).find((p) => p.org === org && !p.left)!.id;
/** Frozen chickens to Saint Petersburg, cleared by the importer's broker, documents going out as they come in. */
const open = (x: { etd?: number; eta?: number; auto?: boolean } = {}) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "BR", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
    codes: ["0207121001"], payment: "open", billKind: "paper", etd: day(x.etd ?? 10), eta: day(x.eta ?? 30), share: true, broker: "tpartner" })) as string;
  const s = file(id);
  if (s.awaitingBroker) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: person(s.awaitingBroker) }, id);
  if (x.auto !== false) COMMANDS.setDistribution(st, imp, id, true);
  return id;
};
/** A document from whoever owes it on the file. */
const put = (id: string, type: string, entered: Record<string, unknown> = {}) => {
  const it = file(id).checklist.find((i) => i.type === type)!;
  const org = it.owner === "ningbo" ? supplier : { org: it.owner, person: person(it.owner) };
  FORM.submitDocument(st, org, id, it.key, { name: `${type}.pdf`, size: 1000 }, org === supplier ? "link" : "member", undefined, { number: `${type}-1`, ...entered });
};
const atRsn = (id: string) => !!file(id).customs.agencies?.includes("rsn");

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
// (the agencies' own acts, built for when they act on Sila: env.ts agenciesAct; the MVP has them view only)
beforeEach(() => { resetEnv(); setEnv({ now: () => Date.parse(AT), agenciesAct: true }); st = seed(AT); });
// agencies on Sila and what follows the filing: built for a later stage, off in the MVP (env.ts)
beforeEach(() => { setEnv({ agencies: true, afterFiling: true }); });

describe("customs gets the file with the commercial set", () => {
  it("not with the invoice alone; with the invoice and the packing list", () => {
    const id = open();
    put(id, "INV");
    expect(file(id).customs.reachedAt).toBeUndefined();
    put(id, "PL");
    expect(file(id).customs.reachedAt).toBeTruthy();
  });

  it("before the goods ship it ranks on risk alone: a document's own errors are the trade's, until the goods ship with them", () => {
    const id = open();
    put(id, "INV"); put(id, "PL");
    const math = { key: "math", label: { en: "" }, state: "fail" as const, detail: { en: "Lines total 90 but the invoice says 100" }, docs: [] };
    file(id).checks = [math, { ...math, key: "duplicate", detail: { en: "The same invoice is on another file" } }];
    expect(signalsOf(st, file(id)).map((x) => x.key)).toEqual(expect.arrayContaining(["check-duplicate"]));
    expect(signalsOf(st, file(id)).map((x) => x.key)).not.toContain("check-math");
    put(id, "BL");
    file(id).checks = [math];
    expect(signalsOf(st, file(id)).map((x) => x.key)).toContain("check-math");
  });
});

describe("a desk gets the file at whichever comes first", () => {
  it("the goods ship: the transport document is on the file", () => {
    const id = open();
    put(id, "INV"); put(id, "PL");
    expect(atRsn(id)).toBe(false);
    put(id, "BL");
    expect(atRsn(id)).toBe(true);
    expect(st.notices.some((n) => n.ws === "agency" && n.org === "rsn" && n.title.en.startsWith("New file for you"))).toBe(true);
  });

  it("every document it uses is in and has passed Sila's checks, before the goods ship", () => {
    const id = open();
    // (the invoice first: whether a packing list is asked turns on what it gives)
    put(id, "INV");
    // (the certificate of origin the chickens' list asks of the supplier, ПП № 778, isn't one the desk uses)
    const uses = ["PL", "IMPPERMIT", "VET"].filter((t) => file(id).checklist.some((i) => i.type === t));
    for (const t of uses.slice(0, -1)) put(id, t);
    expect(atRsn(id)).toBe(false);
    put(id, uses.at(-1)!);
    // every one is in and checked, and nothing has shipped
    expect(file(id).checklist.filter((i) => ["INV", ...uses].includes(i.type)).every((i) => i.state === "checked")).toBe(true);
    expect(file(id).checklist.some((i) => i.type === "BL" && i.doc)).toBe(false);
    expect(atRsn(id)).toBe(true);
  });

  it("its head's days before arrival: five unless set, kept by the daily round", () => {
    const id = open({ etd: 1, eta: 8 });
    put(id, "INV"); put(id, "PL");
    COMMANDS.remindDue(st, system);
    expect(atRsn(id)).toBe(false);
    // the head of the desk moves it to ten days; an officer can't
    const head = { org: "rsn", person: Object.values(st.people).find((p) => p.org === "rsn" && p.admin && !p.left)!.id };
    const officer = Object.values(st.people).find((p) => p.org === "rsn" && !p.admin && !p.left);
    if (officer) expect(() => COMMANDS.setBackstop(st, { org: "rsn", person: officer.id }, 10)).toThrow(expect.objectContaining({ code: "not_head" }));
    COMMANDS.setBackstop(st, head, 10);
    expect(st.orgs.rsn.backstop?.days).toBe(10);
    COMMANDS.remindDue(st, system);
    expect(atRsn(id)).toBe(true);
    // 0 goes back to the default
    COMMANDS.setBackstop(st, head, 0);
    expect(st.orgs.rsn.backstop).toBeUndefined();
  });

  it("the importer sending by hand can't send it earlier, and is told when the desk gets it", () => {
    const id = open({ auto: false });
    put(id, "INV"); put(id, "PL");
    const inv = file(id).checklist.find((i) => i.type === "INV")!.doc!;
    expect(() => COMMANDS.releaseDocuments(st, imp, id, ["rsn"], [inv])).toThrow(expect.objectContaining({ code: "not_yet", message: expect.stringContaining("when the goods ship") }));
  });
});
