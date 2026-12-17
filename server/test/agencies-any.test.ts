import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { agencyDecides, agencyScope, deciders, outcomesOf, regimeOf, suggestPath } from "@core/agency";
import { govUses } from "@core/gov";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { seesDoc } from "@core/view";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Any agency the tariff names works on Sila by the body it is, never by its record's id: Sila's staff put it on the
// platform; with no scheme of its own written here it sees its files, asks for what it needs and records the release
// or refusal its own system decided, with its reference, and has no plan step. A body not on Sila is still named to
// the importer as deciding on the declaration in its own system. A valuation answer reaches the body that asked.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
const sila = { org: "sila", person: "" };
const BASE = { mode: "sea" as const, country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB", payment: "open" as const, billKind: "paper" as const, share: true, broker: "tpartner" };
let st: State;
// the broker takes on the shipment its client asked it to clear
const take = (id: string) => { const s = st.shipments.find((x) => x.id === id)!; if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s.awaitingBroker && !p.left)!.id }, id); return id; };
const file = (id: string) => st.shipments.find((s) => s.id === id)!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  // (the agencies' own acts, built for when they act on Sila: env.ts agenciesAct; the MVP has them view only)
  resetEnv(); setEnv({ agenciesAct: true }); st = seed(AT);
  sila.person = Object.values(st.people).find((p) => st.orgs[p.org]?.kind === "operator")!.id;
  sila.org = st.people[sila.person].org;
});
// agencies on Sila and what follows the filing: built for a later stage, off in the MVP (env.ts)
beforeEach(() => { setEnv({ agencies: true, afterFiling: true }); });

/** A file whose goods have shipped: the invoice, the packing list and the bill of lading in, sent as they come. */
function sentIn(codes: string[]) {
  const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...BASE, codes })) as string);
  // (the invoice first: it gives no packages or weights, so the packing list is asked after it, графы 31, 35 и 38 ДТ,
  // Решение КТС № 257)
  for (const t of ["INV", "PL", "BL"]) {
    const it = file(id).checklist.find((i) => i.type === t)!;
    const by = it.owner === supplier.org ? supplier : { org: it.owner, person: Object.values(st.people).find((p) => p.org === it.owner && !p.left)!.id };
    FORM.submitDocument(st, by, id, it.key, { name: `${t}.pdf`, size: 1000 }, by === supplier ? "link" : "member", undefined, { number: `${t}-1` });
  }
  COMMANDS.setDistribution(st, imp, id, true);
  return id;
}

describe("an agency on Sila", () => {
  it("is the quarantine authority by the tariff's numbers it answers for, whatever its record's id", () => {
    st.orgs["org-agri"] = { ...st.orgs.rsn, id: "org-agri" };
    delete (st.orgs as Record<string, unknown>).rsn;
    expect(regimeOf(st.orgs["org-agri"])?.scheme).toBe("quarantine");
    const uses = govUses(st, "org-agri");
    expect(uses).toEqual(expect.arrayContaining(["INV", "PL", "VET", "PHYTO", "IMPPERMIT"]));
    expect(uses).not.toContain("COC");
  });

  it("put on Sila by its staff, works on its desk from its own law: Rosselkhoznadzor's quarantine control", () => {
    delete (st.orgs as Record<string, unknown>).rsn;
    const rsn = COMMANDS.addOrg(st, sila, { kind: "agency", body: "ru-rsn", email: "border@fsvps.example" }) as string;
    expect(st.orgs[rsn].agencies).toEqual([1, 2, 3, 13, 14]);
    // one agency per body
    expect(COMMANDS.addOrg(st, sila, { kind: "agency", body: "ru-rsn", email: "other@fsvps.example" })).toBe(rsn);
    expect(() => COMMANDS.addOrg(st, sila, { kind: "agency", body: "nobody", email: "x@nobody.example" })).toThrow(expect.objectContaining({ code: "not_a_body" }));
    const o = st.orgs[rsn];
    expect(regimeOf(o)?.scheme).toBe("quarantine");
    expect(agencyScope(o)?.paths).toEqual(["quarantine", "sample", "inspection"]);
    expect(outcomesOf(o)).toEqual(["released", "quarantine", "treat", "reexport", "destroy"]);
    expect(govUses(st, rsn)).toEqual(expect.arrayContaining(["INV", "PL", "PHYTO", "IMPPERMIT"]));
    const head = COMMANDS.addPersonAt(st, sila, rsn, { name: "Head of the border post", email: "head@fsvps.example" }) as string;
    const officer = { org: rsn, person: head };
    // live plants: the file reaches it once they ship; inspected at the border post, sampled where it finds cause
    const id = sentIn(["0602903000"]);
    expect(file(id).customs.agencies).toContain(rsn);
    expect(suggestPath(st, file(id), o)).toMatchObject({ path: "inspection", alt: "sample", set: false });
    expect(() => COMMANDS.planAgency(st, officer, id, "documents")).toThrow(expect.objectContaining({ code: "no_plan" }));
    expect(() => COMMANDS.recordOutcome(st, officer, id, "temporary", "Q-1")).toThrow(expect.objectContaining({ code: "not_an_outcome" }));
    COMMANDS.recordOutcome(st, officer, id, "reexport", "Q-26-118", "Soil on the roots");
    expect(file(id).agencies?.[rsn]?.outcome?.kind).toBe("reexport");
    // the refusal is on the supplier's record, and customs at the post hears of it
    expect(st.orgs.ningbo.refused?.some((r) => r.org === rsn && r.file === id)).toBe(true);
    expect(st.notices.some((n) => n.ws === "customs" && n.title.en.startsWith(`${o.short.en}: Import refused: the goods are taken out · ${id}`))).toBe(true);
  });
});

describe("a body the lists name that isn't on Sila", () => {
  it("is named to the importer as deciding on the declaration in its own system", () => {
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...BASE, codes: ["3004900008"] })) as string);
    const named = deciders(st, file(id));
    expect(named.map((d) => d.id)).toContain("ru-minzdrav");
    expect(agencyDecides(st, file(id)).en).toMatch(/Ministry of Health .*decides on the declaration in its own system/);
  });
});

describe("a valuation query", () => {
  it("reaches the body that asked and the broker who answers it in the customs system: the remittance the importer sends", () => {
    const id = sentIn(["1006302100"]);
    const officer = { org: "fts", person: Object.values(st.people).find((p) => p.org === "fts")!.id };
    COMMANDS.askDocuments(st, officer, id, [{ type: "REMIT", text: { en: "Proof of the price paid, please." } }]);
    const it = file(id).checklist.find((i) => i.type === "REMIT" && i.question)!;
    expect(it.owner).toBe("gorizont");
    FORM.submitDocument(st, imp, id, it.key, { name: "remit.pdf", size: 1000 }, "member", undefined, { number: "TT-881" });
    const doc = file(id).checklist.find((i) => i.key === it.key)!.doc!;
    // sent on to customs as it was asked for: customs sees it, and the broker, who declares with it (box 44, code
    // 04023); Rosselkhoznadzor doesn't
    expect(seesDoc(st, file(id), "fts", doc)).toBe(true);
    expect(seesDoc(st, file(id), "rsn", doc)).toBe(false);
    expect(seesDoc(st, file(id), "tpartner", doc)).toBe(true);
    expect(file(id).customs.questions.find((q) => q.id === it.question)?.state).not.toBe("open");
  });
});
