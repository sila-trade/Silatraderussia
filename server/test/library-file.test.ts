import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { extrasFor, fileLineOf } from "@core/library";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Shipment, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// What the library says of a document on one file (library.ts): the documents a party adds beyond the checklist, for
// its role, the file's terms, payment and stage (extrasFor), and the one line a file's window says of a document type,
// from the file's own terms, never the library's general description (fileLineOf, the owner, c108).

const AT = "2026-10-01T09:00:00.000Z", now = Date.parse(AT);
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const open = (incoterm: string) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm, codes: ["8414510000"], payment: "open", billKind: "swb", share: false })) as string;
  return st.shipments.find((s) => s.id === id)!;
};
const types = (s: Shipment, role: "importer" | "exporter") => extrasFor(s, role, now).map((e) => e.type);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => now }); st = seed(AT); });

describe("a document on one file", () => {
  it("is added beyond the checklist by the party, terms, payment and stage it belongs to", () => {
    const cif = open("CIF Saint Petersburg"), fob = open("FOB Shanghai");
    // the freight's invoice is the buyer's under E and F terms
    expect(types({ ...cif, incoterm: "FOB Shanghai" }, "importer")).toContain("FREIGHT");
    expect(types(cif, "importer")).not.toContain("FREIGHT");
    // the insurance: the buyer's unless the seller insures under CIF or CIP
    expect(types(fob, "importer")).toContain("INSCERT");
    expect(types(fob, "exporter")).not.toContain("INSCERT");
    // the payment decides the importer's remittance, the seller's payment request and its sight draft (URC 522 Art. 2(b), 7)
    expect(types({ ...cif, payment: "advance" }, "importer")).toContain("REMIT");
    expect(types(cif, "importer")).not.toContain("REMIT");
    expect(types(cif, "exporter")).toContain("PAYREQ");
    expect(types({ ...cif, payment: "cad" }, "exporter")).toEqual(expect.arrayContaining(["BOE"]));
    expect(types({ ...cif, payment: "cad", collection: "da" } as Shipment, "exporter")).not.toContain("BOE");
    // damage, survey and claim once the goods are in; the carrier's indemnity within a week of arrival
    expect(types(cif, "importer")).not.toEqual(expect.arrayContaining(["DMG"]));
    expect(types({ ...cif, eta: "2026-09-01" }, "importer")).toEqual(expect.arrayContaining(["DMG", "SURVEY", "CLAIM", "LOI"]));
    // never what the checklist already asks
    for (const t of cif.checklist.map((i) => i.type)) expect(types(cif, "importer")).not.toContain(t);
  });

  it("says in one line who insures and who pays the freight under the file's terms", () => {
    const cif = open("CIF Saint Petersburg");
    expect(fileLineOf(cif, "INSPOL")).toEqual({ en: "Under CIF the seller insures", ru: "По CIF страхует продавец" });
    expect(fileLineOf({ ...cif, incoterm: "FOB Shanghai" }, "INSCERT")?.en).toBe("Under FOB the buyer insures");
    expect(fileLineOf(cif, "FREIGHT")?.en).toBe("Under CIF the seller pays the freight");
    expect(fileLineOf({ ...cif, incoterm: "FOB Shanghai" }, "FREIGHT")?.en).toBe("Under FOB the buyer pays the freight");
    // a document the terms say nothing of, or a file with no terms, has no line of its own
    expect(fileLineOf(cif, "INV")).toBeUndefined();
    expect(fileLineOf({ ...cif, incoterm: "" }, "INSPOL")).toBeUndefined();
  });
});
