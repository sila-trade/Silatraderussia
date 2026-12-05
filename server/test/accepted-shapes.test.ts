import { describe, expect, it } from "vitest";
import { parseArgs, type Caller } from "../src/core/execute";
import { tdFields, type DcsaCtx } from "../src/dcsa/pint";

// What the screens and the server's own jobs send, the server's command list takes (core/registry.ts): a field the rules
// read but the list doesn't name is refused as "invalid arguments" before any rule runs, so the act never happens.
// Both found by running every command the walks use through the server (walk-commands.test.ts, 7 November).

const seat: Caller = { kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "t", ws: "trade", actor: { org: "gorizont", person: "p-sokolova" } };
const SYSTEM: Caller = { kind: "system", actor: { org: "sila", person: "" } };

describe("how a document came in is the server's to say (manual run E1 again)", () => {
  // a packing list the supplier added from its link was recorded as from an account, and its record read "Inside Sila,
  // from a verified account" beside the same supplier's invoice, "Request link (sender not yet a member)"
  const link: Caller = { kind: "link", requestId: "r", shipment: "SF-26-01024", actor: { org: "azahar", person: "p-lucia" } } as unknown as Caller;
  const added = (via?: string) => ["SF-26-01024", "PL", { name: "pl.pdf", size: 9000 }, { number: "CAZ-PL-26-0818" }, undefined, ...(via ? [via] : [])];
  it("an added document is from the link it came by, whatever the sender says", () => {
    expect(parseArgs("addDocument", added(), link).args[5]).toBe("link");
    expect(parseArgs("addDocument", added("member"), link).args[5]).toBe("link");
    expect(parseArgs("addDocument", added("link"), seat).args[5]).toBe("member");
  });
  it("as a submitted one is", () => {
    expect(parseArgs("submitDocument", ["SF-26-01024", "PL", { name: "pl.pdf", size: 9000 }, "member", undefined, { number: "CAZ-PL-26-0818" }], link).args[3]).toBe("link");
  });
});

describe("the server takes what is sent to it", () => {
  it("an invoice's car line with its year of manufacture, as the invoice form asks it (the ЕТТ divides cars by their age, heading 8703)", () => {
    const line = (year: number) => ({ desc: { en: "Passenger car, 1.6 l petrol" }, hs: "8703239999", qty: 1, unit: "pcs", unitPrice: 14500, value: 14500,
      netKg: 1250, grossKg: 1310, packages: 1, origin: "JP", year });
    const sent = (year: number) => ["SF-26-01001", "INV", { name: "invoice.pdf", size: 9000 }, undefined, undefined, { number: "JP-INV-1", currency: "USD", total: 14500, lines: [line(year)] }];
    expect(() => parseArgs("submitDocument", sent(2024), seat)).not.toThrow();
    expect(() => parseArgs("submitDocument", sent(1850), seat)).toThrow(expect.objectContaining({ code: "invalid_arguments" }));
  });

  // a country and a currency are codes of their classifiers, in capitals: never "12", "cn" or "€€€" on the declaration
  // (Решение КТС № 378, прил. 22, 23; DR-05)
  it("a file's country and currency, and a document's, by their classifiers' codes", () => {
    const file = (country: string, currency: string, from?: string) => [{ mode: "sea", country, ...(from ? { from } : {}), post: "spb", currency, incoterm: "FOB Ningbo", codes: ["9405420039"], share: true }];
    expect(() => parseArgs("createShipment", file("CN", "USD"), seat)).not.toThrow();
    expect(() => parseArgs("createShipment", file("BY", "BYN", "VN"), seat)).not.toThrow();
    for (const [c, cur, from] of [["12", "USD"], ["cn", "USD"], ["ZZ", "USD"], ["CN", "€€€"], ["CN", "ZZZ"], ["CN", "   "], ["CN", "usd"], ["CN", "USD", "XX"]])
      expect(() => parseArgs("createShipment", file(c, cur, from), seat), `${c} ${cur} ${from ?? ""}`).toThrow(expect.objectContaining({ code: "invalid_arguments" }));
    const invoice = (currency: string, origin: string) => ["SF-26-01001", "INV", { name: "invoice.pdf", size: 9000 }, undefined, undefined, { number: "INV-1", currency, total: 1,
      lines: [{ desc: { en: "LED panels" }, hs: "9405420039", qty: 1, unit: "pcs", unitPrice: 1, value: 1, netKg: 1, grossKg: 2, packages: 1, origin }] }];
    expect(() => parseArgs("submitDocument", invoice("EUR", "CN"), seat)).not.toThrow();
    expect(() => parseArgs("submitDocument", invoice("ZZZ", "CN"), seat)).toThrow(expect.objectContaining({ code: "invalid_arguments" }));
    expect(() => parseArgs("submitDocument", invoice("EUR", "12"), seat)).toThrow(expect.objectContaining({ code: "invalid_arguments" }));
  });

  it("an eBL from a carrier or another platform with its day shipped on board and planned arrival (dcsa/pint.ts tdFields)", () => {
    const td = { transportDocumentReference: "ONEY123456", isToOrder: true, issueDate: "2026-10-03", shippedOnBoardDate: "2026-10-02",
      transports: { plannedArrivalDate: "2026-10-28", portOfLoading: { UNLocationCode: "CNNGB" }, vesselVoyages: [{ vesselName: "ONE Harmony", carrierExportVoyageNumber: "042W" }] },
      documentParties: { shipper: { partyName: "Ningbo Global Export Co" } }, utilizedTransportEquipments: [{ equipment: { equipmentReference: "ONEU1234566" } }],
      consignmentItems: [{ cargoItems: [{ cargoGrossWeight: { value: 1100, unit: "KGM" }, outerPackaging: { numberOfPackages: 100 } }] }] };
    const f = tdFields({ platform: "SILA" } as DcsaCtx, td as never);
    expect(f).toMatchObject({ onBoard: "2026-10-02T00:00:00.000Z", eta: "2026-10-28T00:00:00.000Z" });
    const sum = "a".repeat(64);
    expect(() => parseArgs("eblIssuedByCarrier", ["pearl", { ...f, holder: "ningbo", td: sum }], SYSTEM)).not.toThrow();
    expect(() => parseArgs("receiveEbl", [{ ...f, holder: "gorizont", platform: "WAVE", td: sum, carrier: { name: "Ocean Network Express", code: "ONEY" }, history: [] }], SYSTEM)).not.toThrow();
  });
});
