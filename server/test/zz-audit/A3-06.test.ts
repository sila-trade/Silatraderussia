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
const send = (t: string, e: Entered, who = supplier) => FORM.submitDocument(st, who, id, row(t).key, { name: `${t}.pdf`, size: 1000 }, "link", t === "BL" ? { dates: { etd: "2026-10-01", eta: "2026-10-20" } } : undefined, e);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); installServerEnv(); setEnv({ fabricate: false }); st = seed(AT);
  id = COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "open", billKind: "swb", share: true, codes: ["9405420039"] })) as string;
});

// A3-06: a container number whose first letter is Cyrillic (М, U+041C, typed on a Russian keyboard or read so by the OCR)
// is dropped from the ISO 6346 check without a word: the references check filters /^[A-Z]/ (engine.ts), so a wrong check
// digit passes, where the same number in Latin letters is warned.
describe("A3-06: a container with a Cyrillic look-alike letter", () => {
  it("is checked as the Latin number it looks like: a wrong check digit is warned", () => {
    send("BL", { number: "PELNGB26047118", consignee: "gorizont", container: "МSCU1234567", packages: 240 });
    const refs = checks().find((c) => c.key === "references");
    expect(refs?.state).toBe("warn");
    expect(refs?.detail.en).toMatch(/check digit should be 6/);
  });
});
