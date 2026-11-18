import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { COMMANDS, type Entered } from "@core/actions";
import { FORM } from "./form";
import { goodToAdd, plainError, runChecks } from "@core/engine";
import { planFor } from "@core/plan";
import { signalsOf } from "@core/signals";
import { viewFor } from "@core/view";
import { resetEnv } from "@core/env";
import { INSTRUMENT } from "@core/law";
import { meets } from "@core/regulation";
import { ASBESTOS, onList } from "@core/regulation/lists";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// What Kuwait's law bars beyond KGAC's own marks (docs/build/REGULATORY-GAPS.md): the marks the law sets on lines the
// copy leaves unmarked, each with its instrument; a vehicle's age, decided on the invoice's year of manufacture; and the
// bars that turn on what the file doesn't show, standing on the file as conditions every party sees.

const AT = "2026-10-01T09:00:00.000Z";
const importer = { org: "gulf", person: "p-fatima" }, supplier = { org: "ningbo", person: "p-chen" };
const tariff = JSON.parse(fs.readFileSync(path.join(__dirname, "../../web/public/data/kw-tariff.json"), "utf8")) as { lines: [string, string, string, number, number, number[], number[], string, number][]; marked?: Record<string, string[]> };
const at = (code: string) => tariff.lines.find((l) => l[0] === code)!;
let st: State;
const open = (codes: string[], country = "JP") => COMMANDS.createShipment(st, importer, { mode: "sea", country, post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CFR Shuwaikh", payment: "open", billKind: "swb", share: true, codes }) as string;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const invoice = (id: string, lines: NonNullable<Entered["lines"]>) =>
  FORM.submitDocument(st, supplier, id, file(id).checklist.find((i) => i.type === "INV")!.key, { name: "inv.pdf", size: 1000 }, "link", undefined, { number: `INV-${id}`, currency: "USD", incoterm: "CFR Shuwaikh", lines });
const car = (over: object = {}) => ({ desc: { en: "Used passenger car, 1,600 cc", ar: "Used passenger car, 1,600 cc" }, hs: "870322120000", qty: 1, unit: "unit", unitPrice: 6500, value: 6500, netKg: 1200, grossKg: 1250, packages: 1, origin: "JP", ...over }) as NonNullable<Entered["lines"]>[number];
const check = (id: string, key: string) => runChecks(st, file(id)).find((c) => c.key === key);

describe("the marks Kuwait's law sets on lines KGAC's copy leaves unmarked", () => {
  it("name an instrument the corpus lists", () => {
    const marked = Object.entries(tariff.marked ?? {});
    expect(marked.length).toBeGreaterThan(0);
    for (const [code, laws] of marked) {
      expect(at(code), code).toBeTruthy();
      for (const id of laws) expect(INSTRUMENT[id], `${code}: ${id}`).toBeDefined();
    }
  });

  it("bar every asbestos line, route the convention pesticides to the Environment Public Authority and fireworks to the Ministry of Interior", () => {
    const asbestos = tariff.lines.filter((l) => onList(ASBESTOS, l[0]));
    expect(asbestos.length).toBeGreaterThan(10);
    expect(asbestos.filter((l) => !l[6].length).map((l) => l[0])).toEqual([]);
    for (const c of ["380852000000", "380859000000"]) expect(at(c)[5]).toContain(30);
    for (const c of ["360410100000", "360410200000", "360490000000"]) expect(at(c)[5]).toContain(8);
    // the WHO-recommended public-health insecticides of 3808.61 to .69 stay as KGAC marks them
    expect(tariff.lines.filter((l) => l[0].startsWith("38086")).every((l) => !l[5].includes(30) && !l[6].length)).toBe(true);
  });
});

describe("a file's goods against the law's bars", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(() => { resetEnv(); installServerEnv(); st = seed(AT); });

  it("no file opens for asbestos articles, and the refusal names the decree", () => {
    expect(() => open(["681291000002"])).toThrow(/Ministerial Decree 26\/1995/);
  });

  it("a vehicle's invoice states its year of manufacture: the law asks it, and the sender can't sign without it", () => {
    const id = open(["870322120000"]);
    expect(() => invoice(id, [car()])).toThrow(/year of manufacture/);
  });

  it("a vehicle more than ten years past its year of manufacture fails the age check, naming the resolution; a newer one passes", () => {
    const old = open(["870322120000"]);
    invoice(old, [car({ year: 2012 })]);
    const c = check(old, "vehicle-age")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toContain("2012");
    expect(c.detail.en).toContain("Resolution 59/2010, Art. 2");
    const recent = open(["870322120000"]);
    invoice(recent, [car({ year: 2020 })]);
    expect(check(recent, "vehicle-age")!.state).toBe("pass");
    // before the invoice the check waits for it
    expect(check(open(["870322120000"]), "vehicle-age")!.state).toBe("pending");
  });

  it("the Ministry's exemption for an old vehicle, put on the file by the importer at any time, shows on the check with its number", () => {
    const id = open(["870322120000"]);
    // offered as a document good to add, before anything is asked
    expect(goodToAdd(st, file(id)).map((r) => r.id)).toContain("G-VEHEX");
    FORM.addDocument(st, importer, id, "VEHEX", { name: "moci.pdf", size: 1000 }, { number: "MOCI-VX-2026-118" });
    invoice(id, [car({ year: 2012 })]);
    const c = check(id, "vehicle-age")!;
    expect(c.state).toBe("pass");
    expect(c.detail.en).toContain("exempted by the Ministry of Commerce and Industry, decision MOCI-VX-2026-118");
    // without it, a flag: the broker may approve past it
    const other = open(["870322120000"]);
    invoice(other, [car({ year: 2012 })]);
    expect(plainError(check(other, "vehicle-age")!)).toBe(false);
  });

  it("a bar that turns on what the file doesn't show stands as a condition, with its instrument, from the file's codes", () => {
    const exhaust = open(["870892000000"].map((c) => tariff.lines.find((l) => l[0].startsWith(c.slice(0, 6)))![0]), "DE");
    const c = check(exhaust, "conditions")!;
    expect(c.state).toBe("warn");
    expect(c.detail.en).toContain("Resolution 76/2022");
    const ivory = open(["960110000000"], "DE");
    expect(check(ivory, "conditions")!.detail.en).toContain("Environment Protection Law 42/2014, Art. 101");
    // goods no bar touches carry no such check
    expect(check(open(["940542000000"], "CN"), "conditions")).toBeUndefined();
  });

  it("the veterinary regulation's bar covers every group it names: crocodiles and hyenas among the carnivores, snakes where venomous or constricting", () => {
    for (const code of ["010620000004", "010619900007", "010620000001", "010611100003"]) {
      const c = check(open([code], "ZA"), "conditions")!;
      expect(c.state, code).toBe("warn");
      expect(c.detail.en, code).toContain("Decree 151/2015), Art. 4");
      expect(c.detail.en, code).toContain("venomous and constricting reptiles");
    }
    // a pet the bar doesn't touch
    expect(check(open(["010619900002"], "ZA"), "conditions")).toBeUndefined();
  });

  it("hazardous waste is barred outright: shown on every waste line as a condition, the Authority deciding whether the consignment is", () => {
    for (const code of ["382530000000", "271091100000", "300692000000", "854911000000", "262060000001"]) {
      const c = check(open([code], "DE"), "conditions")!;
      expect(c.state, code).toBe("warn");
      expect(c.detail.en, code).toContain("Environment Protection Law 42/2014, Art. 1, 27");
    }
    // waste the bar doesn't name: plastic scrap
    expect(check(open(["391510000000"], "DE"), "conditions")?.detail.en ?? "").not.toContain("Hazardous waste");
  });
});

describe("the origins the law bars", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(() => { resetEnv(); installServerEnv(); st = seed(AT); });

  it("come from the registry: goods of Israeli origin open no file, naming the boycott law; stated so on the invoice, they fail the origin check; other origins don't", () => {
    expect(() => open(["940542000000"], "IL")).toThrow(expect.objectContaining({ code: "prohibited", message: expect.stringContaining("Boycott Law 21/1964") }));
    const id = open(["940542000000"], "CN");
    expect(check(id, "origin")!.state).not.toBe("fail");
    invoice(id, [{ desc: { en: "LED lamps", ar: "LED lamps" }, hs: "940542000000", qty: 100, unit: "pcs", unitPrice: 10, value: 1000, netKg: 100, grossKg: 110, packages: 10, origin: "IL" }]);
    const c = check(id, "origin")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toContain("Boycott Law 21/1964");
  });
});

describe("the triggers on the goods' country and the day an instrument comes into force", () => {
  it("read the file's country of origin and the day the goods arrive", () => {
    expect(meets({ country: ["CN", "VN"] }, undefined, { origin: "CN" })).toBe(true);
    expect(meets({ country: ["CN"] }, undefined, { origin: "DE" })).toBe(false);
    expect(meets({ country: ["CN"] }, undefined, {})).toBeUndefined();
    expect(meets({ from: "2027-01-01" }, undefined, { on: "2026-12-31" })).toBe(false);
    expect(meets({ from: "2027-01-01" }, undefined, { on: "2027-01-01" })).toBe(true);
  });
});

describe("a bar on the goods is the check's to say: every reader takes it from there (the owner, 9 Nov)", () => {
  const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
  const planOf = (org: string, id: string) => {
    const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
    const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
    return planFor(s, me, Date.now(), words as never);
  };
  it("the car past the age limit leads the importer's file as a flag, with what lifts it; nothing is held", () => {
    const id = open(["870322120000"]);
    invoice(id, [car({ year: 2012 })]);
    const c = file(id).checks.find((x) => x.key === "vehicle-age")!;
    expect(c.state).toBe("fail");
    expect(c.bars?.en).toMatch(/Ministry of Commerce and Industry's exemption lifts it/);
    const p = planOf("gulf", id);
    expect(p.title).toBe("Some of these goods can't be imported as they stand");
    expect(p.body).toContain("2012");
    expect(p.body).toContain("exemption lifts it");
    expect(p.hold).toBeFalsy();
  });
  it("customs weighs it high, from the start, as a bar and not as a check that failed", () => {
    const id = open(["870322120000"]);
    invoice(id, [car({ year: 2012 })]);
    const sig = signalsOf(st, file(id)).find((x) => x.key === "check-vehicle-age")!;
    expect(sig.level).toBe("high");
    expect(sig.why.en).toBe("Because the law bars these goods as they stand");
  });
  it("a newer car carries no bar and leads nothing", () => {
    const id = open(["870322120000"]);
    invoice(id, [car({ year: 2020 })]);
    expect(file(id).checks.find((x) => x.key === "vehicle-age")?.bars).toBeUndefined();
    expect(planOf("gulf", id).title).not.toBe("Some of these goods can't be imported as they stand");
  });
});
