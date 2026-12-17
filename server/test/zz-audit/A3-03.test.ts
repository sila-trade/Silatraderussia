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

// A3-03: the net weight is never compared between a file's documents. The invoice states 6 240 kg net for the line, the
// packing list 6 800 kg (gross and packages the same on both): every check passes and both documents are "checked". The
// declaration sheet's box 38 then takes the packing list's 6 800 kg (filing.ts), while the value checks weigh the
// invoice's 6 240 kg (signals.ts weighedLines); a duty per kilogram is worked out on the net weight (tariff.ts specificQty).
describe("A3-03: net weight across the invoice and the packing list", () => {
  it("a net weight that differs by 560 kg between the invoice and the packing list is said", () => {
    send("PL", { number: "NB-PL-26-0091", lines: [line({ qty: 0, unitPrice: 0, value: 0, netKg: 6800 })] });
    send("INV", { number: "NB-INV-26-0091", currency: "USD", incoterm: "CFR Saint Petersburg", lines: [line()] });
    const said = checks().filter((c) => (c.state === "fail" || c.state === "warn") && /6[,  ]?800/.test(c.detail.en));
    expect(said.map((c) => c.key)).not.toEqual([]);
  });
});
