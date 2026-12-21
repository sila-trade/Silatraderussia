import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered } from "@core/actions";
import { FORM } from "./form";
import { RULES } from "@core/catalog";
import { extrasFor } from "@core/library";
import { planFor } from "@core/plan";
import { dueOn } from "@core/desk-card";
import { guideItemLine } from "@core/guide-words";
import { sheetWords } from "@core/sheet-words";
import { approveBlockers } from "@core/procedure";
import { flagsOnFile } from "@core/open";
import { canReturn } from "@core/policy";
import { checklistCard } from "@core/checklist-card";
import { needsDoc, releasePlan, seesDoc, viewFor } from "@core/view";
import { CUSTOMS } from "@core/gov";
import { asksCorrected, goodToAdd, itemFor, recarry, runChecks } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { sheetRows } from "@core/filing";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// ТК ЕАЭС ст. 29 and the rules of origin (Решения Совета ЕЭК № 49, п. 23, and № 60): a certificate of origin goes with an
// import declaration only for a tariff preference (goods of a developing or least developed country on the Commission's
// list); the invoice states the goods' origin, certified by the exporter, and where it doesn't, a certificate of origin
// stands for it; and where the invoice gives each line's packages and gross
// and net weight it stands for the packing list, but for food, an invoice shipped in parts and a credit that calls for
// one. What an agency, a credit or a party asks for still goes on the file; and the release that carries the change
// takes the files already running with it.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
const sila = { org: "sila", person: "p-grigorieva" };
const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.part && !i.question);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const open = (o: { country?: string; codes?: string[] } = {}) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: o.country ?? "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
    codes: o.codes ?? ["8414510000"], share: true, broker: "tpartner", payment: "open", billKind: "swb" })) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  COMMANDS.acceptShipment(st, broker, id);
  return id;
};
const fans = (o: Record<string, unknown> = {}) => ({ hs: "8414510000", desc: { en: "Table fans" }, qty: 1000, unit: "PCE", unitPrice: 10, value: 10000, origin: "CN", ...o });
// each line's packages and its gross and net weight, as ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23; графы 31, 35 и
// 38 ДТ, Решение КТС № 257 asks of the invoice
const weighed = { packages: 100, grossKg: 2000, netKg: 1800 };
// the importer's file: its step's title, its line and what it adds under them (plan.ts)
const importerLead = (id: string) => {
  const v = viewFor(st, "gorizont"), s = v.shipments.find((x) => x.id === id)!, p = Object.values(v.people).find((x) => x.org === "gorizont" && !x.left)!;
  const plan = planFor(s, { ws: "trade", org: v.orgs.gorizont, person: p, actor: { org: "gorizont", person: p.id }, admin: true, licensed: true, st: v } as never, Date.parse(AT), words as never);
  return [plan.title, plan.body, ...(plan.also ?? [])].join(" | ");
};
let n = 0;
const invoice = (id: string, lines: Record<string, unknown>[], more: Record<string, unknown> = {}) =>
  FORM.submitDocument(st, seller, id, item(id, "INV")!.key, pdf(`INV-${id}-${n++}`), "link", undefined, { number: `INV-${id}-${n}`, currency: "USD", incoterm: "CIF Saint Petersburg", total: 10000, marks: "GULF / RUSSIA / 1-100", lines, ...more } as unknown as Entered);
// a line that doesn't give its origin
const unstated = { origin: "" };
const correct = (id: string, lines: Record<string, unknown>[], more: Record<string, unknown> = {}) => {
  COMMANDS.returnItem(st, imp, id, item(id, "INV")!.key, { en: "Wrong consignee" });
  invoice(id, lines, more);
};
const supplierTold = (id: string) => st.notices.filter((x) => x.org === "ningbo" && x.title.en.endsWith(id));

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the certificate of origin under the EAEU Customs Code, Art. 108", () => {
  it("is asked only for the tariff preference: the certificate on form A where the list covers the goods for their origin; none for other goods", () => {
    expect(item(open(), "COO")).toBeUndefined();
    // turmeric of a developing country, on its list; dates of a least developed one, on theirs
    expect(item(open({ country: "EG", codes: ["0910300000"] }), "COO")?.rule).toBe("O-COO-A");
    expect(item(open({ country: "BD", codes: ["0804100000"] }), "COO")?.rule).toBe("O-COO-A");
    // where the ЕТТ's rate is 0 % the preference lowers nothing: fans of a least developed country, green tea of a
    // developing one, ask no form A (CA-04)
    expect(item(open({ country: "BD" }), "COO")).toBeUndefined();
    expect(item(open({ country: "LK", codes: ["0902200000"] }), "COO")).toBeUndefined();
    // fans of a developing country: its list doesn't cover them, so no preference and no certificate
    expect(item(open({ country: "EG" }), "COO")).toBeUndefined();
  });

  it("is good to add on goods an anti-dumping measure covers from the countries it names, for a named producer's rate", () => {
    const of = (country: string, code: string) => goodToAdd(st, file(open({ country, codes: [code] }))).map((r) => r.id);
    // welded stainless pipes from China: Foshan Vinmay's own rate turns on the producer the certificate names
    expect(of("CN", "7306402009")).toContain("O-COO");
    // Turkish pipes: no measure on them; Azerbaijani strip: one rate whoever made it, nothing to name
    expect(of("TR", "7306402009")).not.toContain("O-COO");
    expect(of("AZ", "7606122008")).not.toContain("O-COO");
    // a line the measure doesn't name
    expect(of("CN", "7306402001")).not.toContain("O-COO");
  });

  it("isn't needed for the origin check: the invoice states the origin, and the check reads it", () => {
    const id = open();
    invoice(id, [fans()]);
    expect(runChecks(st, file(id)).find((c) => c.key === "origin")).toMatchObject({ state: "pass", label: { en: "Origin agrees" }, detail: { en: "China on the file and the invoice" } });
    // a new version that leaves a line's origin out: the certificate of origin is asked, and the check waits for it
    invoice(id, [fans({ origin: "" })]);
    expect(runChecks(st, file(id)).find((c) => c.key === "origin")).toMatchObject({ state: "pending", detail: { en: "Waiting for the certificate of origin" } });
  });

  it("is checked against where the file was opened as made: flagged, not sent back, until the invoice or the file is put right (manual run E1)", () => {
    // (manual run E1: tiles opened as made in Spain, invoiced as Italian; the check read "Italy on the file and the invoice")
    const id = open();
    invoice(id, [fans({ ...weighed, origin: "VN" })]);
    const c = runChecks(st, file(id)).find((x) => x.key === "origin")!;
    expect([c.state, c.detail?.en]).toEqual(["warn", "Vietnam on the invoice, China when the file was opened"]);
    expect(item(id, "INV")!.state).toBe("checked");
    // the importer or its broker may ask for a corrected invoice from the flag (checks.tsx)
    expect(asksCorrected(st, c)).toBe(true);
    // and the importer's file says it under its step, as a price difference is (plan.ts)
    const lead = () => importerLead(id);
    expect(lead()).toContain("The invoice's origin differs from the file: Vietnam on the invoice, China when the file was opened. If the invoice is right, correct the file's origin; if not, ask for a corrected commercial invoice.");
    // and the authorised signatory sees it under the signing step, as a price difference, before declaring the origin
    // (on signing, the declaration taken as prepared: declaration-card.ts aheadAll)
    const signing = () => approveBlockers(st, { ...file(id), declaration: { ...file(id).declaration, state: "draft" } }, broker).filter((x) => x.code === "flagged").map((x) => x.reason.en);
    expect(signing()).toContain("Vietnam on the invoice, China when the file was opened");
    // the importer puts the file right: the invoice agrees
    COMMANDS.correctDetails(st, imp, id, { origin: "VN" });
    expect(lead()).not.toContain("origin differs");
    expect(signing()).not.toContain("Vietnam on the invoice, China when the file was opened");
    expect(runChecks(st, file(id)).find((x) => x.key === "origin")).toMatchObject({ state: "pass", detail: { en: "Vietnam on the file and the invoice" } });
    // goods of several origins on one invoice weren't one country's to say at opening: nothing flagged for it
    const mixed = open();
    invoice(mixed, [fans({ ...weighed }), fans({ ...weighed, desc: { en: "Desk fans" }, origin: "VN" })]);
    expect(runChecks(st, file(mixed)).find((x) => x.key === "origin")?.state).toBe("pass");
  });
});

describe("the packing list under the EAEU Customs Code, Art. 108", () => {
  // (it was asked only once the invoice was in, so a supplier whose invoice gave no weights was asked twice: the broker
  // asks for both together, the standard set, 29 November)
  it("is asked with the invoice as the file opens; it comes off once an invoice gives each line's packages and weights and the marks, and is owed again where a corrected one doesn't", () => {
    const id = open();
    expect(item(id, "PL")).toMatchObject({ owner: "ningbo", rule: "B-PL" });
    // (the deal first: its proforma, then the supplier is asked for its shipping documents, the invoice and the packing list)
    FORM.submitDocument(st, seller, id, item(id, "PROFORMA")!.key, pdf(`PI-${id}`), "link", undefined, { number: `PI-${id}`, currency: "USD", total: 10000, lines: [fans()] } as Entered);
    expect(st.requests.filter((r) => r.shipment === id && r.to === "ningbo").flatMap((r) => r.keys)).toEqual(expect.arrayContaining([item(id, "INV")!.key, item(id, "PL")!.key]));
    invoice(id, [fans(weighed)]);
    expect(item(id, "PL")).toBeUndefined();
    // the filing sheet takes the packages and weights from the invoice
    expect(sheetRows(st, file(id), st.orgs.tpartner, words).find((r) => r.k === "Packages · gross · net")?.v).toBe("100 · 2,000 kg · 1,800 kg");
    // a corrected invoice without them: the packing list is owed again, and its supplier hears why
    const told = supplierTold(id).length;
    correct(id, [fans()]);
    expect(item(id, "PL")).toMatchObject({ owner: "ningbo", state: "to_submit", rule: "B-PL" });
    expect(st.requests.filter((r) => r.shipment === id && r.to === "ningbo" && r.state === "open").flatMap((r) => r.keys)).toContain(item(id, "PL")!.key);
    const notice = supplierTold(id).slice(0, supplierTold(id).length - told).find((x) => x.title.en.startsWith("Also needed: Packing list"));
    expect(notice?.body.en).toBe("The invoice doesn't give each line's packages and gross and net weight");
    expect(file(id).events.some((e) => e.action.en === "Also needed: Packing list; the invoice doesn't give each line's packages and gross and net weight")).toBe(true);
  });

  it("not asked, is still the supplier's to send: offered among the documents it adds, received like them (manual run E1)", () => {
    const id = open();
    invoice(id, [fans(weighed)]);
    expect(item(id, "PL")).toBeUndefined();
    expect(extrasFor(file(id), "exporter", Date.parse(AT)).map((e) => e.type)).toContain("PL");
    expect(extrasFor(file(id), "importer", Date.parse(AT)).map((e) => e.type)).not.toContain("PL");
    const sent = releasePlan(st, file(id))!;
    COMMANDS.releaseDocuments(st, imp, id, sent.to, sent.docs, sent.plan);
    COMMANDS.addDocument(st, seller, id, "PL", pdf(`PL-${id}`), { number: `PL-${id}`, marks: "GULF / RUSSIA / 1-100", lines: [fans(weighed)] } as unknown as Entered);
    expect(file(id).docs.map((d) => st.docs[d]?.type)).toContain("PL");
    // the broker has it as it comes in (the owner, 21 December 2026, R2-43); the importer is never told the file needs
    // it: the invoice stood in for it (manual run E1, "The packing list from Cerámica Azahar S.L. is in. It is needed for
    // this shipment.")
    const pl = file(id).docs.find((d) => st.docs[d]?.type === "PL")!;
    expect(seesDoc(st, file(id), "tpartner", pl)).toBe(true);
    expect(importerLead(id)).not.toMatch(/packing list/i);
    expect(importerLead(id)).not.toContain("needed");
    // asked, it is sent in its own place on the list and not offered twice
    correct(id, [fans()]);
    expect(item(id, "PL")?.state).toBe("to_submit");
    expect(extrasFor(file(id), "exporter", Date.parse(AT)).map((e) => e.type)).not.toContain("PL");
  });

  it("added, is checked against the file's own documents: flagged, nothing sent back, and customs never takes it (the owner, 17 November; manual run E1)", () => {
    const id = open();
    invoice(id, [fans(weighed)]);
    // the supplier's packing list states 1,000 kg less than its invoice (manual run E1 read "All passed")
    COMMANDS.addDocument(st, seller, id, "PL", pdf(`PL-${id}`), { number: `PL-${id}`, marks: "GULF / RUSSIA / 1-100", packages: 100, grossKg: 1000, netKg: 900,
      lines: [fans({ ...weighed, grossKg: 1000, netKg: 900 })] } as unknown as Entered);
    const pl = file(id).docs.map((d) => st.docs[d]!).find((d) => d.type === "PL")!;
    expect(file(id).checks.find((c) => c.key === "added")).toMatchObject({ state: "warn", docs: [pl.id] });
    // flagged only: the file's own documents stay checked, nothing goes back, nothing is held
    expect(item(id, "INV")!.state).toBe("checked");
    expect(flagsOnFile(st, file(id)).some((f) => f.check.key === "added")).toBe(false);
    // customs takes the checklist's documents only: never this one, even released to it before
    expect(needsDoc(st, file(id), CUSTOMS, pl.id)).toBe(false);
    file(id).releases = [...(file(id).releases ?? []), { id: "RL-PL", at: AT, org: "gorizont", by: "p-sokolova", to: [CUSTOMS], docs: [pl.id] }];
    expect(seesDoc(st, file(id), CUSTOMS, pl.id)).toBe(false);
    // a corrected version that agrees clears the flag
    COMMANDS.addDocument(st, seller, id, "PL", pdf(`PL2-${id}`), { number: `PL-${id}`, marks: "GULF / RUSSIA / 1-100", ...weighed, lines: [fans(weighed)] } as unknown as Entered, pl.id);
    expect(file(id).checks.find((c) => c.key === "added")?.state).toBe("pass");
  });

  it("stays where the invoice gives every line's packages and weights but not the shipping marks (the owner, 31 October)", () => {
    const id = open();
    FORM.submitDocument(st, seller, id, item(id, "PROFORMA")!.key, pdf(`PI-${id}`), "link", undefined, { number: `PI-${id}`, currency: "USD", total: 10000, lines: [fans()] } as Entered);
    const told = supplierTold(id).length;
    invoice(id, [fans(weighed)], { marks: "" });
    expect(item(id, "PL")).toMatchObject({ owner: "ningbo", state: "to_submit" });
    // and the marks given in a corrected invoice take it off
    correct(id, [fans(weighed)]);
    expect(item(id, "PL")).toBeUndefined();
    expect(supplierTold(id).length).toBeGreaterThanOrEqual(told);
  });

  it("stays for an invoice shipped in parts", () => {
    const part = open();
    invoice(part, [fans(weighed)], { partial: true });
    expect(item(part, "PL")?.state).toBe("to_submit");
  });

  it("a packing list sent stays on the file, though a corrected invoice gives the detail after it", () => {
    const id = open();
    invoice(id, [fans()]);
    FORM.submitDocument(st, seller, id, item(id, "PL")!.key, pdf(`PL-${id}`), "link", undefined, { number: `PL-${id}`, lines: [fans({ qty: 0, unitPrice: 0, value: 0, ...weighed })] } as Entered);
    correct(id, [fans(weighed)]);
    expect(item(id, "PL")?.doc).toBeTruthy();
  });
});

describe("the release that carries the invoice's standing for the certificate and the packing list", () => {
  it("takes the running files with it: the certificate of origin and the packing list a detailed invoice stands for come off, once", () => {
    // a file opened under the rules before it: the certificate asked of every import from outside the EAEU and the Arab
    // states, and the packing list of every one
    const was = st.rules.find((r) => r.id === "O-COO")!;
    Object.assign(was, { when: { origin: "other" }, optional: undefined });
    const id = open();
    expect(item(id, "COO")?.rule).toBe("O-COO");
    invoice(id, [fans(weighed)]);
    file(id).checklist.push(itemFor(RULES.find((r) => r.id === "B-PL")!, file(id)));
    const told = st.notices.length;
    COMMANDS.publishRules(st, sila);
    expect([item(id, "COO"), item(id, "PL")]).toEqual([undefined, undefined]);
    expect(file(id).events.some((e) => e.action.en === "No longer needed: Certificate of origin")).toBe(true);
    expect(file(id).events.some((e) => e.action.en.startsWith("No longer needed: Packing list"))).toBe(true);
    const imported = st.notices.slice(0, st.notices.length - told).find((x) => x.org === "gorizont" && x.title.en === `Documents needed changed · ${id}`);
    expect(imported?.body.en).toBe("The certificate of origin is no longer needed. The packing list is no longer needed.");
    // a new tariff version later asks nothing again
    const later = st.notices.length;
    COMMANDS.retariffFiles(st, sila);
    expect(item(id, "PL")).toBeUndefined();
    expect(st.notices.slice(0, st.notices.length - later).filter((x) => x.org === "ningbo")).toEqual([]);
  });
});

describe("an invoice that doesn't give each line's origin (EAEU Customs Code, Arts. 108, 314)", () => {
  it("has a certificate of origin asked of its supplier, with the reason; a corrected invoice that gives it takes it off", () => {
    const id = open();
    // (the deal first: its proforma, then the supplier is asked for its shipping documents)
    FORM.submitDocument(st, seller, id, item(id, "PROFORMA")!.key, pdf(`PI-${id}`), "link", undefined, { number: `PI-${id}`, currency: "USD", total: 10000, lines: [fans()] } as Entered);
    expect(item(id, "COO")).toBeUndefined();
    const told = supplierTold(id).length;
    invoice(id, [fans({ ...weighed, ...unstated })]);
    expect(item(id, "COO")).toMatchObject({ owner: "ningbo", state: "to_submit", rule: "O-COO-INV", addedBy: "rules" });
    expect(st.requests.filter((r) => r.shipment === id && r.to === "ningbo" && r.state === "open").flatMap((r) => r.keys)).toContain(item(id, "COO")!.key);
    const notice = supplierTold(id).slice(0, supplierTold(id).length - told).find((x) => x.title.en === `Also needed: Certificate of origin · ${id}`);
    expect(notice?.body.en).toBe("The invoice doesn't give each line's origin (EAEU Customs Code, Arts. 108, 314)");
    expect(file(id).events.some((e) => e.action.en === "Also needed: Certificate of origin; the invoice doesn't give each line's origin (EAEU Customs Code, Arts. 108, 314)")).toBe(true);
    // the origin check waits for the certificate that stands for the invoice's statement
    expect(runChecks(st, file(id)).find((c) => c.key === "origin")?.state).toBe("pending");
    // the supplier corrects the invoice instead: the certificate comes off, unsent, and off its request
    const key = item(id, "COO")!.key;
    correct(id, [fans(weighed)]);
    expect(item(id, "COO")).toBeUndefined();
    expect(st.requests.filter((r) => r.shipment === id).flatMap((r) => r.keys)).not.toContain(key);
    expect(file(id).events.some((e) => e.action.en === "No longer needed: Certificate of origin; the invoice gives each line's origin (EAEU Customs Code, Art. 108)")).toBe(true);
  });

  it("a certificate standing for an invoice that states no origin is checked against the origin the file opened with (audit C3)", () => {
    const id = open();
    invoice(id, [fans({ ...weighed, ...unstated })]);
    // another country than the goods are made in, by the file: the certificate differs, and goes back
    FORM.submitDocument(st, seller, id, item(id, "COO")!.key, pdf(`CO-${id}`), "link", undefined, { number: `CO-${id}`, issuedIn: "CN", issuingBody: "CCPIT Ningbo", lines: [fans({ qty: 0, unitPrice: 0, value: 0, origin: "VN" })] } as Entered);
    const c = runChecks(st, file(id)).find((x) => x.key === "origin")!;
    expect([c.state, c.detail?.en]).toEqual(["fail", "China on the file, Vietnam on the certificate of origin"]);
    // the right one passes, naming the country
    FORM.submitDocument(st, seller, id, item(id, "COO")!.key, pdf(`CO2-${id}`), "link", undefined, { number: `CO2-${id}`, issuedIn: "CN", issuingBody: "CCPIT Ningbo", lines: [fans({ qty: 0, unitPrice: 0, value: 0, origin: "CN" })] } as Entered);
    const ok = runChecks(st, file(id)).find((x) => x.key === "origin")!;
    expect([ok.state, ok.detail?.en]).toEqual(["pass", "China on the file, the invoice and the certificate (CCPIT Ningbo)"]);
  });

  it("a certificate a party asked for is in once received: no check reads it, nor sends it back with the file's own (owner, 9 November)", async () => {
    // (C1 by hand on Test: a certificate asked beyond the rules named Argentina, the file Brazil, and read "Checked",
    // "Checked against the rest of the file", though no check had read it. The owner: what a party asks beyond the
    // mandatory documents isn't checked, Sila can't tell what it is for)
    const { sheetWords } = await import("@core/sheet-words");
    const id = open();
    COMMANDS.askDocument(st, imp, id, "COO", "ningbo");
    invoice(id, [fans({ ...weighed, ...unstated })]);
    const asked = () => file(id).checklist.find((i) => i.type === "COO" && i.addedBy === "asked")!;
    const ruled = () => file(id).checklist.find((i) => i.type === "COO" && i.addedBy === "rules")!;
    // the one asked names another country, and ran out before the goods arrive
    FORM.submitDocument(st, seller, id, asked().key, pdf(`CA-${id}`), "link", undefined, { number: `CA-${id}`, issuedIn: "AR", issuingBody: "Camara Argentina", validUntil: "2026-09-01", lines: [fans({ qty: 0, unitPrice: 0, value: 0, origin: "AR" })] } as Entered);
    // the file's own differs too: it alone goes back
    FORM.submitDocument(st, seller, id, ruled().key, pdf(`CO-${id}`), "link", undefined, { number: `CO-${id}`, issuedIn: "CN", issuingBody: "CCPIT Ningbo", lines: [fans({ qty: 0, unitPrice: 0, value: 0, origin: "VN" })] } as Entered);
    const checks = runChecks(st, file(id));
    expect(checks.flatMap((c) => c.docs)).not.toContain(asked().doc);
    expect(checks.map((c) => c.detail?.en ?? "").join(" ")).not.toMatch(/Argentina|CA-/);
    expect([ruled().state, asked().state, asked().reason]).toEqual(["needs_correction", "checked", undefined]);
    // its sheet claims no check, nor the declaration: whoever asked receives it, and shares it where it is needed
    const steps = (a: typeof imp) => sheetWords(st, file(id), asked(), a, Date.parse(AT)).steps.map((x) => x.text.en);
    expect(steps(imp)).toHaveLength(2);
    expect(steps(imp)[1]).toBe("You receive it and share it where it is needed");
    expect(steps(seller)[1]).toBe(`${st.orgs.gorizont.short!.en} receives it and shares it where it is needed`);
    expect(steps(seller).join(" ")).not.toMatch(/Checked against|declares with it/);
  });

  it("an invoice that gives each line's origin asks nothing, even as the rules are published", () => {
    const id = open();
    invoice(id, [fans(weighed)]);
    expect(item(id, "COO")).toBeUndefined();
    COMMANDS.publishRules(st, sila);
    expect(item(id, "COO")).toBeUndefined();
  });

  it("a certificate sent in stays, whatever the invoice later says", () => {
    const id = open();
    invoice(id, [fans({ ...weighed, ...unstated })]);
    FORM.submitDocument(st, seller, id, item(id, "COO")!.key, pdf(`CO-${id}`), "link", undefined, { number: `CO-${id}`, issuedIn: "CN", issuingBody: "CCPIT Ningbo", lines: [fans({ qty: 0, unitPrice: 0, value: 0 })] } as Entered);
    correct(id, [fans(weighed)]);
    expect(item(id, "COO")?.doc).toBeTruthy();
  });

  it("asks nothing more where the rules ask a certificate already (the tariff preference's); a party's own ask stands for none", () => {
    const pref = open({ country: "BD", codes: ["8414600001"] });
    invoice(pref, [fans({ ...weighed, ...unstated, hs: "8414600001" })]);
    expect(file(pref).checklist.filter((i) => i.type === "COO").map((i) => i.rule)).toEqual(["O-COO-A"]);
    const asked = open();
    COMMANDS.askDocument(st, imp, asked, "COO", "ningbo");
    invoice(asked, [fans({ ...weighed, ...unstated })]);
    expect(file(asked).checklist.filter((i) => i.type === "COO").map((i) => i.addedBy).sort()).toEqual(["asked", "rules"]);
    // and the invoice that gives each line's origin, following, takes the file's off and leaves the importer's ask
    correct(asked, [fans(weighed)]);
    expect(file(asked).checklist.filter((i) => i.type === "COO").map((i) => i.addedBy)).toEqual(["asked"]);
  });

  it("follows each invoice: a further supplier's that doesn't give each line's origin has its own asked of that supplier", () => {
    const id = open();
    invoice(id, [fans(weighed)]);
    COMMANDS.addInvoice(st, imp, id, { name: "Yiwu Sunrise Toys Co., Ltd.", email: "sales@sunrise-toys.example", country: "CN" });
    const other = file(id).suppliers![0], as = { org: other, person: Object.values(st.people).find((p) => p.org === other)!.id };
    // (asked with its invoice and packing list, not with a certificate the first invoice made needless)
    expect(file(id).checklist.filter((i) => i.type === "COO")).toEqual([]);
    const inv2 = file(id).checklist.find((i) => i.type === "INV" && i.part === 2)!;
    FORM.submitDocument(st, as, id, inv2.key, pdf(`INV2-${id}`), "link", undefined, { number: "SR-INV-1", currency: "USD", total: 4000, lines: [fans({ ...weighed, ...unstated })] } as unknown as Entered);
    expect(file(id).checklist.filter((i) => i.type === "COO").map((i) => [i.part, i.owner, i.rule])).toEqual([[2, other, "O-COO-INV"]]);
    expect(st.requests.find((r) => r.shipment === id && r.to === other && r.state === "open")?.keys).toContain(file(id).checklist.find((i) => i.type === "COO")!.key);
  });

  it("a change of how the goods travel brings back neither the packing list the invoice stands for nor the certificate it makes needless", () => {
    const id = open();
    invoice(id, [fans(weighed)]);
    expect([item(id, "PL"), item(id, "COO")]).toEqual([undefined, undefined]);
    file(id).mode = "air";
    recarry(st, file(id));
    expect([item(id, "PL"), item(id, "COO")]).toEqual([undefined, undefined]);
  });

  it("a rule turned off and on again puts back, unseen, nothing the invoice stands for", () => {
    const id = open();
    FORM.submitDocument(st, seller, id, item(id, "PROFORMA")!.key, pdf(`PI-${id}`), "link", undefined, { number: `PI-${id}`, currency: "USD", total: 10000, lines: [fans()] } as Entered);
    invoice(id, [fans(weighed)]);
    expect(item(id, "PL")).toBeUndefined();
    const told = st.notices.length, events = file(id).events.length;
    COMMANDS.toggleRule(st, sila, "B-PL");
    COMMANDS.toggleRule(st, sila, "B-PL");
    expect(item(id, "PL")).toBeUndefined();
    expect(st.notices.slice(0, st.notices.length - told).filter((x) => x.title.en.endsWith(id))).toEqual([]);
    expect(file(id).events.length).toBe(events);
  });
});

describe("a document sent back after its deadline is late on no screen (manual run E1, D800)", () => {
  // (the deadline as it stands is engine.ts dueOf: the overview's step lines and the broker's sheet once read the stored
  // day, "Due 20 Sept 2026", under a correction asked long after it)
  it("no step line, sheet row or desk group gives the correction the deadline it was sent back after", () => {
    const id = open();
    invoice(id, [fans(weighed)]);
    const inv = item(id, "INV")!;
    inv.dueAt = "2026-09-20T20:59:00.000Z";
    COMMANDS.returnItem(st, imp, id, inv.key, { en: "Wrong consignee" });
    const old = /20 Sept|20 Sep |overdue/i, said = (x: { en: string } | undefined) => x?.en ?? "";
    expect(said(guideItemLine(st, file(id), item(id, "INV")!, "gorizont", { who: ["ningbo"], when: undefined }, Date.parse(AT)))).not.toMatch(old);
    const w = sheetWords(st, file(id), item(id, "INV")!, broker, Date.parse(AT));
    expect(JSON.stringify(w)).not.toMatch(old);
    expect(dueOn(st, file(id), "ningbo", seller, Date.parse(AT)).flatMap((g) => g.data.items.map((i) => i.key))).not.toContain(inv.key);
  });
});

describe("what the file's checks leave open reaches every reader from one list (docs/build/FACTS-PLAN.md step 3, D797, D798)", () => {
  it("a code on the invoice that differs from the file's: under the importer's step, under the broker's signing step, on what it has to do and in its morning e-mail, until the file is put right", () => {
    const id = open();
    invoice(id, [fans({ ...weighed, hs: "8414592000" })]);
    const c = file(id).checks.find((x) => x.key === "declared")!;
    // flagged only: the classification is the importer's and its broker's, nothing goes back to the supplier (the owner, 8 November)
    expect(c.state).toBe("warn");
    expect(item(id, "INV")!.state).toBe("checked");
    expect(flagsOnFile(st, file(id)).map((f) => [f.kind, f.check.key, f.settles, f.holds])).toContainEqual(["difference", "declared", "gorizont", false]);
    // the importer's step says it, with what to do (plan.ts, from open.ts)
    const lead = () => importerLead(id);
    expect(lead()).toContain("The codes on the documents differ from the file's: ");
    // the authorised signatory sees it under the signing step, never holding it
    const signing = () => approveBlockers(st, { ...file(id), declaration: { ...file(id).declaration, state: "draft" } }, broker);
    expect(signing().filter((x) => x.code === "flagged").map((x) => x.check)).toContain("declared");
    // the importer has something to do on the file
    expect(checklistCard(st, file(id), "gorizont", Date.parse(AT)).nothingForYou).toBe(false);
    // and its morning e-mail says it
    const n = st.mails.length;
    COMMANDS.sendDigests(st, sila);
    const mail = st.mails.slice(0, st.mails.length - n).find((m) => m.to === "gorizont" && m.kind === "digest");
    expect((mail?.lines ?? []).map((l) => l.en).join("\n")).toContain("The documents' codes differ from the file's");
    // the importer takes the invoice's code: nothing left open
    COMMANDS.correctDetails(st, imp, id, { codes: ["8414592000"] });
    expect(flagsOnFile(st, file(id)).some((f) => f.check.key === "declared")).toBe(false);
    expect(lead()).not.toContain("codes on the documents differ");
    expect(signing().some((x) => x.check === "declared")).toBe(false);
  });

  it("a difference is decided once the authorised signatory approves the declaration: nothing asks to correct the file's codes after (manual run E1 again)", () => {
    const id = open();
    invoice(id, [fans({ ...weighed, hs: "8414592000" })]);
    expect(importerLead(id)).toContain("The codes on the documents differ from the file's: ");
    // the broker approves the declaration with the file's code: it states it, and the file's codes no longer change
    file(id).declaration = { ...file(id).declaration, state: "approved", approvedAt: AT } as never;
    expect(() => COMMANDS.correctDetails(st, imp, id, { codes: ["8414592000"] })).toThrow();
    expect(flagsOnFile(st, file(id)).filter((f) => f.kind === "difference")).toEqual([]);
    expect(importerLead(id)).not.toContain("codes on the documents differ");
    // the check itself still says what the invoice states, on the record
    expect(file(id).checks.find((x) => x.key === "declared")!.state).toBe("warn");
  });

  it("a decision on a document back with its sender waits for the corrected version (manual run E1 again)", () => {
    // the invoice's code differs from the file's, and the invoice goes back to its supplier for another reason: the
    // importer reads that it waits, not a decision on a document about to be replaced; the corrected one's checks say
    // the difference again if it is still there
    const id = open();
    invoice(id, [fans({ ...weighed, hs: "8414592000" })]);
    const inv = item(id, "INV")!;
    COMMANDS.returnItem(st, imp, id, inv.key, { en: "Wrong consignee" });
    expect(flagsOnFile(st, file(id)).filter((f) => !f.holds)).toEqual([]);
    expect(importerLead(id)).not.toContain("codes on the documents differ");
    // and it isn't sent back again while it is back: no button offers it, and the command refuses (the checks card asked
    // for a corrected invoice already asked for)
    expect(canReturn(st, imp, file(id), item(id, "INV")!)).toBe(false);
    expect(() => COMMANDS.returnItem(st, imp, id, inv.key, { en: "Wrong origin" })).toThrow(/already back with its sender/);
    invoice(id, [fans({ ...weighed, hs: "8414592000" })]);
    expect(flagsOnFile(st, file(id)).map((f) => [f.kind, f.check.key])).toContainEqual(["difference", "declared"]);
    expect(canReturn(st, imp, file(id), item(id, "INV")!)).toBe(true);
  });
});
