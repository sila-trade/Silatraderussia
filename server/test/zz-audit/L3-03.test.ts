// Audit 2026-12-07, L3-03: Сертификат происхождения, выданный после отгрузки без отметки «Выдан впоследствии», проходит проверку претензии на преференцию
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L3-03.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered } from "@core/actions";
import { FORM } from "../form";
import { originClaim, shippedOn } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import { docFields } from "@core/doc-fields";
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

describe("L3-03: a certificate issued after shipment needs the mark «Выдан впоследствии»", () => {
  it("EAV dated 20 November, goods on board 1 November, no mark: the claim is not proved", () => {
    const id = open("VN", "0207141001");
    invoice(id, "0207141001", "VN");
    const swb = item(id, "BL")!;
    // (the bill of lading: the goods on board on 1 November)
    const owner = [seller, imp, broker].find((p) => { try { FORM.submitDocument(st, p, id, swb.key, pdf(`BL-${id}`), "link", { dates: { etd: "2026-11-01", eta: "2026-12-20" } } as never, { number: "BL-1", date: "2026-11-01", onBoard: "2026-11-01", consignee: "gorizont" } as unknown as Entered); return !!file(id).checklist.find((i) => i.key === swb.key)?.doc; } catch { return false; } });
    expect(owner).toBeDefined();
    const bill = st.docs[file(id).checklist.find((i) => i.key === swb.key)!.doc!];
    expect(shippedOn(bill)).toBe("2026-11-01");
    // the certificate is dated 20 November, after the goods went on board
    certificate(id, "agreement", "VN", "2026-11-20");
    const c = originClaim(st, file(id))!;
    // the certificate post-dates the on-board date and nothing says it was issued retrospectively: not proved
    expect(c.proofs.find((p) => p.key === "issued")?.state, "issued after shipment, no mark").not.toBe("ok");
    expect(c.state).not.toBe("pass");
    // and the certificate has a field for the mark «ВЫДАН ВПОСЛЕДСТВИИ» / "ISSUED RETROSPECTIVELY"
    const keys = docFields("COO").map((f) => f.key);
    expect(keys.filter((k) => /retro|after|later/i.test(k)).length, "a field for the mark").toBeGreaterThan(0);
  });
});

