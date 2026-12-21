import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { billOfTitle, billOn, givesSailing, seaLeg, transportRow, transportRowType, travelsBy } from "@core/catalog";
import { carriageCard } from "@core/party-cards";
import { sheetRows, transitDeclaration } from "@core/filing";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { bankDocsFor, goodToAdd, orderBill, shippedBy, transportDoc } from "@core/engine";
import { whereNow } from "@core/desk-card";
import { resetEnv, setEnv } from "@core/env";
import { originalsOwed } from "@core/originals";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// One multimodal transport document: goods from China by sea to Dammam, then
// by truck to Russia's border at Pogranichny, under one multimodal bill of lading the forwarder issues at origin (FIATA
// FBL; UCP 600 Art. 19). It is the road file's transport document in place of the road consignment note, and a document
// of title: its originals go by courier or through the banks, not with the truck.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, withProducts({
  mode: "land", country: "CN", post: "pogranichny", exporter: "ningbo", currency: "USD", incoterm: "CPT Moscow",
  codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", multimodal: true, etd: "2026-10-05", eta: "2026-11-02", ...more,
}) as NewShipment) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false }); st = seed(AT); });

describe("one multimodal bill from origin", () => {
  it("is the road file's transport document in place of the road consignment note", () => {
    const id = open();
    expect(file(id).multimodal).toBe(true);
    expect(item(id, "FBL")).toMatchObject({ owner: "ningbo" });
    expect(item(id, "CMR")).toBeUndefined();
    expect(billOn(file(id)).en).toBe("multimodal bill of lading");
    // a road file under the truck's own consignment note keeps it
    const r = open({ multimodal: false, country: "TR", exporter: "toros", post: "verkhny_lars" });
    expect(item(r, "CMR")).toBeDefined();
    expect(item(r, "FBL")).toBeUndefined();
    // and only a file arriving by road, or by rail to a station inland: never at a port or a rail crossing
    expect(() => open({ mode: "sea", post: "spb", billKind: "paper", incoterm: "CIF Saint Petersburg" })).toThrow(expect.objectContaining({ code: "multimodal_road" }));
    expect(() => open({ mode: "rail", post: "zabaikalsk", incoterm: "CPT Zabaikalsk" })).toThrow(expect.objectContaining({ code: "multimodal_road" }));
  });

  it("by sea to an EAEU port, then by rail in customs transit to a station inland: the transit declaration with it (QA WL-08)", () => {
    // (TRADE-FLOWS S9b; ТК ЕАЭС ст. 105 п. 3, 142 п. 3 подп. 2, 145 п. 2)
    const id = open({ mode: "rail", post: "moscow_rail" });
    expect(file(id)).toMatchObject({ multimodal: true, transit: true });
    expect(item(id, "FBL")).toMatchObject({ owner: "ningbo" });
    expect(item(id, "CIM")).toBeUndefined();
    expect(item(id, "ENTRYDECL")).toMatchObject({ owner: "ningbo", label: { ru: "Транзитная декларация" } });
    expect(transportRowType(file(id))).toBe("FBL");
    expect(billOfTitle(file(id))).toBe(true);
    expect(travelsBy(file(id)).ru).toBe("Море и железная дорога");
    // the transit declaration, by the number customs registered it under, is the declaration's previous document
    const ningbo = { org: "ningbo", person: "p-chen" };
    FORM.submitDocument(st, ningbo, id, item(id, "FBL")!.key, pdf("fbl"), "link", undefined,
      { number: "FBL-26-0518", date: "2026-10-06", consignee: "gorizont", vessel: "Orient Star", voyage: "2611W", container: "TGHU1234567", grossKg: 3200, packages: 120, pod: "Moscow railway stations" } as never);
    // (delivering at the station of destination, as the file's post)
    expect(file(id).checks.find((c) => c.key === "place")?.state).toBe("pass");
    const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
    const td = () => sheetRows(st, file(id), st.orgs.tpartner, words as never).find((r) => r.k === "Transit declaration (previous document)");
    expect(td()).toBeUndefined();
    // (the goods entered the Union by sea: box 25 is the sea's, box 21 the vessel, Решение КТС № 257)
    const rows = sheetRows(st, file(id), st.orgs.tpartner, words as never);
    expect(rows.find((r) => r.k === "Mode of transport")?.v).toBe("Sea transport · 10");
    expect(rows.find((r) => r.k === "Vessel and voyage")?.v).toBe("Orient Star · 2611W");
    // (box 29 names the office the goods entered by from its code in the classifier, never the body that issued the transit
    // declaration: RA-121)
    FORM.submitDocument(st, ningbo, id, item(id, "ENTRYDECL")!.key, pdf("td"), "link", undefined, { number: "10702030/081026/0012345", date: "2026-10-08", issuingBody: "Владивостокская таможня", entryPost: "10702030" } as never);
    expect(td()?.v).toBe("10702030/081026/0012345");
    expect(sheetRows(st, file(id), st.orgs.tpartner, words as never).find((r) => r.k === "Customs office of entry")?.v).toBe("Таможенный пост Морской порт Владивосток · 10702030");
  });

  it("by sea to an EAEU port, then by rail: the sea bill and the rail note, two documents of one file, the carriage card naming both legs (QA WL-08)", () => {
    const id = open({ mode: "rail", post: "moscow_rail", multimodal: false, asked: ["M-BL-RAIL"] } as never);
    expect(item(id, "BL")).toMatchObject({ owner: "ningbo" });
    expect(item(id, "CIM")).toBeDefined();
    expect(item(id, "FBL")).toBeUndefined();
    // (the rail note stays the transport document, in transit; the goods came in by sea: boxes 25 and 21 are the sea's)
    expect(transportRowType(file(id))).toBe("CIM");
    expect(seaLeg(file(id))).toBe(true);
    // (both legs on the carriage card; the rule only where the goods come to a station inland, and only when asked)
    expect(carriageCard(st, file(id))?.now.en).toMatch(/^By sea to an EAEU port under the sea bill of lading, then by rail/);
    expect(carriageCard(st, file(open({ mode: "rail", post: "moscow_rail", multimodal: true })))?.now.en).toMatch(/^Under one multimodal bill of lading from origin: by sea to an EAEU port, then by rail/);
    // (and once the bill is in, the goods are gone: nothing to change)
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, item(id, "BL")!.key, pdf("bl"), "link", undefined,
      { number: "BL-26-0518", date: "2026-10-06", consignee: "gorizont", vessel: "Orient Star", voyage: "2611W", container: "TGHU1234567", grossKg: 3200, packages: 120 } as never);
    const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
    const rows = sheetRows(st, file(id), st.orgs.tpartner, words as never);
    expect(rows.find((r) => r.k === "Mode of transport")?.v).toBe("Sea transport · 10");
    expect(rows.find((r) => r.k === "Vessel and voyage")?.v).toBe("Orient Star · 2611W");
    // (the rail note, not the sea bill, serves as the transit declaration: box 29 is read from it)
    expect(transitDeclaration(st, file(id))).toBeUndefined();
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, item(id, "CIM")!.key, pdf("cim"), "link", undefined,
      { number: "CIM-26-0518", date: "2026-10-12", consignee: "gorizont", grossKg: 3200, packages: 120, entryPost: "10702030" } as never);
    expect(transitDeclaration(st, file(id))?.number).toBe("CIM-26-0518");
    // (a file opened by rail alone has no sea leg: the sea bill is the route's, chosen as the file opens, and isn't
    // offered afterwards, RA-114)
    const railOnly = open({ mode: "rail", post: "moscow_rail", multimodal: false });
    expect(item(railOnly, "BL")).toBeUndefined();
    expect(goodToAdd(st, file(railOnly)).map((r) => r.id)).not.toContain("M-BL-RAIL");
    expect(item(open({ mode: "rail", post: "zabaikalsk", multimodal: false, incoterm: "CPT Zabaikalsk", asked: ["M-BL-RAIL"] } as never), "BL")).toBeUndefined();
  });

  it("is a document of title: its originals go by courier, or through the banks under a credit", () => {
    const id = open();
    const fbl = item(id, "FBL")!;
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, fbl.key, pdf("fbl"), "link", undefined,
      { number: "FBL-26-0412", date: "2026-10-06", consignee: "gorizont", vessel: "Maersk Mersin", voyage: "642W", plate: "33 TR 417", grossKg: 3200, packages: 120 });
    expect(file(id).refs.bl).toBe("FBL-26-0412");
    expect(originalsOwed(st, file(id))).toMatchObject({ bills: true, how: "courier", to: "gorizont" });
    // under a credit, the multimodal bill is the transport document it calls for
    const lc = open({ payment: "lc" });
    expect(bankDocsFor(file(lc))).toContain("FBL");
    expect(bankDocsFor(file(lc))).not.toContain("CMR");
  });
  it("comes with its sailing: the form asks the arrival the file takes it only with (audit K1, 9 Nov)", () => {
    // opened as the wizard opens it, with no dates: they come with the booking and the transport document (the clock
    // between the sailing and the arrival: a supplier never gives an arrival already come, QA WL-04)
    setEnv({ fabricate: false, now: () => Date.parse("2026-11-20T09:00:00.000Z") });
    const id = open({ etd: undefined, eta: undefined });
    const fbl = item(id, "FBL")!, ningbo = { org: "ningbo", person: "p-chen" };
    const doc = { number: "FBL-26-0911", date: "2026-11-09", consignee: "gorizont", vessel: "Orient Star", voyage: "2611W", plate: "33 TR 417", grossKg: 13600, packages: 400 };
    expect(() => FORM.submitDocument(st, ningbo, id, fbl.key, pdf("fbl"), "link", undefined, doc)).toThrow(expect.objectContaining({ code: "no_arrival" }));
    // one rule for both: the multimodal bill (and the sea waybill) is a document whose form asks its sailing
    expect(givesSailing("FBL")).toBe(true);
    expect(givesSailing("SWB")).toBe(true);
    expect(givesSailing("INV")).toBe(false);
    const form = readFileSync(join(__dirname, "../../web/src/components/sila/submit.tsx"), "utf8");
    expect(form).toMatch(/const transport = givesSailing\(it\.type\);/);
    // with the sailing given on the form, it goes in, and the file takes the dates
    FORM.submitDocument(st, ningbo, id, fbl.key, pdf("fbl"), "link", { dates: { etd: "2026-11-09", eta: "2026-12-02" } }, doc);
    expect(item(id, "FBL")!.doc).toBeTruthy();
    expect(file(id).eta?.slice(0, 10)).toBe("2026-12-02");
  });
});

describe("the multimodal bill is the transport document every reader takes (audit of 9 Nov: one function each)", () => {
  it("the journey and the desks see the goods gone once it is in, before the sailing date", () => {
    // (sailing after today, so the file opens before the goods leave)
    const ahead = (d: number) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
    const id = open({ etd: ahead(30), eta: ahead(60) }), early = Date.now() + 864e5;
    expect(transportRow(file(id))?.type).toBe("FBL");
    expect(transportRowType(file(id))).toBe("FBL");
    expect(shippedBy(file(id), early)).toBe(false);
    expect(whereNow(file(id), early).en).toMatch(/^Ships /);
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, item(id, "FBL")!.key, pdf("fbl"), "link", undefined,
      { number: "FBL-26-0412", date: ahead(0), consignee: "gorizont", vessel: "Maersk Mersin", voyage: "642W", plate: "33 TR 417", grossKg: 3200, packages: 120 });
    // (the bar and the desks read it alike: they had a copy each, both without the multimodal bill)
    expect(shippedBy(file(id), early)).toBe(true);
    expect(whereNow(file(id), early).en).toBe("On the road");
  });
  it("a bank holding the goods endorses it, as a bill of lading to order: the multimodal bill carries title", () => {
    const id = open();
    expect(billOfTitle(file(id))).toBe(true);
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, item(id, "FBL")!.key, pdf("fbl"), "link", undefined,
      { number: "FBL-26-0412", date: "2026-10-06", consignee: "gorizont", vessel: "Maersk Mersin", voyage: "642W", plate: "33 TR 417", grossKg: 3200, packages: 120 });
    const tr = transportDoc(st, file(id))!;
    expect(tr.type).toBe("FBL");
    expect(orderBill(tr, file(id))).toBe(true);
    // a road file under the truck's consignment note has neither
    const r = open({ multimodal: false, country: "TR", exporter: "toros", post: "verkhny_lars" });
    expect(billOfTitle(file(r))).toBe(false);
  });
  it("the printed page and a credit's call take the catalogue's carriage documents", () => {
    const src = (f: string) => readFileSync(join(__dirname, "../../web/src", f), "utf8");
    expect(src("components/sila/paper.tsx")).toMatch(/const isTransport = CARRIAGE_TYPES\.includes\(doc\.type\);/);
    expect(src("lib/sila/credit.ts")).toMatch(/const TRANSPORT: DocType\[\] = CARRIAGE_TYPES;/);
  });
});
