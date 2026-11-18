import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { agencyDecides, agencyScope, deciders, lawRequires, outcomesOf, regimeOf, suggestPath } from "@core/agency";
import { govUses } from "@core/gov";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { seesDoc } from "@core/view";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Any agency the tariff names works on Sila by the body it is, never by its record's id: Sila's staff put it on the
// platform; with no scheme of its own written here it sees its files, asks for what it needs and records the release
// or refusal its own system decided, with its reference, and has no plan step. A body not on Sila is still named to
// the importer as deciding on the declaration in its own system. A valuation answer reaches the body that asked.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, supplier = { org: "ningbo", person: "p-chen" };
const sila = { org: "sila", person: "" };
const BASE = { mode: "sea" as const, country: "IN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "FOB", payment: "open" as const, billKind: "paper" as const, share: true, broker: "mirqab" };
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
  const id = take(COMMANDS.createShipment(st, imp, { ...BASE, codes }) as string);
  // (the invoice first: it gives no packages or weights, so the packing list is asked after it, Customs Instruction 43/2024)
  for (const t of ["INV", "PL", "BL"]) {
    const it = file(id).checklist.find((i) => i.type === t)!;
    const by = it.owner === supplier.org ? supplier : { org: it.owner, person: Object.values(st.people).find((p) => p.org === it.owner && !p.left)!.id };
    FORM.submitDocument(st, by, id, it.key, { name: `${t}.pdf`, size: 1000 }, by === supplier ? "link" : "member", undefined, { number: `${t}-1` });
  }
  COMMANDS.setDistribution(st, imp, id, true);
  return id;
}

describe("an agency on Sila", () => {
  it("is the food authority by the tariff's numbers it answers for, whatever its record's id", () => {
    st.orgs["org-food"] = { ...st.orgs.pafn, id: "org-food" };
    delete (st.orgs as Record<string, unknown>).pafn;
    expect(regimeOf(st.orgs["org-food"])?.scheme).toBe("food");
    const uses = govUses(st, "org-food");
    expect(uses).toContain("DO");
    expect(uses).toContain("HEALTH");
    expect(uses).not.toContain("KTIR");
    const id = sentIn(["100630000000"]);
    // the law asks the food's packing list for batch and expiry, with or without the authority on Sila
    expect(lawRequires(st, file(id), "PL", { lines: file(id).lines }).map((x) => x.key)).toContain("lines.0.batch");
  });

  it("put on Sila by its staff, works on its desk from its own law: PAAF's quarantine", () => {
    const paaf = COMMANDS.addOrg(st, sila, { kind: "agency", body: "paaf", email: "ports@paaf.example" }) as string;
    expect(st.orgs[paaf].agencies).toEqual([1, 24, 26]);
    // one agency per body
    expect(COMMANDS.addOrg(st, sila, { kind: "agency", body: "paaf", email: "other@paaf.example" })).toBe(paaf);
    expect(() => COMMANDS.addOrg(st, sila, { kind: "agency", body: "gcc", email: "x@gcc.example" })).toThrow(expect.objectContaining({ code: "not_a_body" }));
    const o = st.orgs[paaf];
    expect(regimeOf(o)?.scheme).toBe("quarantine");
    expect(agencyScope(o)?.paths).toEqual(["quarantine", "sample", "inspection"]);
    expect(outcomesOf(o)).toEqual(["released", "quarantine", "treat", "reexport", "destroy"]);
    expect(govUses(st, paaf)).toEqual(expect.arrayContaining(["INV", "PL", "PHYTO", "PAAF"]));
    const head = COMMANDS.addPersonAt(st, sila, paaf, { name: "Head of quarantine", email: "head@paaf.example" }) as string;
    const officer = { org: paaf, person: head };
    // live plants: the file reaches PAAF once they ship; inspected at the point of entry, sampled where it finds cause
    const id = sentIn(["060290009999"]);
    expect(file(id).customs.agencies).toContain(paaf);
    expect(suggestPath(st, file(id), o)).toMatchObject({ path: "inspection", alt: "sample", set: false });
    expect(() => COMMANDS.planAgency(st, officer, id, "documents")).toThrow(expect.objectContaining({ code: "no_plan" }));
    expect(() => COMMANDS.recordOutcome(st, officer, id, "temporary", "Q-1")).toThrow(expect.objectContaining({ code: "not_an_outcome" }));
    COMMANDS.recordOutcome(st, officer, id, "reexport", "Q-26-118", "Soil on the roots");
    expect(file(id).agencies?.[paaf]?.outcome?.kind).toBe("reexport");
    // the refusal is on the supplier's record, and customs at the post hears of it
    expect(st.orgs.ningbo.refused?.some((r) => r.org === paaf && r.file === id)).toBe(true)
    expect(st.notices.some((n) => n.ws === "customs" && n.title.en.startsWith(`${o.short.en}: Refused: returned at the importer's cost · ${id}`))).toBe(true);
  });
});

describe("a body the tariff names that isn't on Sila", () => {
  it("is named to the importer as deciding on the declaration in its own system", () => {
    const id = take(COMMANDS.createShipment(st, imp, { ...BASE, codes: ["300490919999"] }) as string);
    const named = deciders(st, file(id));
    expect(named.map((d) => d.id)).toContain("moh");
    expect(agencyDecides(st, file(id)).en).toMatch(/Ministry of Health .*decides on the declaration in its own system/);
  });
});

describe("a valuation query", () => {
  it("reaches the body that asked: the remittance the importer sends customs, and no one else", () => {
    const id = sentIn(["100630000000"]);
    const officer = { org: "kgac", person: Object.values(st.people).find((p) => p.org === "kgac")!.id };
    COMMANDS.askDocuments(st, officer, id, [{ type: "REMIT", text: { en: "Proof of the price paid, please.", ar: "إثبات الثمن المدفوع من فضلكم." } }]);
    const it = file(id).checklist.find((i) => i.type === "REMIT" && i.question)!;
    expect(it.owner).toBe("gulf");
    FORM.submitDocument(st, imp, id, it.key, { name: "remit.pdf", size: 1000 }, "member", undefined, { number: "TT-881" });
    const doc = file(id).checklist.find((i) => i.key === it.key)!.doc!;
    // sent on to customs as it was asked for: customs sees it; PAFN and the broker don't
    expect(seesDoc(st, file(id), "kgac", doc)).toBe(true);
    expect(seesDoc(st, file(id), "pafn", doc)).toBe(false);
    expect(seesDoc(st, file(id), "mirqab", doc)).toBe(false);
    expect(file(id).customs.questions.find((q) => q.id === it.question)?.state).not.toBe("open");
  });
});
