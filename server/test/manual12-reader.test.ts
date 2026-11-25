import fs from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts, type PDFPage } from "pdf-lib";
import { type DocType } from "@core/types";
import { type CountryFile, placeNamed, placesIn, searchPlaces } from "@core/places";
import { readWithRules } from "../src/reader/rules";
import { prefill } from "../src/reader/fields";
import { installServerEnv, loadTariffFile, locodeDir, tariffPath } from "../src/core/env";

// The reader on the documents of the by-hand runs M1-M11 on Test (12-13 November, docs/build/RUN-PLAN.md D548-D564):
// each document as the run uploaded it, its text where it printed it (fixtures/manual12-docs.json: page, line, and each
// run of text with its position and size), read as the run read it. (The runs' prints set a wider type than Helvetica:
// where the gap between two runs decides a table's cells, the fixture keeps the gap the print had. The waybill's
// packages and goods, close enough on the print to read as one cell, are one run; the health certificate's batch stands
// ten points from its quantity, as printed.)

const docs = JSON.parse(fs.readFileSync(`${__dirname}/fixtures/manual12-docs.json`, "utf8")) as Record<string, [number, number, [number, string, number][]][]>;
async function pdfOf(name: string) {
  const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), pages = new Map<number, PDFPage>();
  for (const [page, y, words] of docs[name]) {
    if (!pages.has(page)) pages.set(page, d.addPage([595, 842]));
    for (const [x, s, size] of words) pages.get(page)!.drawText(s, { x, y: 842 - y, size, font: f });
  }
  return Buffer.from(await d.save());
}
const read = async (type: DocType, name: string) => (await readWithRules(type, await pdfOf(name))).reading;
const val = (r: object, k: string) => (r as Record<string, { value?: unknown } | undefined>)[k]?.value;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

describe("a waybill's packages printed with each container's goods (D548, M8 F88)", () => {
  it("\"200 pallets Vitreous china…\" over three rows of \"26 pallets…\": 278 in all, never the first row's 200", async () => {
    const r = await read("SWB", "m8-swb");
    expect(val(r, "packages")).toBe(278);
    expect(val(r, "grossKg")).toBe(90400);
  });
});

describe("a health certificate's goods: a quantity in tonnes, and the batch beside it (D549, M9 F100)", () => {
  it("\"40 TNE\" is no count of packages; \"KAE-1121-2611\" is the batch alone, apart from the quantity set close to it", async () => {
    for (const [type, name] of [["HEALTH", "m9-health"]] as const) {
      const r = await read(type, name);
      expect(r.covers?.batches?.value).toBe("KAE-1121-2611");
      expect(r.covers?.packages).toBeUndefined();
      expect(r.covers?.netKg?.value).toBe(40000);
    }
  });
});

describe("a draft survey's cargo and weight loaded (D550, M10 F104)", () => {
  it("\"Cargo\" over the cement and \"Net weight loaded\" over its tonnes: one line with both", async () => {
    const r = await read("WEIGHT", "m10-weight");
    expect(r.lines).toHaveLength(1);
    expect(r.lines![0].desc?.value).toBe("Ordinary Portland cement CEM I 42.5 N, in bulk");
    expect(r.lines![0].netKg?.value).toBe(25012400);
  });
});

describe("a charter party bill: the master as its issuer, and the charter party's date (D551, M10 F106)", () => {
  it("\"Master of MV Gulf Pioneer\" issues it, never the line saying who signed for him; \"charter party dated 2 Nov 2026\" read", async () => {
    const r = await read("BL", "m10-cpbl");
    expect(val(r, "issuingBody")).toBe("Master of MV Gulf Pioneer");
    expect(val(r, "charterParty")).toBe("2026-11-02");
    // and onto the form as the date it is
    expect(prefill(r, 0.9).entered.charterParty).toBe("2026-11-02");
  });
});

describe("a credit printed over two pages, the message type at the head of the second (D552, M6 F61)", () => {
  it("\":44C:\" at the foot of page one, \"MT 700\" then \"261215\" on page two: the latest date of shipment is 15 December", async () => {
    const r = await read("LC", "m6-lc");
    expect(val(r, "latestShipment")).toBe("2026-12-15");
    expect(val(r, "validUntil")).toBe("2027-01-31");
  });
});

describe("a registry extract's issuer (D553, M6 F67)", () => {
  it("the district court's registry office at its head, never the statement under a box that wraps onto \"carrier\"", async () => {
    expect(val(await read("EXTRACT", "m6-line-registry"), "issuingBody")).toBe("Busan District Court, Registry Office");
  });
});

describe("an air waybill issued by an agent for the airline (D554, M7 F73)", () => {
  it("the airline at its head issues it, not \"agent: Emilia Air Cargo\"; its flights in the box a sea form calls the vessel's", async () => {
    const r = await read("AWB", "m7-awb");
    expect(val(r, "issuingBody")).toBe("Qatar Airways Cargo");
    expect(val(r, "flight")).toBe("QR 128, QR 1076");
    expect(r.vessel).toBeUndefined();
  });
});

describe("an invoice of one line with the shipment's packages and weights in its header (D555, M2 F30)", () => {
  it("\"Packages 240 cartons\", \"Gross / net weight 8,160 kg / 7,200 kg\": the line's", async () => {
    const l = (await read("INV", "m2-invoice")).lines![0];
    expect(l.packages?.value).toBe(240);
    expect(l.grossKg?.value).toBe(8160);
    expect(l.netKg?.value).toBe(7200);
  });
});

describe("a unit as the document prints it (D556, M1 F6)", () => {
  it("\"64 TNE\" stays TNE, as the bank's sentence then prints it", async () => {
    const r = await read("PROFORMA", "m1-proforma");
    expect(r.lines![0].unit?.value).toBe("TNE");
    expect(r.lines![0].qty?.value).toBe(64);
  });
});

describe("a freight invoice's \"Total\" box (D557, M4 F43)", () => {
  it("the amount under \"Total\", USD 1,130.00, never a charge beside it", async () => {
    const r = await read("FREIGHT", "m4-freight");
    expect(val(r, "total")).toBe(1130);
    expect(val(r, "currency")).toBe("USD");
    expect(r.total!.confidence).toBeGreaterThanOrEqual(0.9);
  });
});

describe("a transfer's MT103, printed as boxes or with the IBAN in its text (D558, M10 F103, M5 F50)", () => {
  it("the amount from :32A: after its value date, the account from :59:", async () => {
    const r = await read("SETTLE", "m10-mt103");
    expect(val(r, "total")).toBe(1150000);
    expect(val(r, "currency")).toBe("USD");
    expect(val(r, "payAccount")).toBe("AE070331234567890123456");
  });
  it("the beneficiary's IBAN named in the text", async () => {
    expect(val(await read("SETTLE", "m5-mt103"), "payAccount")).toBe("SA55 8000 0311 6004 2000 1234");
  });
});

describe("a road consignment note (D559, M5 F54, F55)", () => {
  it("the truck and its trailer, the gross weight in the goods' words, the place of taking over without its date", async () => {
    const r = await read("CMR", "m5-cmr");
    expect(val(r, "plate")).toBe("Truck 4512 RSD, trailer 7731 RSD");
    expect(val(r, "grossKg")).toBe(5060);
    expect(val(r, "pol")).toBe("Riyadh, Saudi Arabia");
  });
});

describe("a transit declaration's customs office of departure (D560, M5 F53, M11 F109)", () => {
  it("a name broken after its comma runs on; the office named under the authority's letterhead", async () => {
    expect(val(await read("ENTRYDECL", "m5-entry"), "customsOffice")).toBe("Khorgos customs post, Almaty Region");
    expect(val(await read("ENTRYDECL", "m11-sadecl"), "customsOffice")).toBe("Dostyk customs post, Abai Region");
  });
});

describe("an export declaration of one line (D561, M5 F58)", () => {
  it("the sentence under its table is no part of the goods; its value stated once is the line's", async () => {
    const r = await read("EXPORTDECL", "m5-export-decl");
    expect(r.lines![0].desc?.value).toBe("Wooden office desks, 160 x 80 cm, laminated MDF top with oak veneer, steel frame");
    expect(r.lines![0].value?.value).toBe(69000);
    expect(val(r, "currency")).toBe("SAR");
  });
});

describe("an insurance certificate's insurer and voyage (D562, M11 F107, M2 F31)", () => {
  it("the insurer whole, never its mark; a voyage over several legs from its first place to its last", async () => {
    const r = await read("INSCERT", "m11-insurance");
    expect(val(r, "issuingBody")).toBe("Allianz Global Corporate and Specialty SE");
    expect(val(r, "pol")).toBe("Duisburg");
    expect(val(r, "pod")).toBe("Pogranichny border, Russia");
  });
  it("\"Conveyance: PEARL CANTON V.046W, Nansha to Saint Petersburg\": from Nansha to Saint Petersburg", async () => {
    const r = await read("INSCERT", "m2-insurance");
    expect(val(r, "pol")).toBe("Nansha");
    expect(val(r, "pod")).toBe("Saint Petersburg");
  });
});

describe("a place as documents print it, matched to the place list (D563, M2 F31, M3 F37)", () => {
  const country = (c: string) => placesIn(c, JSON.parse(fs.readFileSync(`${locodeDir()}/${c}.json`, "utf8")) as CountryFile);
  it("an airport by its code in brackets; a port by its name without \"Port\", before the city after it", () => {
    expect(placeNamed(country("DE"), "Frankfurt (FRA)", "air")?.code).toBe("DEFRA");
    expect(placeNamed(country("CN"), "Nansha, Guangzhou", "sea")?.code).toBe("CNNSA");
    expect(placeNamed(country("SA"), "Second Industrial City, Riyadh")?.name).toBe("Riyadh");
  });
  it("the picker finds \"Saint Petersburg\" as it finds \"Saint Petersburg\"", () => {
    expect(searchPlaces(country("RU"), "Saint Petersburg", "sea")[0]?.code).toBe("RULED");
  });
});

describe("a delivery order's free time (D564, M7)", () => {
  it("\"Storage free until 2026-11-16\" is its last free day", async () => {
    expect(val(await read("DO", "m7-do"), "freeUntil")).toBe("2026-11-16");
  });
});
