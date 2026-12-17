import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { againstTerms } from "@core/bank";
import { billOn, docOn } from "@core/catalog";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Bulk on a chartered vessel: grain, cement or steel carried in bulk, under
// a charter party bill of lading (UCP 600 Art. 22) on paper, with no containers. The seller's weight certificate (draft
// survey or weighbridge) stands in for a packing list. Under a credit, the bill says it is subject to a charter party;
// the banks don't examine the charter party itself.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "IN", post: "novorossiysk", exporter: "ningbo", currency: "USD", incoterm: "CFR Novorossiysk",
  codes: ["1006302100"], share: true, broker: "tpartner", payment: "open", billKind: "paper", bulk: true, etd: "2026-10-10", eta: "2026-10-30", ...more,
}) as NewShipment) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false }); st = seed(AT); st.orgs.severny = { ...st.orgs.severny, member: true }; });

describe("bulk on a chartered vessel", () => {
  it("travels under a charter party bill of lading, with the seller's weight certificate instead of a packing list", () => {
    const id = open();
    const s = file(id);
    expect(s.bulk).toBe(true);
    expect(item(id, "BL")?.label.en).toBe("Charter party bill of lading");
    expect(docOn(s, "BL", "short").en).toBe("Charter party B/L");
    expect(billOn(s).en).toBe("charter party bill of lading");
    expect(item(id, "PL")).toBeUndefined();
    expect(item(id, "WEIGHT")).toMatchObject({ owner: "ningbo" });
    // packed goods in containers: a packing list where their invoice gives no packages or weights, asked once it is in;
    // no weight certificate
    const p = open({ bulk: false });
    expect(item(p, "WEIGHT")).toBeUndefined();
  });

  it("goes by sea on paper only, and stays on its charter party bill", () => {
    expect(() => open({ billKind: "swb" })).toThrow(expect.objectContaining({ code: "bulk_paper" }));
    expect(() => open({ billKind: "ebl" })).toThrow(expect.objectContaining({ code: "bulk_paper" }));
    expect(() => open({ mode: "air", billKind: undefined, post: "airport", incoterm: "CPT Moscow" })).toThrow(expect.objectContaining({ code: "bulk_paper" }));
    const id = open();
    expect(() => COMMANDS.correctDetails(st, imp, id, { billKind: "swb" })).toThrow(expect.objectContaining({ code: "bulk_paper" }));
  });

  it("under a credit, the bill says it is subject to a charter party", () => {
    const id = open({ payment: "lc" });
    FORM.submitDocument(st, imp, id, item(id, "LC")!.key, pdf("lc"), "member", undefined, { number: "ILC-26-31", currency: "USD", total: 900000, validUntil: "2027-04-30" });
    const bl = item(id, "BL")!;
    // (issued by the master or the owners' agent, uploaded as issued: no containers)
    FORM.submitDocument(st, { org: bl.owner, person: Object.values(st.people).find((x) => x.org === bl.owner)!.id }, id, bl.key, pdf("cpbl"), "link", undefined,
      { number: "CP-26-0412", date: "2026-10-12", vessel: "MV Baltic Harvest", voyage: "12", consignee: "gorizont", grossKg: 24_800_000 });
    const row = () => againstTerms(st, file(id)).find((r) => r.label.en === "Charter party");
    expect(row()).toMatchObject({ ok: false });
    expect(row()?.detail.en).toMatch(/subject to a charter party, as a charter party bill of lading must/);
    FORM.submitDocument(st, { org: bl.owner, person: Object.values(st.people).find((x) => x.org === bl.owner)!.id }, id, bl.key, pdf("cpbl-2"), "link", undefined,
      { number: "CP-26-0412", date: "2026-10-12", vessel: "MV Baltic Harvest", voyage: "12", consignee: "gorizont", grossKg: 24_800_000, charterParty: "2026-09-02" });
    expect(row()).toMatchObject({ ok: true });
    expect(row()?.detail.en).toBe("The bill is subject to the charter party dated 2 Sept 2026");
  });
});
