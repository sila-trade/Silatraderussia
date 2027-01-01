import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { COMMANDS } from "@core/actions";
import { DOC, RULES } from "@core/catalog";
import { resetEnv, setEnv } from "@core/env";
import { BODY_BY_CODE, bodyShort, citeText } from "@core/law";
import { askedBy, fileMeets, GOODS_RULE_ORDER, readsLines, REQUIREMENTS, type FileFacts, type TariffLine } from "@core/regulation";
import { MARKED } from "@core/regulation/marking";
import { LIVE_ANIMALS, onList, PET_FOOD_RETAIL, ROAD_VEHICLES, STURGEON, TYPE_APPROVED } from "@core/regulation/lists";
import { regsAsking } from "@core/regulation/rows";
import { stepDetail, stepTitle } from "@core/process";
import { permitsFor } from "@core/engine";
import { lineOf } from "@core/tariff";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The requirements registry (web/src/lib/sila/regulation) holds: every document asked of the goods comes from a
// requirement, every requirement a party answers with a document is asked, and across the whole tariff each rule asks
// for its document on the lines its law covers and no others. The table of what each rule asks, line by line, is
// docs/build/REQUIREMENTS-TABLE.md: it is rebuilt here, and a change to it fails until reviewed (vitest -u).

const tariff = JSON.parse(fs.readFileSync(path.join(__dirname, "../../web/public/data/ru-tariff.json"), "utf8")) as { lines: [string, string, string, number, number, number[], number[], string, number][]; decrees: string[]; added?: Record<string, string>; pref?: Record<string, string>;
  conformityRows?: [string, number | null, string, "certificate" | "declaration" | "sgr", number, string][]; conformityOf?: Record<string, string> };
/** a line's conformity list rows, as tariff.ts reads them */
const ROWS = (code: string) => (tariff.conformityOf?.[code] ?? "").split(",").filter(Boolean).map((i) => tariff.conformityRows![Number(i)]).map(([reg, item, , doc, part]) => ({ key: `${reg}#${item ?? ""}#${doc}`, reg, doc, part: !!part }));
const PREF = (m?: string): TariffLine["pref"] => (m ? { ...(/D/i.test(m) ? { developing: /D/.test(m) ? "whole" as const : "part" as const } : {}), ...(/L/i.test(m) ? { least: /L/.test(m) ? "whole" as const : "part" as const } : {}) } : undefined);
const LINES: (TariffLine & { desc: string })[] = tariff.lines.map((l) => ({ code: l[0], desc: l[1], agencies: l[5], prohibited: l[6], ...(l[8] >= 0 ? { decree: tariff.decrees[l[8]] } : {}), ...(tariff.pref?.[l[0]] ? { pref: PREF(tariff.pref[l[0]]) } : {}), ...(tariff.conformityOf?.[l[0]] ? { listed: ROWS(l[0]) } : {}) }));
const goods = RULES.filter((r) => r.layer === "goods");
const OUTSIDE: FileFacts = { originGroup: "other", mode: "sea" };
const PREF_LAND: FileFacts = { originGroup: "developing", mode: "land" };
const hits = (id: string, facts: FileFacts = OUTSIDE) => { const r = goods.find((x) => x.id === id)!; return LINES.filter((l) => fileMeets(r.when.trigger!, [l], facts) === true); };
const has = (l: TariffLine, ...a: number[]) => l.agencies.some((x) => a.includes(x));



describe("the registry builds the goods rules", () => {
  it("every goods rule comes from requirements, asks their document, and is listed in order", () => {
    expect(goods.length).toBeGreaterThanOrEqual(8);
    for (const r of goods) {
      expect(r.when.trigger, r.id).toBeTruthy();
      expect(r.law?.length, r.id).toBeGreaterThan(0);
      for (const id of r.law!) {
        const q = REQUIREMENTS.find((x) => x.id === id)!;
        expect(q.ask?.rule, `${r.id} ← ${id}`).toBe(r.id);
        expect(q.doc, `${r.id} ← ${id}`).toBe(r.type);
      }
      expect(GOODS_RULE_ORDER, r.id).toContain(r.id);
    }
  });

  it("requirements answered by one document agree on whose it is, when, and how it is named", () => {
    for (const [id, rs] of askedBy()) {
      const [a, ...rest] = rs;
      for (const x of rest) {
        expect([x.doc, x.ask!.owner, x.ask!.due, x.ask!.label?.en, x.ask!.issuer, JSON.stringify(x.ask!.goods ?? [])], `${id}: ${x.id}`)
          .toEqual([a.doc, a.ask!.owner, a.ask!.due, a.ask!.label?.en, a.ask!.issuer, JSON.stringify(a.ask!.goods ?? [])]);
      }
    }
  });

  it("every requirement a party answers with a document is asked, by a goods rule or by the rest of the checklist", () => {
    // what every import asks (the invoice, packing list and origin) comes from the baseline and origin rules
    const elsewhere = new Set(RULES.filter((r) => r.layer !== "goods").map((r) => r.type));
    const unasked = REQUIREMENTS.filter((r) => r.doc && ["exporter", "importer", "carrier"].includes(r.by ?? "") && !r.onList && !r.ask && !elsewhere.has(r.doc));
    expect(unasked.map((r) => r.id)).toEqual([]);
    // and a requirement Sila can't decide from the file is shown, never asked
    for (const r of REQUIREMENTS.filter((x) => x.onList)) expect(goods.some((g) => g.law?.includes(r.id)), r.id).toBe(false);
  });

  it("a goods requirement reads the tariff, and every one cites its source", () => {
    for (const r of REQUIREMENTS.filter((x) => x.ask)) {
      expect(readsLines(r.when), r.id).toBe(true);
      expect(r.cite.length || r.basis === "practice", r.id).toBeTruthy();
    }
  });
});

describe("across the whole tariff, each rule asks on the goods its law covers", () => {
  it("the veterinary certificate: the lines the veterinary list names whole; never one it names only in part", () => {
    const vet = hits("G-VET");
    expect(vet.length).toBeGreaterThan(1000);
    expect(vet.every((l) => has(l, 1))).toBe(true);
    // a pesticide the list names only in part ("из 3808": disinfectants for veterinary use) is the body's to decide
    expect(vet.some((l) => l.code.startsWith("3808") || l.code.startsWith("7326"))).toBe(false);
  });

  it("the phytosanitary certificate: the high-risk quarantine products only; the low-risk list's none", () => {
    const phyto = hits("G-PHYTO");
    expect(phyto.length).toBeGreaterThan(500);
    expect(phyto.every((l) => has(l, 2))).toBe(true);
    expect(phyto.some((l) => has(l, 3) && !has(l, 2))).toBe(false);
  });

  it("Rosselkhoznadzor's import permit: every good under veterinary control, but cat and dog food in retail packs (point 6.1; chapter 37)", () => {
    const permit = hits("G-IMPPERMIT"), vet = hits("G-VET");
    expect(permit.length).toBeGreaterThan(100);
    expect(permit.every((l) => has(l, 1) && !onList(PET_FOOD_RETAIL, l.code))).toBe(true);
    expect(vet.filter((l) => !onList(PET_FOOD_RETAIL, l.code)).every((l) => permit.some((p) => p.code === l.code))).toBe(true);
    expect(permit.some((l) => onList(LIVE_ANIMALS, l.code))).toBe(true);
  });

  it("mandatory labelling («Честный знак»): footwear, clothing, perfume, spices and dairy are on the list; furniture isn't", () => {
    const marking = REQUIREMENTS.find((r) => r.id === "marking")!;
    const on = (code: string) => fileMeets(marking.when, [LINES.find((l) => l.code === code)!], OUTSIDE) === true;
    // leather shoes (6403), a cotton T-shirt (6109), eau de toilette (3303), ground pepper (0904), cheese (0406)
    for (const code of LINES.filter((l) => /^(6403|6109|3303|0904|0406)/.test(l.code)).slice(0, 5).map((l) => l.code)) expect(on(code), code).toBe(true);
    // the items whose names hold a number of their own, once dropped by the list's reader: milk (items 10, 11), a laptop
    // (73.13), dolls (78), and a fermented drink (8); lighting of 9405 11 (73.12), run into the next code (RG-01)
    for (const code of ["0401201101", "8471300000", "9503002100", "2206003901", "9405110021"]) expect(on(code), code).toBe(true);
    // a desk (9403) and spare parts of engines (8409) aren't
    for (const code of LINES.filter((l) => /^(9403|8409)/.test(l.code)).slice(0, 4).map((l) => l.code)) expect(on(code), code).toBe(false);
    expect(marking).toMatchObject({ by: "importer", kind: "registration", stage: "before-import" });
    // a medicine is labelled under its own rule, and the list's goods read nothing of medicines (RA-148: tea)
    expect(on("3004900008")).toBe(false);
    expect(marking.what.ru).not.toMatch(/лекарств/);
  });

  // Распоряжение № 792-р: the codes of an item are those it names outside its brackets, whatever the exceptions run to (L4-01)
  it("mandatory labelling: each item takes every code its column names, and none an exception's", () => {
    const marking = REQUIREMENTS.find((r) => r.id === "marking")!;
    const on = (code: string) => fileMeets(marking.when, [LINES.find((l) => l.code === code)!], OUTSIDE) === true;
    // biscuits (24.3), canned tomatoes and fruit (23), ketchup (24.2), toothpaste (39.1), noodles (24.5), cosmetics (39.1), soap (39.1), a concrete additive (79)
    for (const code of ["1905311100", "2002101000", "2008701900", "2103200000", "3305100000", "3306100000", "3401110001", "1902191000", "3824509000"]) expect(on(code), code).toBe(true);
    const item = (n: string) => MARKED.find((m) => m.item === n)!;
    // 1604 32 001 0 is item 23's exception, 9006 99 000 0 item 73's
    expect(item("23").codes).not.toContain("1604320010");
    expect(item("73").codes).not.toContain("9006990000");
    // an item with exceptions or read with a further classification is the list's only in part
    for (const n of ["19", "23", "24-2", "24-3", "24-5", "24-6", "33", "35", "39-1", "71-3", "73", "79"]) expect(item(n).partial, n).toBe(true);
  });

  it("state registration: the goods the single list names for it, and no others", () => {
    const sgr = hits("G-SGR");
    expect(sgr.length).toBeGreaterThan(50);
    expect(sgr.every((l) => has(l, 4))).toBe(true);
    // (the rows of the specialised food list, Решение Коллегии ЕЭК № 166, are the declarant's question: «Сыры и творог» names
    // the specialised cheeses, not every cheese, L4-08) an ordinary cheese carries no state registration, until the declarant
    // says the goods are the row's products
    const cheese = LINES.find((l) => l.code === "0406907800")!, sgrRule = goods.find((x) => x.id === "G-SGR")!;
    expect(has(cheese, 4)).toBe(false);
    expect(cheese.listed?.some((r) => r.doc === "sgr" && r.reg === "027/2012")).toBe(true);
    expect(fileMeets(sgrRule.when.trigger!, [cheese], OUTSIDE)).toBe(false);
    expect(hits("G-DOCONF")).toContain(cheese);
    expect(fileMeets(sgrRule.when.trigger!, [{ ...cheese, listed: cheese.listed!.map((r) => ({ ...r, yes: true as const })) }], OUTSIDE)).toBe(true);
    // baby food keeps the mark, until it is read against ТР ТС 021/2011 and the Решение КТС № 299
    expect(has(LINES.find((l) => l.code === "1901100000")!, 4)).toBe(true);
  });

  // Решение Совета ЕЭК № 130, п. 2: the document each technical regulation's list asks, per regulation (QA RG-07)
  it("the documents of conformity: per regulation, in the form its own list asks; a row the code doesn't settle asks nothing until the declarant says", () => {
    const coc = hits("G-COC"), doc = hits("G-DOCONF"), at = (code: string) => LINES.find((l) => l.code === code)!;
    expect(coc.length).toBeGreaterThan(500);
    expect(doc.length).toBeGreaterThan(500);
    // a washing machine: the certificate to ТР ТС 004/2011 and 020/2011 and the declaration to ТР ЕАЭС 037/2016 and 048/2019
    expect([coc.includes(at("8450111100")), doc.includes(at("8450111100"))]).toEqual([true, true]);
    expect(regsAsking(at("8450111100").listed, "declaration")).toEqual(["037/2016", "048/2019"]);
    // men's trousers, shoes, a face cream: their rows are «из», or of children's goods or protective equipment: the declarant's
    for (const code of ["6203423100", "6403999300", "3304990000"]) expect([coc.includes(at(code)), doc.includes(at(code))], code).toEqual([false, false]);
    // no regulation asks both of one line: its certificate stands for its declaration
    for (const l of doc) expect(regsAsking(l.listed, "declaration").filter((g) => regsAsking(l.listed, "certificate").includes(g))).toEqual([]);
  });

  it("CITES: the goods search names Rosrybolovstvo for sturgeon, Rosprirodnadzor for the other goods that may hold a listed species, and no Russian import permit for Appendix II", () => {
    installServerEnv(); loadTariffFile(tariffPath());
    const names = (code: string) => permitsFor(lineOf(code)!).map((x) => x.en).join(" | ");
    expect(names("1604310000")).toMatch(/Rosrybolovstvo/);
    expect(names("1604310000")).not.toMatch(/Rosprirodnadzor|import permit/);
    expect(names("1604320010")).not.toMatch(/Rosrybolovstvo/);
    expect(names("0106320090")).toMatch(/Rosprirodnadzor/);
    // (every code of sturgeon goods is one the tariff names so)
    for (const code of STURGEON) expect(LINES.find((l) => l.code === code)?.desc, code).toMatch(/осетров/);
    expect(LINES.filter((l) => /осетров/.test(l.desc)).map((l) => l.code).sort()).toEqual([...STURGEON].sort());
  });

  it("the vehicle's type approval: wheeled vehicles only; a farm tractor is asked the certificate, not the approval (ТР ТС 018/2011 п. 2)", () => {
    expect(hits("G-TYPE").every((l) => onList(TYPE_APPROVED, l.code))).toBe(true);
    const at = (code: string) => LINES.find((l) => l.code === code)!;
    for (const code of ["8701921000", "8701300009"]) expect([hits("G-TYPE").includes(at(code)), hits("G-COC").includes(at(code))], code).toEqual([false, true]);
    expect(hits("G-TYPE").includes(at("8701211011"))).toBe(true);
  });

  // (a passenger car was asked a certificate under ТР ТС 010/2011 beside its ОТТС, 29 November: ТР ТС 010/2011 leaves
  // wheeled vehicles out, art. 1 p. 4, and ТР ТС 018/2011 confirms them by the type approval or the design's certificate)
  it("a wheeled vehicle's conformity is its type approval alone; a special-purpose vehicle keeps the certificate for its machinery", () => {
    const car = LINES.find((l) => l.code === "8703231940")!;
    expect(car.decree).toMatch(/^сертификат/);
    expect(hits("G-TYPE").some((l) => l.code === car.code)).toBe(true);
    for (const id of ["G-COC", "G-DOCONF"]) expect(hits(id).filter((l) => onList(ROAD_VEHICLES, l.code))).toEqual([]);
    const special = LINES.filter((l) => l.code.startsWith("8705") && l.decree?.startsWith("сертификат"));
    expect(special.length).toBeGreaterThan(0);
    // (a crane lorry's row names its code whole; a drilling rig's names it «из»: the declarant's question, QA RG-07)
    const coc = (l: TariffLine) => hits("G-COC").some((x) => x.code === l.code);
    expect(special.filter((l) => l.code.startsWith("870510")).every(coc)).toBe(true);
    expect(special.filter((l) => l.code.startsWith("870520")).some(coc)).toBe(false);
  });

  // (sockets read «Честный знак: разрешение», the real shipments' run: a listed requirement said «permit» whatever it was)
  it("the goods search names each body's requirement as what it is, a listed one too: a licence a licence, a registration a registration, labelling labelling", () => {
    installServerEnv(); loadTariffFile(tariffPath());
    const word = { licence: /licence/, registration: /registration/, approval: /permit/ } as Record<string, RegExp>;
    for (const q of REQUIREMENTS.filter((r) => r.onList && r.body !== "ru-fts" && word[r.kind])) {
      const l = LINES.find((x) => fileMeets(q.when, [x], OUTSIDE) === true && REQUIREMENTS.every((o) => o === q || o.body !== q.body || !word[o.kind] || fileMeets(o.when, [x], OUTSIDE) !== true));
      if (!l) continue;
      const chip = permitsFor(lineOf(l.code)!).find((x) => x.en.startsWith(bodyShort(q.body as never).en))!;
      expect(chip.en, `${q.id} on ${l.code}`).toMatch(q.paper ? new RegExp(q.paper.en) : word[q.kind]);
      expect(chip.en, q.id).toMatch(/where the goods are on its list/);
    }
  });

  // (a wine from Italy was asked for nothing beyond the invoice, 29 November)
  it("alcohol: the importer's licence and the federal special marks for wine and spirits, neither for beer (171-ФЗ ст. 12, 18)", () => {
    const req = (id: string) => REQUIREMENTS.find((r) => r.id === id)!;
    const first = (head: string) => LINES.find((l) => l.code.startsWith(head))!;
    const wine = LINES.find((l) => l.code === "2204210600")!, spirit = first("2208"), ethanol = first("2207"), beer = first("2203");
    for (const l of [wine, spirit]) for (const id of ["alcohol-licence", "alcohol-marks"]) expect(fileMeets(req(id).when, [l], OUTSIDE)).toBe(true);
    expect(fileMeets(req("alcohol-licence").when, [ethanol], OUTSIDE)).toBe(true);
    expect(fileMeets(req("alcohol-marks").when, [ethanol], OUTSIDE)).toBe(false);
    for (const id of ["alcohol-licence", "alcohol-marks"]) expect(fileMeets(req(id).when, [beer], OUTSIDE)).toBe(false);
    // (where the goods are picked, the licence is named)
    installServerEnv(); loadTariffFile(tariffPath());
    expect(permitsFor(lineOf("2204210600")!).map((x) => x.ru).join(" ")).toMatch(/лиценз/i);
  });

  // (cigarettes were asked a declaration of conformity and labelling, nicotine products labelling, neither the licence;
  // wine and whisky nothing under ТР ЕАЭС 047/2018: QA RG-10)
  it("tobacco and nicotine: Rosalkogoltabakkontrol's licence (203-ФЗ ст. 8); alcohol: the declaration under ТР ЕАЭС 047/2018 for what arrives from 1 January 2027", () => {
    const req = (id: string) => REQUIREMENTS.find((r) => r.id === id)!;
    const line = (code: string) => LINES.find((l) => l.code === code)!;
    const [cigarettes, eLiquid, vape, wine, whisky, beer, juice] = ["2402209000", "2404120000", "8543400000", "2204217900", "2208301100", "2203000900", "2009111100"].map(line);
    for (const l of [cigarettes, eLiquid, vape]) expect(fileMeets(req("tobacco-licence").when, [l], OUTSIDE)).toBe(true);
    for (const l of [wine, juice]) expect(fileMeets(req("tobacco-licence").when, [l], OUTSIDE)).toBe(false);
    const on = (day: string): FileFacts => ({ ...OUTSIDE, on: day });
    for (const l of [wine, whisky, beer]) {
      expect(fileMeets(req("alcohol-conformity").when, [l], on("2027-01-01"))).toBe(true);
      expect(fileMeets(req("alcohol-conformity").when, [l], on("2026-12-31"))).toBe(false);
    }
    expect(fileMeets(req("alcohol-conformity").when, [juice], on("2027-03-01"))).toBe(false);
  });

  it("the registration certificate: medicines and medical devices", () => {
    expect(hits("G-REGCERT").every((l) => has(l, 8, 9))).toBe(true);
  });

  it("matches the reviewed table of what each rule asks across the tariff", async () => {
    await expect(table()).toMatchFileSnapshot("../../docs/build/REQUIREMENTS-TABLE.md");
  });
});

describe("a file's checklist from its goods and choices", () => {
  const AT = "2026-10-01T09:00:00.000Z";
  const imp = { org: "gorizont", person: "p-sokolova" };
  let st: State;
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });
  const open = (codes: string[], o: { mode?: "sea" | "air" | "land"; country?: string; post?: string; incoterm?: string } = {}) => {
    const id = COMMANDS.createShipment(st, imp, withProducts({
      mode: o.mode ?? "sea", country: o.country ?? "CN", post: o.post ?? "spb", exporter: "ningbo", currency: "USD", incoterm: o.incoterm ?? "CFR Saint Petersburg",
      codes, share: true, broker: "tpartner", payment: "open",
    })) as string;
    return st.shipments.find((s) => s.id === id)!;
  };
  const types = (s: { checklist: { type: string }[] }) => s.checklist.map((i) => i.type);

  it("frozen fish by sea: the exporting country's veterinary certificate, on Rosselkhoznadzor's import permit", () => {
    const s = open(["0303891010"]);
    expect(types(s)).toEqual(expect.arrayContaining(["VET", "IMPPERMIT"]));
    expect(s.checklist.find((i) => i.type === "IMPPERMIT")).toMatchObject({ owner: "gorizont", due: "before_shipping" });
  });

  it("chilled beef by road: the veterinary certificate; the arrival is at the border, by the carrier (finding 39)", () => {
    const road = open(["0201300004"], { country: "TR", mode: "land", post: "verkhny_lars", incoterm: "CIP Verkhny Lars" });
    expect(types(road)).toContain("VET");
    expect(stepTitle(road, "arrival").en).toBe("Arrival at the border");
    expect(stepDetail(road, "arrival").en).not.toMatch(/delivery order|shipping agent/);
  });

  it("live sheep from Australia by sea: the import permit, the importer's before the goods ship, and the veterinary certificate", () => {
    const s = open(["0104101000"], { country: "AU" });
    expect(types(s)).toEqual(expect.arrayContaining(["IMPPERMIT", "VET"]));
    expect(s.checklist.find((i) => i.type === "IMPPERMIT")).toMatchObject({ owner: "gorizont", due: "before_shipping" });
  });

  it("a pesticide the veterinary list names only in part: no veterinary or phytosanitary certificate", () => {
    const s = open(["3808918000"]);
    expect(types(s)).not.toContain("VET");
    expect(types(s)).not.toContain("PHYTO");
  });

  it("LED lamps: the certificate of conformity; lipstick: the declaration of conformity, once the declarant says it is cosmetics; toothpaste: its state registration; medicines: the registration certificate", () => {
    expect(types(open(["9405420039"]))).toContain("COC");
    // (cosmetics left the sanitary list's section II for ТР ТС 009/2011: lipstick is declared, not registered; the oral
    // hygiene products the list names are both)
    // (ТР ТС 009/2011's list names them «из»: the declaration once the declarant says the goods are its products, QA RG-07)
    const lips = open(["3304100000"]);
    expect(types(lips)).not.toContain("SGR");
    expect(types(lips)).not.toContain("DOCONF");
    COMMANDS.isListed(st, { org: "gorizont", person: "p-sokolova" }, lips.id, "3304100000", lineOf("3304100000")!.listed![0].key);
    expect(types(lips)).toContain("DOCONF");
    expect(types(open(["3306100000"]))).toContain("SGR");
    expect(types(open(["3004900008"], { country: "IN" }))).toContain("REGCERT");
  });
});

/** The table of what each goods rule asks across the tariff (docs/build/REQUIREMENTS-TABLE.md). */
function table(): string {
  const name = (n: number) => { const b = BODY_BY_CODE[n]; return b ? `${n} ${bodyShort(b).en}` : `${n}`; };
  const combos = (ls: TariffLine[]) => {
    const by = new Map<string, number>();
    for (const l of ls) { const k = l.agencies.length ? l.agencies.join("+") : "none"; by.set(k, (by.get(k) ?? 0) + 1); }
    return [...by].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k, v]) => `${k} (${v})`).join(", ");
  };
  const out: string[] = [
    "# What each goods rule asks, across ТН ВЭД ЕАЭС",
    "",
    "Generated by `server/test/regulation.test.ts` from the requirements registry (`web/src/lib/sila/regulation`) and the",
    "tariff (`web/public/data/ru-tariff.json`). Each rule's document is asked on the lines below; a change here is a change",
    "to what Sila asks, and is reviewed before it is committed (`vitest -u` rewrites this file).",
    "",
    `Tariff lines: ${LINES.length}. Lines are counted for goods of a country outside the EAEU's tariff preferences by sea, and of a developing country using them by land.`,
    "",
    "| Rule | Document | From | Due | Lines (other origin, sea) | Lines (developing country, land) | Requirements |",
    "|---|---|---|---|---|---|---|",
  ];
  for (const r of goods) {
    out.push(`| ${r.id} | ${(r.label ?? DOC[r.type].name).en}${r.optional ? " (optional)" : ""} | ${r.owner} | ${r.due} | ${hits(r.id).length} | ${hits(r.id, PREF_LAND).length} | ${(r.law ?? []).join(", ")} |`);
  }
  out.push("", "## The agencies on the lines each rule asks on", "");
  for (const r of goods) out.push(`- **${r.id}**: ${combos(hits(r.id))}`);
  out.push("", "## The documents asked on each agency's lines (other origin, sea)", "", "| Agency | Lines | Documents asked (lines) |", "|---|---|---|");
  const codes = [...new Set(LINES.flatMap((l) => l.agencies))].sort((a, b) => a - b);
  for (const n of codes) {
    const ls = LINES.filter((l) => l.agencies.includes(n));
    const docs = goods.map((r) => [r.id, ls.filter((l) => fileMeets(r.when.trigger!, [l], OUTSIDE) === true).length] as const).filter(([, c]) => c > 0);
    out.push(`| ${name(n)} | ${ls.length} | ${docs.map(([id, c]) => `${id} (${c})`).join(", ") || "none: the agency's release only"} |`);
  }
  out.push("", "## Requirements shown but not asked: the body applies them from a list it keeps", "");
  for (const r of REQUIREMENTS.filter((x) => x.onList)) out.push(`- ${r.id}: ${r.what.en} (${citeText(r.cite).en}). Where: ${r.onList!.en}.`);
  return `${out.join("\n")}\n`;
}
