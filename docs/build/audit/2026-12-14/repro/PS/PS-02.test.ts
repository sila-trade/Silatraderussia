// PS-02 repro (red while the defect stands): goods of the Union from another member state have no customs declaration
// and no customs value (Договор о ЕАЭС, прил. 18, п. 14: the VAT base is the price payable to the supplier), so the file
// asks no freight invoice "for the customs value" and says nothing of customs adding the insurance premium.
// Run: cd server && npx vitest run --dir <this folder> PS-02
import { beforeAll, beforeEach, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { goodToAdd, rowDueWords } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../server/src/core/env";

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" }); });
const open = (country: string, incoterm: string) => COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, { mode: "rail", country, post: "moscow_rail",
  exporter: "ningbo", currency: "USD", incoterm, codes: ["6109100000"], share: false, payment: "open", etd: "2026-10-05", eta: "2026-10-15" } as never) as string;

it("FCA from Kazakhstan: no freight invoice row, no 'Before declaration' on any row", () => {
  const id = open("KZ", "FCA Almaty"), s = st.shipments.find((x) => x.id === id)!;
  expect(s.checklist.map((i) => i.type)).not.toContain("FREIGHT");
  for (const i of s.checklist) expect(rowDueWords(s, i, Date.parse(AT))?.ru ?? "").not.toBe("До декларирования");
});

it("CPT from Kazakhstan: the buyer's insurance is not said to be added by customs", () => {
  const id = open("KZ", "CPT Moscow"), s = st.shipments.find((x) => x.id === id)!;
  // (the "Good to add" list under the checklist, checklist.tsx: each rule's optional line)
  const said = goodToAdd(st, s).map((r) => JSON.stringify(r.optional ?? {})).join(" ");
  expect(said).not.toMatch(/customs adds the premium|таможня добавляет премию/);
});
