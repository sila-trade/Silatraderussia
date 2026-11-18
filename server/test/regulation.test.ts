import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { COMMANDS } from "@core/actions";
import { DOC, RULES } from "@core/catalog";
import { resetEnv, setEnv } from "@core/env";
import { BODY_BY_KGAC, bodyShort, citeText } from "@core/law";
import { askedBy, fileMeets, GOODS_RULE_ORDER, GROUPS, meets, readsLines, REQUIREMENTS, type FileFacts, type TariffLine } from "@core/regulation";
import { CHEMICAL_PRODUCTS, COLD_CHAIN, FISH_SHRIMP, LIVE_ANIMALS, NATURAL_FERTILISERS, onList } from "@core/regulation/lists";
import { stepDetail, stepTitle } from "@core/process";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The requirements registry (web/src/lib/sila/regulation) holds: every document asked of the goods comes from a
// requirement, every requirement a party answers with a document is asked, and across the whole tariff each rule asks
// for its document on the lines its law covers and no others. The table of what each rule asks, line by line, is
// docs/build/REQUIREMENTS-TABLE.md: it is rebuilt here, and a change to it fails until reviewed (vitest -u).

const tariff = JSON.parse(fs.readFileSync(path.join(__dirname, "../../web/public/data/kw-tariff.json"), "utf8")) as { lines: [string, string, string, number, number, number[], number[], string, number][]; decrees: string[]; added?: Record<string, string> };
const LINES: (TariffLine & { desc: string })[] = tariff.lines.map((l) => ({ code: l[0], desc: l[1], agencies: l[5], prohibited: l[6], ...(l[8] >= 0 ? { decree: tariff.decrees[l[8]] } : {}) }));
const goods = RULES.filter((r) => r.layer === "goods");
const OUTSIDE: FileFacts = { originGroup: "other", mode: "sea" };
const GCC_LAND: FileFacts = { originGroup: "gcc", mode: "land" };
const hits = (id: string, facts: FileFacts = OUTSIDE) => { const r = goods.find((x) => x.id === id)!; return LINES.filter((l) => fileMeets(r.when.trigger!, [l], facts) === true); };
const has = (l: TariffLine, ...a: number[]) => l.agencies.some((x) => a.includes(x));

describe("the lines taken from the GCC tariff (HS 2022 goods Kuwait's copy lacked)", () => {
  // each carries the agencies of the Kuwaiti line that held its goods before HS 2022, so it must bring in what that
  // line brings in: the same requirements and the same agency tests (research/15_TARIFF_CHECKS.md)
  const at = (code: string) => LINES.find((l) => l.code === code)!;
  const fired = (l: TariffLine) => REQUIREMENTS.filter((r) => !("always" in r.when) && meets(r.when, l, OUTSIDE) === true).map((r) => r.id).sort();
  const tested = (code: string) => GROUPS.filter((g) => onList(g.hs, code)).map((g) => g.id).sort();
  it("bring in what the line they came from brings in", () => {
    const added = Object.entries(tariff.added ?? {});
    expect(added.length).toBeGreaterThan(0);
    for (const [code, like] of added) {
      expect(at(code), code).toBeTruthy();
      expect(fired(at(code)), `${code} as ${like}`).toEqual(fired(at(like)));
      expect(tested(code), `${code} as ${like}`).toEqual(tested(like));
    }
  });
});

describe("the registry builds the goods rules", () => {
  it("every goods rule comes from requirements, asks their document, and is listed in order", () => {
    expect(goods.length).toBeGreaterThan(10);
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
  it("the veterinary certificate: PAAF's animal health lines, its live animals and fish, and bees; never pesticides or fish traps", () => {
    const vet = hits("G-VET");
    expect(vet.every((l) => has(l, 24) || (has(l, 1) && onList(LIVE_ANIMALS, l.code)) || l.code.startsWith("010641"))).toBe(true);
    expect(vet.some((l) => l.code.startsWith("3808") || l.code.startsWith("7326"))).toBe(false);
    // from a GCC state, only feed (Art. 22) and bees (Art. 16): Art. 5 is for consignments from outside
    expect(hits("G-VET", GCC_LAND).every((l) => l.code.startsWith("2309") || l.code.startsWith("010641"))).toBe(true);
  });

  it("the phytosanitary certificate: plants, plant products and natural fertilisers PAAF releases; no chemical products", () => {
    const phyto = hits("G-PHYTO");
    expect(phyto.length).toBeGreaterThan(500);
    expect(phyto.every((l) => has(l, 26))).toBe(true);
    expect(phyto.filter((l) => onList(CHEMICAL_PRODUCTS, l.code) && !onList(NATURAL_FERTILISERS, l.code))).toEqual([]);
  });

  it("PAAF's import permit: its plant, animal and pesticide lines, and fish and shrimp PAFN releases", () => {
    const permit = hits("G-PAAF");
    expect(permit.every((l) => has(l, 1, 24, 26) || (has(l, 2) && onList(FISH_SHRIMP, l.code)))).toBe(true);
    expect(permit.filter((l) => has(l, 2) && !has(l, 1, 24, 26)).length).toBeGreaterThan(150);
    // not the disinfectants of 3808.94, which no pesticide law covers
    expect(permit.some((l) => l.code.startsWith("380894"))).toBe(false);
  });

  it("the Environment Public Authority's approval: its chemical, ozone and waste lines only", () => {
    const epa = hits("G-CHEM");
    expect(epa.every((l) => has(l, 30, 31, 32))).toBe(true);
    // the Fire Force, MOI's forensic laboratories and the CWC committee release their own lines
    expect(epa.some((l) => !has(l, 30, 31, 32) && has(l, 14, 81, 88))).toBe(false);
    // fridges and air conditioners with ozone-depleting refrigerants
    expect(epa.some((l) => l.code.startsWith("841810") && has(l, 31))).toBe(true);
  });

  it("temperature records: chilled and frozen food only", () => {
    const temp = hits("G-TEMP");
    expect(temp.every((l) => has(l, 2) && onList(COLD_CHAIN, l.code))).toBe(true);
    expect(temp.some((l) => l.code.startsWith("1602") && !l.code.startsWith("160239"))).toBe(false);
  });

  it("the certificate of analysis: MOH's medical products and ground red pepper", () => {
    expect(hits("G-COA").every((l) => has(l, 29) || l.code.startsWith("090422"))).toBe(true);
  });

  it("the master's report: live animals from outside the GCC by sea or air, nothing by land", () => {
    expect(hits("G-MASTER").every((l) => onList(LIVE_ANIMALS, l.code))).toBe(true);
    expect(hits("G-MASTER", GCC_LAND)).toEqual([]);
  });

  it("matches the reviewed table of what each rule asks across the tariff", async () => {
    await expect(table()).toMatchFileSnapshot("../../docs/build/REQUIREMENTS-TABLE.md");
  });
});

describe("a file's checklist from its goods and choices", () => {
  const AT = "2026-10-01T09:00:00.000Z";
  const imp = { org: "gulf", person: "p-fatima" };
  let st: State;
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });
  const open = (codes: string[], o: { mode?: "sea" | "air" | "land"; country?: string; post?: string; incoterm?: string } = {}) => {
    const id = COMMANDS.createShipment(st, imp, {
      mode: o.mode ?? "sea", country: o.country ?? "NO", post: o.post ?? "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: o.incoterm ?? "CFR Shuwaikh",
      codes, share: true, broker: "mirqab", payment: "open",
    }) as string;
    return st.shipments.find((s) => s.id === id)!;
  };
  const types = (s: { checklist: { type: string }[] }) => s.checklist.map((i) => i.type);

  it("frozen fish by sea: the health certificate, PAAF's permit named for PAAF, and the temperature records", () => {
    const s = open(["030389100000"]);
    expect(types(s)).toEqual(expect.arrayContaining(["HEALTH", "PAAF", "TEMP"]));
    expect(types(s)).not.toContain("VET");
    const permit = s.checklist.find((i) => i.type === "PAAF")!;
    expect(permit.agencies ?? []).not.toContain(2);
  });

  it("chilled beef by road: the temperature records go with the truck to PAFN at the border, nothing of Sila's (finding 38, the owner's (a))", () => {
    const sea = open(["020130000000"], { country: "AU" });
    expect(types(sea)).toContain("TEMP");
    const road = open(["020130000000"], { country: "TR", mode: "land", post: "nuwaiseeb", incoterm: "CIP Nuwaiseeb" });
    expect(types(road)).not.toContain("TEMP");
    // the requirement still stands, for PAFN to check at the border
    expect(JSON.stringify(REQUIREMENTS.find((r) => r.id === "pafn-temperature")!.when)).not.toMatch(/mode/);
    // the arrival step by road: at the border, by the carrier, no delivery order (finding 39)
    expect(stepTitle(road, "arrival").en).toBe("Arrival at the border");
    expect(stepDetail(road, "arrival").en).not.toMatch(/delivery order|shipping agent/);
  });

  it("live sheep from Australia by sea: the permit, the veterinary certificate and the master's report; from Saudi Arabia by land, the permit only", () => {
    const far = open(["010410100001"], { country: "AU" });
    expect(types(far)).toEqual(expect.arrayContaining(["PAAF", "VET", "MASTER"]));
    const near = open(["010410100001"], { country: "SA", mode: "land", post: "nuwaiseeb", incoterm: "DAP Nuwaiseeb" });
    expect(types(near)).toContain("PAAF");
    expect(types(near)).not.toContain("VET");
    expect(types(near)).not.toContain("MASTER");
  });

  it("a pesticide: PAAF's permit, no phytosanitary or veterinary certificate", () => {
    const s = open(["380891990001"], { country: "CN" });
    expect(types(s)).toContain("PAAF");
    expect(types(s)).not.toContain("PHYTO");
    expect(types(s)).not.toContain("VET");
  });

  it("fire-safety goods the Fire Force alone releases: no EPA approval", () => {
    const kff = LINES.find((l) => l.agencies.length === 1 && l.agencies[0] === 14)!;
    expect(types(open([kff.code], { country: "CN" }))).not.toContain("CHEM");
  });

  it("ground red pepper: the Sudan-dye certificate (a certificate of analysis); medicines: the certificate of analysis", () => {
    expect(types(open(["090422000000"], { country: "IN" }))).toContain("COA");
    expect(types(open(["300490919999"], { country: "IN" }))).toContain("COA");
  });
});

/** The table of what each goods rule asks across the tariff (docs/build/REQUIREMENTS-TABLE.md). */
function table(): string {
  const name = (n: number) => { const b = BODY_BY_KGAC[n]; return b ? `${n} ${bodyShort(b).en}` : `${n}`; };
  const combos = (ls: TariffLine[]) => {
    const by = new Map<string, number>();
    for (const l of ls) { const k = l.agencies.length ? l.agencies.join("+") : "none"; by.set(k, (by.get(k) ?? 0) + 1); }
    return [...by].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k, v]) => `${k} (${v})`).join(", ");
  };
  const out: string[] = [
    "# What each goods rule asks, across Kuwait's tariff",
    "",
    "Generated by `server/test/regulation.test.ts` from the requirements registry (`web/src/lib/sila/regulation`) and the",
    "tariff (`web/public/data/kw-tariff.json`). Each rule's document is asked on the lines below; a change here is a change",
    "to what Sila asks, and is reviewed before it is committed (`vitest -u` rewrites this file).",
    "",
    `Tariff lines: ${LINES.length}. Lines are counted for goods from outside the GCC by sea, and from a GCC state by land.`,
    "",
    "| Rule | Document | From | Due | Lines (outside GCC, sea) | Lines (GCC, land) | Requirements |",
    "|---|---|---|---|---|---|---|",
  ];
  for (const r of goods) {
    out.push(`| ${r.id} | ${(r.label ?? DOC[r.type].name).en}${r.optional ? " (optional)" : ""} | ${r.owner} | ${r.due} | ${hits(r.id).length} | ${hits(r.id, GCC_LAND).length} | ${(r.law ?? []).join(", ")} |`);
  }
  out.push("", "## The agencies on the lines each rule asks on", "");
  for (const r of goods) out.push(`- **${r.id}**: ${combos(hits(r.id))}`);
  out.push("", "## The documents asked on each agency's lines (outside GCC, sea)", "", "| Agency | Lines | Documents asked (lines) |", "|---|---|---|");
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
