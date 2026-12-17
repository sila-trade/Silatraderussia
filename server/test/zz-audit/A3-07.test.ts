import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered } from "@core/actions";
import { FORM } from "../form";
import { runChecks } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

const AT = "2026-10-01T09:00:00.000Z";
const supplier = { org: "ningbo", person: "p-chen" }, importer = { org: "gorizont", person: "p-sokolova" };
let st: State, id: string;
const s = () => st.shipments.find((x) => x.id === id)!;
const row = (t: string) => s().checklist.find((i) => i.type === t)!;
const checks = () => runChecks(st, s());
const G = { desc: "LED panel lights 600x600 mm, 40 W", hs: "9405420039", qty: 2400, unit: "pcs", unitPrice: 9.8, netKg: 6240, grossKg: 6860, packages: 240 };
const line = (over: object = {}) => ({ desc: { en: G.desc }, hs: G.hs, qty: G.qty, unit: G.unit, unitPrice: G.unitPrice, value: 23520, netKg: G.netKg, grossKg: G.grossKg,
  packages: G.packages, origin: "CN", ...over }) as NonNullable<Entered["lines"]>[number];
const send = (t: string, e: Entered, who = supplier) => FORM.submitDocument(st, who, id, row(t).key, { name: `${t}.pdf`, size: 1000 }, "link", t === "BL" ? { dates: { etd: "2026-10-01", eta: "2026-10-20" } } : undefined, e);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); installServerEnv(); setEnv({ fabricate: false }); st = seed(AT);
  id = COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "open", billKind: "swb", share: true, codes: ["9405420039"] })) as string;
});

// A3-07: the invoice is read against its foreign trade contract for the Incoterms rule only, never the named place: a
// contract on CFR Novorossiysk and an invoice on CFR Saint Petersburg pass "Invoice within the contract's terms", though
// box 20 of the declaration carries the rule and the geographical point (Решение КТС № 257, графа 20).
describe("A3-07: the contract's delivery place against the invoice's", () => {
  it("CFR Novorossiysk in the contract and CFR Saint Petersburg on the invoice is said", () => {
    FORM.submitDocument(st, importer, id, row("CONTRACT").key, { name: "CONTRACT.pdf", size: 1000 }, "link", undefined,
      { number: "GT-NB-2026/11", date: "2026-09-01", currency: "USD", incoterm: "CFR Novorossiysk", total: 500000, validUntil: "2027-12-31" });
    send("INV", { number: "NB-INV-26-0091", date: "2026-10-12", currency: "USD", incoterm: "CFR Saint Petersburg", lines: [line()] });
    const c = checks().find((x) => x.key === "contract");
    expect(c?.state).toBe("warn");
  });
});
