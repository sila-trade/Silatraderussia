// Audit 2026-12-07, L3-02: Прямая поставка засчитывается по одной стране отправления: перегрузка в коносаменте и отсутствие документа о прямой поставке не учитываются
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L3-02.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered } from "@core/actions";
import { FORM } from "../form";
import { originClaim } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// Audit L3 (temporary): a free trade agreement's certificate issued after the goods were shipped, and the agreement's
// direct consignment, as the origin claim checks them.

const AT = "2026-11-29T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.part && !i.question);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const open = (country: string, code: string, from?: string) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country, ...(from ? { from } : {}), post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
    codes: [code], share: true, broker: "tpartner", payment: "open", billKind: "swb" }) as never) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  COMMANDS.acceptShipment(st, broker, id);
  return id;
};
let n = 0;
const invoice = (id: string, hs: string, origin: string, value = 4000) =>
  FORM.submitDocument(st, seller, id, item(id, "INV")!.key, pdf(`INV-${id}-${n++}`), "link", undefined, { number: `INV-${id}-${n}`, currency: "USD", incoterm: "CIF Saint Petersburg", total: value,
    lines: [{ hs, desc: { en: "Goods" }, qty: 100, unit: "KGM", unitPrice: value / 100, value, origin, packages: 10, grossKg: 1100, netKg: 1000 }] } as unknown as Entered);
const certificate = (id: string, form: string, issuedIn: string, date: string) =>
  FORM.submitDocument(st, seller, id, item(id, "COO")!.key, pdf(`COO-${id}-${n++}`), "link", undefined, { number: `CO-${n}`, date, form, issuedIn, issuingBody: "Authorised body" } as unknown as Entered);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); setRates({ EUR: 100, USD: 90 }, { date: "2026-11-24", source: "Bank of Russia" }); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });


const direct = (id: string) => originClaim(st, file(id))!.proofs.find((p) => p.key === "direct")?.state;
const bill = (id: string, more: Record<string, unknown>) => {
  const key = item(id, "BL")!.key;
  for (const p of [seller, imp, broker]) {
    try { FORM.submitDocument(st, p, id, key, pdf(`BL-${id}-${n++}`), "link", { dates: { etd: "2026-11-01", eta: "2026-12-20" } } as never,
      { number: `BL-${n}`, date: "2026-11-01", onBoard: "2026-11-01", consignee: "gorizont", ...more } as unknown as Entered); } catch { continue; }
    if (file(id).checklist.find((i) => i.key === key)?.doc) return;
  }
  throw new Error("no party could send the bill");
};

describe("L3-02: direct consignment is proved by the transport document, not by the country of dispatch", () => {
  it("VN under the agreement, no transport document yet: direct is still open", () => {
    const id = open("VN", "0207141001");
    invoice(id, "0207141001", "VN");
    certificate(id, "agreement", "VN", "2026-10-25");
    expect(direct(id), "nothing shows how the goods travelled: judged once the transport document is in (R2-99)").toBe("missing");
  });

  it("VN under the agreement, the bill shows transshipment at Rotterdam: direct is open, not ok", () => {
    const id = open("VN", "0207141001");
    invoice(id, "0207141001", "VN");
    certificate(id, "agreement", "VN", "2026-10-25");
    bill(id, { pol: "Ho Chi Minh City", polCode: "VNSGN", transshipAt: "Rotterdam", vessel: "X", voyage: "1", container: "MSKU1234565", packages: 10, grossKg: 1100 });
    expect(direct(id), "transshipped: the agreement's art. 4.9 п. 3 documents are owed").toBe("open");
  });
});
