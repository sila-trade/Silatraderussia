import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { FX_CBR, setRates } from "@core/tariff";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { FORM } from "../form";
import { POSTS } from "@core/catalog";
import { runChecks } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Shipment, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// Every kind of import, walked from opening to the declaration through Sila's core, the way its parties work it: each
// document comes from its owner when practice asks for it. At every step, for every party on the file: nobody is asked
// for something before its time, nobody outside the sale and its banks sees the banks' papers or steps, and every
// party has a next step that says what to do when there is something for it to do.

const DAY = 86_400_000;
const AT = Date.parse("2026-10-01T09:00:00.000Z");
const iso = (t: number) => new Date(t).toISOString();

const LAMPS = "9405420039", TYRES = "4011100003";

let st: State;
let now = AT;
const imp = { org: "yugstroy", person: "p-akuznetsov" };
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const personOf = (org: string) => Object.values(st.people).find((p) => p.org === org && !p.left)!;
const actor = (org: string) => ({ org, person: personOf(org).id });

/** What a document's sender states on it, as little as the product takes. */
function entered(s: Shipment, type: string, n: number): Entered {
  const lines = s.lines.map((l) => ({ ...l, desc: l.desc ?? { en: "Goods" }, qty: l.qty || 100, unit: l.unit || "kg", unitPrice: l.unitPrice || 10, value: (l.qty || 100) * (l.unitPrice || 10), netKg: l.netKg || 100, grossKg: l.grossKg || 110, packages: l.packages || 10, origin: l.origin || s.origin.country }));
  const base: Entered = { number: `${type}-${n}`, date: iso(now).slice(0, 10) } as Entered;
  if (type === "INV" || type === "PROFORMA") return { ...base, currency: "USD", incoterm: s.incoterm, lines } as Entered;
  // food's batch and expiry on the list, and the health certificate's reference to verify it: the law asks both
  if (type === "PL") return { ...base, lines: lines.map((l) => ({ ...l, batch: "B-1", expires: iso(now + 365 * DAY).slice(0, 10) })) } as Entered;
  if (type === "HEALTH") return { ...base, verifyRef: `V-${n}` } as Entered;
  // the transport document: the consignee as the terms of payment have it (to the shipper's order for a bill under the
  // banks, consigned to the importer's bank for a waybill under them, else the importer), loaded and bound for the file's
  // post, as the transport document names it (a waybill's airport, a consignment note's border post: engine.ts check "place")
  if (["BL", "EBL", "SWB", "AWB", "CMR"].includes(type)) {
    const banks = s.payment === "lc" || s.payment === "cad";
    const order = (type === "BL" || type === "EBL") && s.billKind !== "swb";
    const consignee = banks ? (order ? s.exporter : s.bank ?? s.importer) : s.importer;
    return { ...base, consignee, onBoard: iso(now).slice(0, 10), packages: lines.reduce((a, l) => a + l.packages, 0), grossKg: lines.reduce((a, l) => a + l.grossKg, 0), pod: POSTS[s.post].name.en, pol: "Origin" } as Entered;
  }
  if (type === "LC") return { ...base, currency: "USD", total: 1_000_000, latestShipment: iso(now + 30 * DAY).slice(0, 10), validUntil: iso(now + 60 * DAY).slice(0, 10), availableWith: "Any bank" } as Entered;
  return base;
}






beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setRates({ USD: 80, EUR: 92 }, { date: "2026-10-01", source: FX_CBR }); now = AT; setEnv({ fabricate: false, now: () => now }); st = seed(iso(AT)); st.orgs.severny.verified = "verified"; });



// A7-04: one truck carries several suppliers' consignments to one importer, each sold under its own contract and on its
// own Incoterm (in the real broker pack: FCA for most suppliers, DAP and CIP for others, invoices in USD, RUB and EUR).
// Sila opens the file on one Incoterm and checks every supplier's invoice against it: the second supplier's true invoice
// fails "Инвойс на условиях сделки", and nothing on the file can record that supplier's own terms.
describe("A7-04 several suppliers in one truck, each on its own Incoterm", () => {
  it("toros sells FCA Istanbul, izmir sells DAP Verkhny Lars: each invoice is checked against its own sale's terms", () => {
    st.orgs.izmir.verified = "verified";
    const id = COMMANDS.createShipment(st, imp, withProducts({ share: true, broker: "tpartner", exporter: "toros", currency: "USD", post: "verkhny_lars", mode: "land", country: "TR", incoterm: "FCA Istanbul", codes: [TYRES], payment: "open",
      others: [{ exporter: "izmir", codes: [LAMPS], origin: "TR", incoterm: "DAP Verkhny Lars" }], etd: iso(AT + 5 * DAY), eta: iso(AT + 12 * DAY) }) as unknown as NewShipment) as string;
    let n = 300;
    for (const it of file(id).checklist.filter((i) => i.type === "INV")) {
      const e = entered(file(id), "INV", n++) as Entered & { lines: { hs: string }[] };
      const theirs = it.owner === "izmir";
      const ent = { ...e, incoterm: theirs ? "DAP Verkhny Lars" : "FCA Istanbul", currency: theirs ? "RUB" : "USD", lines: e.lines.filter((l) => (theirs ? l.hs === LAMPS : l.hs === TYRES)) } as Entered;
      FORM.submitDocument(st, actor(it.owner), id, it.key, { name: "inv.pdf", size: 1000, sha256: n.toString(16).padStart(64, "0") }, "link", undefined, ent);
    }
    const terms = runChecks(st, file(id)).find((c) => c.key === "terms")!;
    expect(terms.state, terms.detail?.ru).not.toBe("fail");
  });
});
