import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { COMMANDS, type Entered } from "@core/actions";
import { FORM } from "./form";
import { RULES } from "@core/catalog";
import { goodToAdd, originClaim } from "@core/engine";
import { renderBi } from "@core/msg";
import { withoutPreferenceLine } from "@core/checklist-words";
import { submitBlockers } from "@core/procedure";
import { actMsg } from "@core/workflow/act-words";
import { docActs } from "@core/workflow/acts";
import { resetEnv, setEnv } from "@core/env";
import { INSTRUMENT } from "@core/law";
import { FTA_PROOF } from "@core/regulation/fta";
import { REQUIREMENTS } from "@core/regulation/requirements";
import { meets } from "@core/regulation/trigger";
import { seed } from "@core/seed";
import { claimableRate, sheetRows } from "@core/filing";
import { dutyLine, type FtaAgreement, type FtaRate, ftaQuota, ftaRate, lineOf, setRates, specificOf } from "@core/tariff";
import type { Line, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { SOURCES, staleRegimes } from "../src/regulation/sources";
import { contentOf, fileLinks, pageLines, regulationState } from "../src/regulation/watch";
import { withProducts } from "./products";

// The Union's free trade agreements on goods of a partner's origin (Договор о ЕАЭС ст. 35; each Board decision on the
// agreement's rates and its list, ru-tariff.json "fta"): the agreement's rate on the line where it is below the ЕТТ's
// (the ЕТТ's where that comes to less duty, each decision's point 2), from the day the decision applies, the UAE's for
// each year; the system of preferences where it takes more off; and the proof of origin the agreement's rules set,
// checked as form A is.

const AT = "2026-11-29T09:00:00.000Z";
const line = (hs: string, over: Partial<Line> = {}): Line => ({ desc: { en: "goods" }, hs, qty: 100, unit: "pcs", unitPrice: 10, value: 1000, netKg: 500, grossKg: 520, packages: 10, origin: "CN", ...over });
const RUB = { currency: "RUB" };
const on = (day: string) => ({ names: [], day });
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.part && !i.question);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const open = (country: string, code: string) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country, post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
    codes: [code], share: true, broker: "tpartner", payment: "open", billKind: "swb" })) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  COMMANDS.acceptShipment(st, broker, id);
  return id;
};
let n = 0;
const invoice = (id: string, hs: string, origin: string, value = 4000) =>
  FORM.submitDocument(st, seller, id, item(id, "INV")!.key, pdf(`INV-${id}-${n++}`), "link", undefined, { number: `INV-${id}-${n}`, currency: "USD", incoterm: "CIF Saint Petersburg", total: value,
    lines: [{ hs, desc: { en: "Goods" }, qty: 100, unit: "KGM", unitPrice: value / 100, value, origin, packages: 10, grossKg: 1100, netKg: 1000 }] } as unknown as Entered);
const certificate = (id: string, form: string, issuedIn: string, date = "2026-11-01") =>
  FORM.submitDocument(st, seller, id, item(id, "COO")!.key, pdf(`COO-${id}-${n++}`), "link", undefined, { number: `CO-${n}`, date, form, issuedIn, issuingBody: "Authorised body" } as unknown as Entered);

/** The transport document, sent by whoever holds its row, with what it states beyond the number and the day on board. */
const bill = (id: string, more: Record<string, unknown> = {}, type = "BL") => {
  const key = item(id, type)!.key;
  for (const p of [seller, imp, broker]) {
    try { FORM.submitDocument(st, p, id, key, pdf(`${type}-${id}-${n++}`), "link", { dates: { etd: "2026-11-01", eta: "2026-12-20" } } as never,
      { number: `${type}-${n}`, date: "2026-11-01", onBoard: "2026-11-01", consignee: "gorizont", ...more } as unknown as Entered); } catch { continue; }
    if (file(id).checklist.find((i) => i.key === key)?.doc) return;
  }
  throw new Error("no party could send the transport document");
};
const direct = (id: string) => originClaim(st, file(id))!.proofs.find((p) => p.key === "direct");
const loaded = (code: string, name: string, more: Record<string, unknown> = {}) => ({ pol: name, polCode: code, vessel: "X", voyage: "1", container: "MSKU1234565", packages: 10, grossKg: 1100, ...more });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); setRates({ EUR: 100, USD: 90 }, { date: "2026-11-24", source: "Bank of Russia" }); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the agreements as the tariff holds them", () => {
  const fta = (JSON.parse(readFileSync(tariffPath(), "utf8")) as { fta: Record<string, FtaAgreement> }).fta;
  const readable = (r: FtaRate) => r === "ETT" || typeof r === "number" || (Array.isArray(r) ? (r[1] ? !!specificOf(r[0], r[1]) : r[0] !== null) : r.discount > 0 && r.discount < 100);

  it("holds the five agreements in force, each with its decision and agreement in the library, and every rate read", () => {
    expect(Object.keys(fta).sort()).toEqual(["AB", "AE", "AZ", "GE", "IR", "MD", "MN", "OS", "RS", "TJ", "TM", "UZ", "VN"]);
    for (const [cc, a] of Object.entries(fta)) {
      expect(INSTRUMENT[a.law], `${cc} decision`).toBeDefined();
      expect(INSTRUMENT[a.agreement], `${cc} agreement`).toBeDefined();
      expect(FTA_PROOF[cc], `${cc} proof`).toBeDefined();
      expect(a.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const unread = Object.entries(a.list).filter(([, v]) => !(typeof v === "object" && !Array.isArray(v) && "y" in v ? v.y.length === a.years!.length && v.y.every(readable) : readable(v as FtaRate)));
      expect(unread, cc).toEqual([]);
      // each is asked for by a checklist rule and a requirement of its own, the certificate by the form the decision names
      const rule = RULES.find((r) => r.id === `O-COO-${cc}`);
      expect(rule?.label?.en).toBe(`Certificate of origin, form ${a.certificate.replace("СТ", "CT")}`);
      expect(REQUIREMENTS.find((r) => r.id === rule?.law?.[0])).toBeDefined();
    }
    expect(Object.keys(fta.AE.list).length).toBeGreaterThan(7000);
  });
});

describe("the duty under an agreement", () => {
  it("is the agreement's rate on goods of the partner's origin: none on what Vietnam's list leaves at 0 %, the ЕТТ's on goods of anywhere else", () => {
    const vn = dutyLine(line("0207141001", { origin: "VN" }), RUB, false, on("2026-11-29"));
    expect(vn).toMatchObject({ rate: 0, free: true, fta: { country: "VN", law: "eec-board-36-2016", certificate: "EAV" } });
    expect(vn.rub).toBe(0);
    const cn = dutyLine(line("0207141001", { origin: "CN" }), RUB, false, on("2026-11-29"));
    expect(cn).toMatchObject({ rate: 25, fta: undefined });
    // a line the list keeps at the ЕТТ's rate ("ставка ЕТТ"): no preference
    expect(dutyLine(line("0103100000", { origin: "VN" }), RUB, false, on("2026-11-29")).fta).toBeUndefined();
  });

  it("applies from the day the decision does: Mongolia's from 22 July 2026, the UAE's from 6 October 2026", () => {
    expect(dutyLine(line("0201202001", { origin: "MN" }), RUB, false, on("2026-07-21")).fta).toBeUndefined();
    expect(dutyLine(line("0201202001", { origin: "MN" }), RUB, false, on("2026-07-22")).fta?.country).toBe("MN");
    expect(dutyLine(line("0301991100", { origin: "AE" }), RUB, false, on("2026-10-05")).fta).toBeUndefined();
    expect(dutyLine(line("0301991100", { origin: "AE" }), RUB, false, on("2026-10-06"))).toMatchObject({ rate: 0, fta: { country: "AE" } });
  });

  it("is the UAE's rate for the year, falling to the last: 13.1 % on beef in 2026, 11.3 % in 2027, nothing from 2033", () => {
    const at = (day: string) => dutyLine(line("0201100001", { origin: "AE" }), RUB, false, on(day)).rate;
    expect(at("2026-11-29")).toBe(13.1);
    expect(at("2027-01-01")).toBe(11.3);
    expect(at("2033-06-01")).toBe(0);
    expect(at("2040-01-01")).toBe(0);
  });

  it("takes a discount off the ЕТТ's rate and its specific part alike: Mongolian beer at 75 % of 0.018 euro a litre", () => {
    const beer = dutyLine(line("2203000100", { origin: "MN", qty: 1000, unit: "l" }), RUB, false, on("2026-11-29"));
    expect(beer.fta?.country).toBe("MN");
    expect(beer.note).toBe("0,0135 евро за 1 л");
    const cn = dutyLine(line("2203000100", { origin: "CN", qty: 1000, unit: "l" }), RUB, false, on("2026-11-29"));
    expect(beer.rub).toBeCloseTo(cn.rub * 0.75, 2);
  });

  it("leaves Mongolia's goods the list doesn't name at the ЕТТ's: its agreement prefers only the goods it lists", () => {
    expect(dutyLine(line("8414510000", { origin: "MN" }), RUB, false, on("2026-11-29")).fta).toBeUndefined();
  });

  it("gives way to the system of preferences where it takes more off: Iranian beef the list keeps at the ЕТТ's pays 75 % of it", () => {
    const x = dutyLine(line("0201100001", { origin: "IR" }), RUB, false, on("2026-11-29"));
    expect(x).toMatchObject({ fta: undefined, pref: "developing", rate: 11.25 });
    // where the agreement's rate is nothing, the agreement
    expect(dutyLine(line("0201202001", { origin: "MN" }), RUB, false, on("2026-11-29"))).toMatchObject({ fta: { country: "MN" }, pref: undefined, rate: 0 });
  });

  it("reads the list's rate for the code, the rest's otherwise, and says where the list names the code only in part", () => {
    const vn = (JSON.parse(readFileSync(tariffPath(), "utf8")) as { fta: Record<string, FtaAgreement> }).fta.VN;
    expect(ftaRate(vn, "0103100000", 2026).rate).toBe("ETT");
    expect(ftaRate(vn, "0207141001", 2026).rate).toBe(0);
    expect(lineOf("0207141001")?.fta?.VN).toEqual({ from: "2016-10-05" });
  });
});

describe("the CIS free trade area", () => {
  it("sets no duty on goods of Tajikistan and, under its protocol, Uzbekistan; the ЕТТ's on goods of a state the treaty is suspended for", () => {
    expect(dutyLine(line("1522001000", { origin: "UZ" }), RUB, false, on("2026-11-29"))).toMatchObject({ rate: 0, free: true, fta: { country: "UZ", certificate: "СТ-1" } });
    expect(dutyLine(line("1522001000", { origin: "TJ" }), RUB, false, on("2026-11-29")).fta?.country).toBe("TJ");
    expect(dutyLine(line("1522001000", { origin: "TJ" }), RUB, false, on("2016-03-18")).fta).toBeUndefined();
    // (Ukraine: suspended, 410-ФЗ)
    expect(dutyLine(line("1522001000", { origin: "UA" }), RUB, false, on("2026-11-29")).fta).toBeUndefined();
  });

  it("sets none on Moldova's goods but those of the headings Government Decree 736 lists, at the ЕТТ's rates", () => {
    const md = (hs: string, day = "2026-11-29") => dutyLine(line(hs, { origin: "MD" }), RUB, false, on(day));
    expect(md("1522001000")).toMatchObject({ rate: 0, free: true, fta: { country: "MD", certificate: "СТ-1" } });
    // wine, tomatoes, seeds of the sunflower: the list's headings 2204, chapter 07, 1206 00, at the ЕТТ's
    expect([md("2204217900").rate, md("2204217900").fta, md("0702000001").fta, md("1206009900").rate]).toEqual([12.5, undefined, undefined, 5]);
    // from the day the treaty came into force for Moldova (9 December 2012, the CIS's register)
    expect(md("1522001000", "2012-12-08").fta).toBeUndefined();
    expect(INSTRUMENT["ru-pp-736-2014"]).toBeDefined();
    expect(FTA_PROOF.MD.cite.rates.map((c) => c.law)).toEqual(["cis-fta-2011", "ru-pp-736-2014", "ru-pp-736-2014"]);
    expect(item(open("MD", "1522001000"), "COO")?.rule).toBe("O-COO-MD");
    // (wine is on the list of Russia's own rates, ПП РФ № 2240: the ЕТТ's rate on its certificate of origin under Decision 49)
    expect(item(open("MD", "2204217900"), "COO")?.rule).toBe("O-COO-2240");
  });

  it("is backed by the CT-1 sold by a resident of a state party to the rules, or a declaration up to USD 5,000", () => {
    const id = open("UZ", "1522001000");
    invoice(id, "1522001000", "UZ");
    certificate(id, "agreement", "UZ");
    expect(item(id, "COO")?.rule).toBe("O-COO-UZ");
    // the seller is a Chinese maker: no contract between residents of the states party to the rules (5.1 а)
    const c = originClaim(st, file(id))!;
    expect(c.proofs.find((p) => p.key === "residents")).toMatchObject({ state: "fails", detail: { en: expect.stringContaining("is registered in") } });
    expect(c.proofs.find((p) => p.key === "form")?.state).toBe("ok");
    expect(c.state).toBe("fail");
    const small = open("TJ", "1522001000");
    invoice(small, "1522001000", "TJ", 4000);
    certificate(small, "declaration", "TJ");
    expect(originClaim(st, file(small))!.proofs.find((p) => p.key === "form")?.state).toBe("ok");
    const big = open("TJ", "1522001000");
    invoice(big, "1522001000", "TJ", 9000);
    certificate(big, "declaration", "TJ");
    expect(originClaim(st, file(big))!.proofs.find((p) => p.key === "form")).toMatchObject({ state: "fails", detail: { en: expect.stringContaining("above USD 5,000") } });
  });
});

describe("the CIS states Russia trades with under its own agreements, and under the 1993 rules (QA4)", () => {
  const d = (hs: string, cc: string) => dutyLine(line(hs, { origin: cc }), RUB, false, on("2026-11-29"));
  it("sets no duty on goods of Azerbaijan, Georgia, Turkmenistan, Abkhazia and South Ossetia, but on the exemptions their protocols and annexes list, at the ЕТТ's", () => {
    for (const cc of ["AZ", "GE", "TM", "AB", "OS"]) expect(d("1522001000", cc), cc).toMatchObject({ rate: 0, free: true, fta: { country: cc, certificate: "СТ-1" } });
    // white sugar, spirits and tobacco: the exemptions (Azerbaijan's protocol as amended on 29.11.2000, Georgia's on
    // 10.07.2001; Annex 1 to the agreements with Abkhazia and South Ossetia, RC-13)
    for (const cc of ["AZ", "GE", "AB", "OS"]) for (const hs of ["1701991001", "2207100000", "2208909100", "2402100000"]) expect(d(hs, cc).fta, `${cc} ${hs}`).toBeUndefined();
    // (Turkmenistan's go by documents of each year Sila doesn't hold: its requirement says customs applies them)
    expect(d("2402100000", "TM").fta?.country).toBe("TM");
    expect(REQUIREMENTS.find((r) => r.id === "origin-fta-tm")?.onList?.ru).toMatch(/изъяти/i);
  });

  it("proves origin by each agreement's own rules: CT-1 with no declaration and no term for Georgia, the 1993 rules' for Uzbekistan and Turkmenistan, the 2009 rules' for Azerbaijan", () => {
    const proofs = (cc: string, form = "agreement") => {
      const id = open(cc, "1522001000");
      invoice(id, "1522001000", cc);
      certificate(id, form, cc, "2025-01-10");
      expect(item(id, "COO")?.rule, cc).toBe(`O-COO-${cc}`);
      return Object.fromEntries(originClaim(st, file(id))!.proofs.map((p) => [p.key, p.state]));
    };
    // (a certificate issued nearly two years ago: the 2009 rules hold it valid twelve months, the 1993 rules and Georgia's note set no term)
    expect(proofs("AZ")).toMatchObject({ form: "ok", valid: "fails" });
    for (const cc of ["UZ", "TM", "GE"]) expect(Object.keys(proofs(cc)), cc).not.toContain("valid");
    expect(Object.keys(proofs("UZ"))).not.toContain("direct");
    expect(proofs("GE")).toHaveProperty("direct");
    // a declaration of origin up to USD 5,000: the CIS rules allow it, Georgia's note doesn't
    expect(proofs("UZ", "declaration").form).toBe("ok");
    expect(proofs("GE", "declaration").form).toBe("fails");
    expect(FTA_PROOF.UZ.cite.proof?.[0]?.law).toBe("cis-origin-1993");
  });
});

describe("the trigger and the checklist", () => {
  it("asks the agreement's certificate for goods it prefers, from its day, and form A no more for them", () => {
    const t = lineOf("0207141001")!;
    expect(meets({ fta: true }, t, { origin: "VN", originGroup: "other", on: "2026-11-29" })).toBe(true);
    expect(meets({ fta: true }, t, { origin: "CN", originGroup: "other", on: "2026-11-29" })).toBe(false);
    const mn = lineOf("0201202001")!;
    expect(meets({ fta: true }, mn, { origin: "MN", originGroup: "developing", on: "2026-07-21" })).toBe(false);
    expect(meets({ preference: true }, mn, { origin: "MN", originGroup: "developing", on: "2026-11-29" })).toBe(false);
    expect(meets({ preference: true }, mn, { origin: "MN", originGroup: "developing", on: "2026-07-21" })).toBe(true);
    expect(item(open("VN", "0207141001"), "COO")?.rule).toBe("O-COO-VN");
    expect(item(open("MN", "0201202001"), "COO")?.rule).toBe("O-COO-MN");
    expect(item(open("IR", "0201100001"), "COO")?.rule).toBe("O-COO-A");
    // (China's poultry: no agreement, no preference; the certificate the list of Decree No. 778 asks of any origin, В-07)
    expect(item(open("CN", "0207141001"), "COO")?.rule).toBe("O-COO-778");
    expect(item(open("CN", "6109100000"), "COO")).toBeUndefined();
  });

  it("the declarant may declare without the preference, at the full rate: its certificate leaves the list, and comes back once it claims it again (RA-163)", () => {
    const id = open("VN", "0207141001");
    invoice(id, "0207141001", "VN");
    expect(item(id, "COO")?.rule).toBe("O-COO-VN");
    expect(() => COMMANDS.declareWithoutPreference(st, seller, id, true)).toThrow(expect.objectContaining({ code: "not_yours" }));
    COMMANDS.declareWithoutPreference(st, broker, id, true);
    expect(file(id).withoutPreference?.by).toBe("tpartner");
    // (the checklist says so in one line: who, and on which day)
    expect(withoutPreferenceLine(st, file(id).withoutPreference!).en).toMatch(/^Declared without the tariff preference, at the full rate: .+ said so on \d/);
    expect(file(id).checklist.some((i) => i.rule === "O-COO-VN")).toBe(false);
    expect(claimableRate(st, file(id))({ hs: "0207141001", origin: "VN" })).toBe(false);
    expect(() => COMMANDS.declareWithoutPreference(st, imp, id, true)).toThrow(expect.objectContaining({ code: "no_row" }));
    COMMANDS.declareWithoutPreference(st, imp, id, false);
    expect(file(id).withoutPreference).toBeUndefined();
    expect(item(id, "COO")?.rule).toBe("O-COO-VN");
    // (once the certificate is in, the preference stands on it: nothing to declare without)
    certificate(id, "agreement", "VN");
    expect(() => COMMANDS.declareWithoutPreference(st, broker, id, true)).toThrow(expect.objectContaining({ code: "no_row" }));
  });

  it("asks one certificate per regime the file claims: СТ-3 for the dates the agreement prefers, form A for the beef the system of preferences does (CA-01)", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IR", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["0804100000", "0201100001"], share: true, broker: "tpartner", payment: "open", billKind: "swb" })) as string;
    const coos = file(id).checklist.filter((i) => i.type === "COO");
    expect(coos.map((i) => i.rule).sort()).toEqual(["O-COO-A", "O-COO-IR"]);
    expect(new Set(coos.map((i) => i.key)).size).toBe(2);
  });

  it("the second regime comes after opening, when the goods change (CA-01)", () => {
    const id = open("IR", "0201100001");
    expect(file(id).checklist.filter((i) => i.type === "COO").map((i) => i.rule)).toEqual(["O-COO-A"]);
    COMMANDS.correctDetails(st, imp, id, { codes: ["0804100000", "0201100001"] });
    expect(file(id).checklist.filter((i) => i.type === "COO").map((i) => i.rule).sort()).toEqual(["O-COO-A", "O-COO-IR"]);
  });

  it("both certificates in, СТ-3 and form A side by side: each row takes its own, and neither fails the other's (CA-01)", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IR", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["0804100000", "0201100001"], share: true, broker: "tpartner", payment: "open", billKind: "swb" })) as string;
    COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    COMMANDS.acceptShipment(st, broker, id);
    const line = (hs: string) => ({ hs, desc: { en: "Goods" }, qty: 100, unit: "KGM", unitPrice: 20, value: 2000, origin: "IR", packages: 10, grossKg: 1100, netKg: 1000 });
    FORM.submitDocument(st, seller, id, item(id, "INV")!.key, pdf(`INV-both-${n++}`), "link", undefined, { number: "INV-BOTH", currency: "USD", incoterm: "CIF Saint Petersburg", total: 4000, lines: [line("0804100000"), line("0201100001")] } as unknown as Entered);
    for (const [rule, form] of [["O-COO-IR", "agreement"], ["O-COO-A", "a"]] as const)
      FORM.submitDocument(st, seller, id, file(id).checklist.find((i) => i.rule === rule)!.key, pdf(`COO-${rule}-${n++}`), "link", undefined, { number: `CO-${rule}`, date: "2026-11-01", form, issuedIn: "IR", issuingBody: "Authorised body" } as unknown as Entered);
    expect(file(id).checklist.filter((i) => i.type === "COO").every((i) => !!i.doc)).toBe(true);
    expect(originClaim(st, file(id))?.problems).toEqual([]);
  });

  it("goods on Decree 2240's list under an agreement: the claim reads the agreement's certificate, not the declaration of origin beside it (manual run 18)", () => {
    const id = open("GE", "2204210800");
    invoice(id, "2204210800", "GE");
    const row = (rule: string) => file(id).checklist.find((i) => i.rule === rule)!;
    expect([row("O-DOO-2240"), row("O-COO-GE")].every(Boolean)).toBe(true);
    for (const [rule, form] of [["O-DOO-2240", "declaration"], ["O-COO-GE", "agreement"]] as const)
      FORM.submitDocument(st, seller, id, row(rule).key, pdf(`COO-${rule}-${n++}`), "link", undefined, { number: `CO-${rule}`, date: "2026-11-01", form, issuedIn: "GE", issuingBody: "Authorised body" } as unknown as Entered);
    expect(originClaim(st, file(id))!.proofs.find((p) => p.key === "form")).toMatchObject({ state: "ok" });
  });

  it("offers the documents of direct delivery where a preference or an agreement's rate is claimed, asked of whoever booked the carriage, not under the CIS rules of 1993 (CA-03, L3-02; optional, the owner, 18 December)", () => {
    const offers = (id: string) => goodToAdd(st, file(id)).map((r) => r.id);
    const ir = open("IR", "0201100001");
    expect([item(ir, "OTHER"), offers(ir).includes("O-DIRECT")]).toEqual([undefined, true]);
    // (asked by the broker: on CIF the seller booked the carriage and holds the through transport document; the task to
    // send it is named as its row is, never "the other document")
    COMMANDS.askOptional(st, broker, ir, "O-DIRECT");
    const direct = file(ir), row = direct.checklist.find((i) => i.rule === "O-DIRECT")!;
    expect(row.owner).toBe("ningbo");
    expect(renderBi(actMsg(direct, { act: docActs(direct).find((a) => a.id === `send.${row.key}`)!, row: row.key, org: "ningbo", state: "open", on: [] } as never, "do"), { st, s: direct, viewer: "ningbo" }).en).toMatch(/^Send the documents of direct delivery/);
    expect(offers(open("VN", "0207141001"))).toContain("O-DIRECT");
    // (the supplier sending the veterinary certificate before the import permit is in hears whose permit it waits for)
    const meat = open("IR", "0201100001");
    expect(submitBlockers(st, file(meat), seller, item(meat, "VET")!).find((x) => x.code === "made_from")?.reason.en).toMatch(/import permit.*, which isn't in yet \(from Gorizont/);
    expect(offers(open("CN", "0207141001"))).not.toContain("O-DIRECT");
    // (Uzbekistan's and Turkmenistan's goods: rules that set no direct delivery; Tajikistan's, under the rules of 2009, only
    // where the way shown runs through a country they don't cover)
    const trigger = RULES.find((r) => r.id === "O-DIRECT")!.when.trigger!;
    const goods = (cc: string) => ({ code: "0207141001", agencies: [], rate: 15, fta: { [cc]: { from: "2000-01-01" } } });
    const facts = (cc: string, from: string, through?: string[]) => ({ origin: cc, originGroup: "other" as const, on: "2026-11-29", from, ...(through ? { through } : {}) });
    expect(meets(trigger, goods("UZ"), facts("UZ", "UZ"))).toBe(false);
    expect(meets(trigger, goods("TM"), facts("TM", "TM"))).toBe(false);
    expect(meets(trigger, goods("TJ"), facts("TJ", "TJ", []))).toBe(false);
    expect(meets(trigger, goods("TJ"), facts("TJ", "KZ", ["KZ"]))).toBe(false);
    expect(meets(trigger, goods("TJ"), facts("TJ", "TJ", ["GE"]))).toBe(true);
    expect(meets(trigger, goods("TJ"), facts("TJ", "TR"))).toBe(true);
    expect(meets(trigger, goods("VN"), facts("VN", "VN", []))).toBe(true);
  });

  it("proves direct delivery by the transport document: loaded in the partner's country, not transshipped, the way the post shows (L3-02, A8-08)", () => {
    // (the transport document is not in: judged once it is, R2-99)
    const vn = open("VN", "0207141001");
    invoice(vn, "0207141001", "VN");
    certificate(vn, "agreement", "VN");
    expect(direct(vn)?.state).toBe("missing");
    // (loaded at Ho Chi Minh City, no transshipment: shown)
    bill(vn, loaded("VNSGN", "Ho Chi Minh City"));
    expect(direct(vn)?.state).toBe("ok");
    // (transshipped at Rotterdam: the documents of the agreement's art. 4.9 are asked: open, never failed)
    const rot = open("VN", "0207141001");
    invoice(rot, "0207141001", "VN");
    certificate(rot, "agreement", "VN");
    bill(rot, loaded("VNSGN", "Ho Chi Minh City", { transshipAt: "Rotterdam" }));
    expect(direct(rot)).toMatchObject({ state: "open", detail: { en: expect.stringContaining("Rotterdam") } });
    expect(originClaim(st, file(rot))!.state).toBe("warn");
    // (the documents of direct delivery asked and in: shown whatever the route)
    COMMANDS.askOptional(st, imp, rot, "O-DIRECT");
    FORM.submitDocument(st, seller, rot, item(rot, "OTHER")!.key, pdf(`DIRECT-${n++}`), "link", undefined, { number: "DD-1", date: "2026-11-20" } as unknown as Entered);
    expect(direct(rot)?.state).toBe("ok");
    // (a preference: the same, by the Rules of origin)
    const ir = open("IR", "0201100001");
    invoice(ir, "0201100001", "IR");
    bill(ir, loaded("IRBND", "Bandar Abbas", { transshipAt: "Jebel Ali" }));
    expect(direct(ir)?.state).toBe("open");
  });

  it("reads the crossing a truck came in at: Iran's goods at Verkhny Lars came through Georgia, by sea to Astrakhan they didn't (A8-08)", () => {
    const road = COMMANDS.createShipment(st, imp, withProducts({ mode: "land", country: "IR", post: "verkhny_lars", exporter: "ningbo", currency: "USD", incoterm: "DAP Vladikavkaz",
      codes: ["0804100000"], share: true, broker: "tpartner", payment: "open" }) as never) as string;
    expect(direct(road)).toMatchObject({ state: "open", detail: { en: expect.stringContaining("Georgia") } });
    const sea = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IR", post: "astrakhan", exporter: "ningbo", currency: "USD", incoterm: "CIF Astrakhan",
      codes: ["0804100000"], share: true, broker: "tpartner", payment: "open", billKind: "swb" }) as never) as string;
    COMMANDS.appointBroker(st, imp, "tpartner", true, sea);
    COMMANDS.acceptShipment(st, broker, sea);
    bill(sea, loaded("IRBND", "Bandar Abbas"));
    expect(direct(sea)).toMatchObject({ state: "ok" });
  });

  it("holds a certificate issued after the goods were shipped only with the mark «ВЫДАН ВПОСЛЕДСТВИИ» (L3-03)", () => {
    const retro = (retro?: "yes" | "no", date = "2026-11-20") => {
      const id = open("VN", "0207141001");
      invoice(id, "0207141001", "VN");
      bill(id, loaded("VNSGN", "Ho Chi Minh City"));
      FORM.submitDocument(st, seller, id, item(id, "COO")!.key, pdf(`COO-${id}-${n++}`), "link", undefined, { number: `CO-${n}`, date, form: "agreement", issuedIn: "VN", issuingBody: "Authorised body", ...(retro ? { retro } : {}) } as unknown as Entered);
      return originClaim(st, file(id))!.proofs.find((p) => p.key === "issued")?.state;
    };
    // (goods on board on 1 November)
    expect(retro()).toBe("open");
    expect(retro("no")).toBe("fails");
    expect(retro("yes")).toBe("ok");
    expect(retro(undefined, "2026-11-01")).toBe("ok");
  });
});

describe("what an agreement takes off only on a further document (its decision's conditions, the lists' tariff quotas)", () => {
  it("marks the goods: Vietnam's sports footwear, Serbia's named cheeses, the UAE's refined bars; the quotas' rice, poultry, spirits", () => {
    expect(lineOf("6403911100")!.ftaOptions?.VN).toEqual({ from: "2016-10-05", condition: true });
    expect(lineOf("0406906900")!.ftaOptions?.RS).toEqual({ from: "2021-07-10", condition: true, quota: true });
    expect(lineOf("7108120001")!.ftaOptions?.AE).toEqual({ from: "2026-10-06", condition: true });
    expect(lineOf("1006306701")!.ftaOptions?.VN).toEqual({ from: "2016-10-05", quota: true });
    expect(lineOf("0207111009")!.ftaOptions?.IR).toEqual({ from: "2025-05-15", quota: true });
    // the agreement's own rate stays the ЕТТ's on them: no preference to claim without the further document
    expect(lineOf("6403911100")!.fta?.VN).toBeUndefined();
    expect(lineOf("7108120001")!.fta?.AE).toBeUndefined();
  });

  it("holds each quota's volume for the year, in its unit, with the decision that sets it", () => {
    expect(ftaQuota("VN", "1006306701", 2026)).toEqual({ volume: 7708, unit: "тонн", decision: "Решение Коллегии ЕЭК от 23 сентября 2025 г. № 86" });
    expect(ftaQuota("VN", "1006306701", 2027)?.volume).toBe(7550);
    expect(ftaQuota("RS", "2208202900", 2027)).toMatchObject({ volume: 21933, unit: "л 100% спирта" });
    expect(ftaQuota("CN", "1006306701", 2026)).toBeUndefined();
  });

  it("offers the document as good to add, never as required, and only for the partner's goods from the agreement's day", () => {
    const l = lineOf("7108120001")!;
    expect(meets({ ftaOption: "condition" }, l, { origin: "AE", originGroup: "other", on: "2026-11-29" })).toBe(true);
    expect(meets({ ftaOption: "condition" }, l, { origin: "AE", originGroup: "other", on: "2026-10-05" })).toBe(false);
    expect(meets({ ftaOption: "quota" }, l, { origin: "AE", originGroup: "other", on: "2026-11-29" })).toBe(false);
    expect(meets({ ftaOption: "condition" }, l, { origin: "VN", originGroup: "other", on: "2026-11-29" })).toBe(false);
    const offered = (cc: string, code: string) => { const id = open(cc, code); return { add: goodToAdd(st, file(id)).map((r) => r.id), required: file(id).checklist.map((i) => i.rule) }; };
    expect(offered("VN", "6403911100").add).toContain("O-COO-VN-SPORT");
    expect(offered("RS", "0406906900").add).toEqual(expect.arrayContaining(["O-COO-RS-CHEESE", "G-QUOTA-RS"]));
    expect(offered("AE", "7108120001").add).toContain("G-PROC-AE");
    expect(offered("IR", "0207111009").add).toContain("G-QUOTA-IR");
    const vn = offered("VN", "1006306701");
    expect(vn.add).toContain("G-QUOTA-VN");
    expect(vn.required).not.toContain("G-QUOTA-VN");
    expect(offered("CN", "1006306701").add).not.toContain("G-QUOTA-VN");
    expect(RULES.find((r) => r.id === "O-COO-VN-SPORT")!.note?.en).toMatch(/Sporting footwear/);
  });
});

describe("the claim, proof by proof (each agreement's rules of origin)", () => {
  it("is backed by the certificate on the agreement's form, issued in the partner's country within 12 months", () => {
    const id = open("VN", "0207141001");
    invoice(id, "0207141001", "VN");
    certificate(id, "agreement", "VN");
    const c = originClaim(st, file(id))!;
    expect(c.deal).toMatchObject({ agreement: "eaeu-vn-fta-2015", certificate: "EAV" });
    expect(c.proofs.map((p) => [p.key, p.state])).toEqual([["listed", "ok"], ["form", "ok"], ["issued", "ok"], ["valid", "ok"], ["direct", "missing"]]);
    // (the transport document not in: how the goods travelled is judged once it is, nothing to correct before; R2-99)
    expect(c.state).toBe("pass");
    expect(c.stake).toBeGreaterThan(0);
  });

  it("isn't backed by form A or a general certificate, nor by a declaration where the agreement takes none", () => {
    const id = open("VN", "0207141001");
    invoice(id, "0207141001", "VN");
    certificate(id, "a", "VN");
    expect(originClaim(st, file(id))!.proofs.find((p) => p.key === "form")).toMatchObject({ state: "fails", detail: { en: expect.stringContaining("the agreement's rates need a certificate on form EAV") } });
    const vn = open("VN", "0207141001");
    invoice(vn, "0207141001", "VN");
    certificate(vn, "declaration", "VN");
    expect(originClaim(st, file(vn))!.proofs.find((p) => p.key === "form")).toMatchObject({ state: "fails", detail: { en: expect.stringContaining("only a certificate on form EAV proves") } });
  });

  it("takes the producer's or exporter's declaration of origin up to EUR 5,000 where the agreement does (Iran, Serbia, Mongolia)", () => {
    const small = open("MN", "0201202001");
    invoice(small, "0201202001", "MN", 4000);
    certificate(small, "declaration", "MN");
    expect(originClaim(st, file(small))!.proofs.find((p) => p.key === "form")?.state).toBe("ok");
    const big = open("MN", "0201202001");
    invoice(big, "0201202001", "MN", 20000);
    certificate(big, "declaration", "MN");
    expect(originClaim(st, file(big))!.proofs.find((p) => p.key === "form")).toMatchObject({ state: "fails", detail: { en: expect.stringContaining("above EUR 5,000 the agreement's rates need a certificate on form EAM") } });
    // and none at all on a consignment within the agreement's own threshold: USD 200 under Vietnam's, art. 4.17; its
    // certificate comes off while unsent, and back once the invoice is over it (QA DOP-06)
    const tiny = open("VN", "9405420039");
    expect(item(tiny, "COO")?.rule).toBe("O-COO-VN");
    invoice(tiny, "9405420039", "VN", 150);
    expect(item(tiny, "COO")).toBeUndefined();
    const claim = originClaim(st, file(tiny))!;
    expect(claim.proofs.find((p) => p.key === "form")).toMatchObject({ state: "ok", detail: { en: expect.stringContaining("no more than USD 200") } });
    expect(claim.state).not.toBe("pending");
    // the history names the agreement's article, never the Code's
    const gone = file(tiny).events.find((e) => /^No longer needed: Certificate of origin, form EAV/.test(e.action.en))!;
    expect(gone.action.en).toMatch(/4\.17/);
    expect(gone.action.en).not.toMatch(/Art\. 108/);
    // and the declaration sheet still reads with no certificate on the file
    expect(() => sheetRows(st, file(tiny), st.orgs.tpartner, { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (en: string) => en })).not.toThrow();
    COMMANDS.returnItem(st, imp, tiny, item(tiny, "INV")!.key, { en: "Check it" });
    invoice(tiny, "9405420039", "VN", 4000);
    expect(item(tiny, "COO")?.rule).toBe("O-COO-VN");
  });

  it("leaves an approved exporter's declaration under the UAE's to customs, and a certificate past its 12 months fails", () => {
    const ae = open("AE", "0301991100");
    invoice(ae, "0301991100", "AE");
    certificate(ae, "declaration", "AE");
    expect(originClaim(st, file(ae))!.proofs.find((p) => p.key === "form")?.state).toBe("open");
    const old = open("VN", "0207141001");
    invoice(old, "0207141001", "VN");
    certificate(old, "agreement", "VN", "2025-10-01");
    expect(originClaim(st, file(old))!.proofs.find((p) => p.key === "valid")?.state).toBe("fails");
  });
});

describe("watched for changes (the regulation watcher)", () => {
  it("each regime carries the day it was last checked against its texts, each of them watched since, and the CIS treaty's parties too (CW-10)", async () => {
    for (const [cc, p] of Object.entries(FTA_PROOF)) {
      expect(p.revised, cc).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      // (and each act the rates are of is watched at its source: its text in the corpus, or the address it was read from)
      for (const c of p.cite.rates) expect(SOURCES.some((x) => x.id === `law:${c.law}` || x.url === INSTRUMENT[c.law].source), `${cc} ${c.law}`).toBe(true);
    }
    // a regime is stale when the corpus read an act it cites after the day the regime was checked (no term is set: the
    // data says so)
    expect(staleRegimes()).toEqual([]);
    const dir = mkdtempSync(path.join(tmpdir(), "stale-"));
    writeFileSync(path.join(dir, "eaeu-vn-fta-2015.json"), JSON.stringify({ id: "eaeu-vn-fta-2015", source: { read: "2026-12-01" } })); // a fixture
    expect(staleRegimes({ VN: { revised: "2026-11-29", cite: FTA_PROOF.VN.cite }, IR: { revised: "2026-12-01", cite: FTA_PROOF.VN.cite } }, dir))
      .toEqual([{ regime: "VN", law: "eaeu-vn-fta-2015", read: "2026-12-01", revised: "2026-11-29" }]);
    // (the admin's sources page reads them from the state the server builds)
    const q = { query: async () => ({ rows: [], rowCount: 0 }) } as never;
    expect((await regulationState(q, [], 24)).stale).toEqual(staleRegimes());
    // Moldova's: whether it is still a party to the CIS free trade area, as the CIS's register lists the treaty's parties
    expect(SOURCES.find((x) => x.id === "cis-fta-2011-parties")).toMatchObject({ kind: "file", url: "https://cis.minsk.by/reestrv2/api/v1/document/3183" });
    expect(SOURCES.find((x) => x.id === "cis-fta-2011-parties")?.rules).toContain("O-COO-MD");
  });

  it("reads each agreement's page of rates, with the names of its decision's and list's files, and the decisions and agreements themselves", () => {
    for (const cc of ["VN", "IR", "RS", "MN", "AE"]) {
      const s = SOURCES.find((x) => x.id === `eec-fta-${cc.toLowerCase()}`)!;
      expect(s.rules).toEqual([`O-COO-${cc}`, `origin-fta-${cc.toLowerCase()}`]);
      expect(s.files).toBeDefined();
    }
    for (const id of ["eec-board-36-2016", "eec-board-1-2025", "eec-board-122-2020", "eec-board-74-2026", "eec-board-113-2026", "eaeu-mn-ita-2025", "eaeu-ae-epa-2025", "ru-pp-736-2014"])
      expect(SOURCES.find((x) => x.id === `law:${id}`), id).toMatchObject({ kind: "file" });
    // Moldova's: the decree's acts of amendment, as the official portal's search for its date and number lists them
    expect(SOURCES.find((x) => x.id === "pravo-pp-736-amendments")).toMatchObject({ kind: "file", rules: ["O-COO-MD", "origin-fta-cis"] });
    expect(SOURCES.find((x) => x.id === "law:ru-pp-736-2014")?.rules).toContain("origin-fta-cis");
    // a list republished in a new wording is a new file's name on the page: a change, though its text reads the same
    const s = SOURCES.find((x) => x.id === "eec-fta-vn")!;
    const page = (list: string) => `<html><body><nav>Меню</nav><main><p>Преференциальные ставки пошлин, применяемые в отношении товаров, ввозимых из Социалистической Республики Вьетнам</p>
      <p><a href="/comission/department/catr/ttr/Preferences/Vietnam/${encodeURIComponent("решение Вьетнам.pdf")}">Решение Коллегии № 36</a></p>
      <p><a href="/comission/department/catr/ttr/Preferences/Vietnam/${encodeURIComponent(list)}">Перечень отдельных товаров</a></p>
      <p>Министерство экономики Республики Армения</p></main></body></html>`;
    const read = (html: string) => [...contentOf(pageLines(html), s)!, ...fileLinks(html, s.files!)];
    expect(read(page("перечень Вьетнам на 22-01-2026.pdf"))).toEqual(["Решение Коллегии № 36", "Перечень отдельных товаров", "file перечень Вьетнам на 22-01-2026.pdf", "file решение Вьетнам.pdf"]);
    expect(read(page("перечень Вьетнам на 01-03-2027.pdf"))).not.toEqual(read(page("перечень Вьетнам на 22-01-2026.pdf")));
  });
});
