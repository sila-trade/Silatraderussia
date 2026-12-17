import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { CUSTOMS, govUses } from "@core/gov";
import { seed } from "@core/seed";
import type { DocType, Shipment, State } from "@core/types";
import { usersOf } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { partOn } from "./catalogue";
import fs from "node:fs";
import { CHECK_LAW, checkLaw } from "@core/check-law";
import { CHECK } from "@core/engine";
import { citeText } from "@core/law";
import { needed, SEES, SHAPES, type Shape } from "./spec/core";
import { LICENSING } from "./spec/goods";
import { DECLARATION } from "./spec/declaration";
import { sheetRows } from "@core/filing";
import { withProducts } from "./products";

// The app against the core's spec (spec/core.ts, MVP-PLAN Step 2): for every shape of shipment, the documents the file
// holds (from whom, by when), and who among the broker and customs each one goes to. A difference is listed under GAPS
// until decided: the app fixed, or the card.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" };
/** the app's document types for the spec's documents (this test's knowledge of the app's names) */
const TYPE: Record<string, DocType[]> = {
  "commercial invoice": ["INV"], "packing list": ["PL"], "certificate of origin": ["COO"], "broker's appointment": ["MANDATE"], "proforma invoice": ["PROFORMA"],
  "bill of lading": ["BL"], "electronic bill of lading": ["BL", "EBL"], "sea waybill": ["SWB", "BL"], "air waybill": ["AWB"], "road consignment note": ["CMR"], "rail consignment note": ["CIM"],
  "transit declaration": ["ENTRYDECL"],
  "delivery order": ["DO"], "freight invoice": ["FREIGHT"], "insurance certificate": ["INSCERT"], "letter of credit": ["LC"], "transfer confirmation": ["SETTLE"], "bill of exchange": ["BOE"],
};
const CORE = new Set(Object.values(TYPE).flat());
/** the app's due for the spec's moments */
const DUE: Record<string, string[]> = { before_shipping: ["before_shipping"], at_shipment: ["before_arrival"], on_arrival: ["before_release"], before_declaration: ["before_declaration"] };
/** the parts the app's owner may play for the spec's issuer */
const FROM: Record<string, string[]> = { supplier: ["supplier"], carrier: ["forwarder", "line"], importer: ["importer"], "importer side": ["importer", "broker", "forwarder", "agent"] };
const SELLER = { other: { exporter: "ningbo", country: "CN", place: "Ningbo" }, preference: { exporter: "jebel", country: "EG", place: "Jebel Ali" } } as const;
const POST = { sea: "spb", air: "airport", land: "pogranichny", rail: "zabaikalsk" } as const;
const label = (x: Shape) => [x.mode, x.bill, x.origin, x.incoterm, x.payment].filter(Boolean).join(" ");

/**
 * Differences found and not yet decided, by shape and document: each an `it.fails` until the app or the card changes.
 */
const GAPS: Record<string, string[]> = {};

let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ now: () => Date.parse(AT) }); st = seed(AT); });

/** A file of this shape, opened by the importer with its broker, for goods no body names (glass parts of lamps; paint
 * brushes, on the developing countries' list of preferential goods, for goods of such a country). */
function open(x: Shape, codes = x.origin === "preference" ? ["9603401000"] : ["9405911000"]): Shipment {
  const s = SELLER[x.origin], buyer = ["EXW", "FCA", "FAS", "FOB"].includes(x.incoterm);
  const place = buyer ? s.place : x.mode === "land" ? "Pogranichny" : x.mode === "rail" ? "Zabaikalsk" : x.mode === "air" ? "Moscow" : "Saint Petersburg";
  const id = COMMANDS.createShipment(st, imp, withProducts({
    mode: x.mode, ...(x.bill ? { billKind: x.bill } : {}), post: POST[x.mode], country: s.country, exporter: s.exporter, currency: "USD", incoterm: `${x.incoterm} ${place}`,
    codes, payment: x.payment === "dp" || x.payment === "da" ? "cad" : x.payment, ...(x.payment === "dp" || x.payment === "da" ? { collection: x.payment } : {}),
    ...(buyer ? { forwarder: "severput" } : {}), share: true, broker: "tpartner", etd: "2026-10-10T09:00:00.000Z", eta: "2026-10-30T09:00:00.000Z",
  }) as NewShipment) as string;
  const f = st.shipments.find((y) => y.id === id)!;
  if (f.awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
  return f;
}

/** What differs between the file's checklist and the spec, for the core's documents. */
function differences(x: Shape): string[] {
  const s = open(x), out: string[] = [];
  const want = needed(x);
  const items = s.checklist.filter((i) => CORE.has(i.type));
  for (const n of want) {
    const it = items.find((i) => TYPE[n.doc].includes(i.type));
    if (!it) { out.push(`${n.doc}: not on the checklist`); continue; }
    const part = partOn(st, s, it.owner);
    if (!FROM[n.from].includes(part)) out.push(`${n.doc}: from the ${part}, the spec says the ${n.from}`);
    if (!DUE[n.when].includes(it.due)) out.push(`${n.doc}: due ${it.due}, the spec says ${n.when}`);
  }
  for (const it of items) if (!want.some((n) => TYPE[n.doc].includes(it.type))) out.push(`${it.type}: on the checklist, not in the spec`);
  return out;
}

describe("the core's checklist, by the shape of the shipment", () => {
  for (const x of SHAPES) {
    const gap = GAPS[label(x)];
    (gap ? it.fails : it)(label(x), () => { expect(differences(x)).toEqual([]); });
  }
});

describe("who among the broker and customs each document goes to", () => {
  it("as the routing matrix says", () => {
    // each document on a file whose shape asks it
    const on = (doc: string): Shape => doc === "freight invoice" ? { mode: "sea", bill: "paper", origin: "other", incoterm: "FOB", payment: "open" }
      : doc === "transfer confirmation" ? { mode: "sea", bill: "paper", origin: "other", incoterm: "CIF", payment: "advance" }
      : doc === "bill of exchange" ? { mode: "sea", bill: "paper", origin: "other", incoterm: "CIF", payment: "da" }
      : doc === "sea waybill" ? { mode: "sea", bill: "swb", origin: "other", incoterm: "CIF", payment: "open" }
      : doc === "air waybill" ? { mode: "air", origin: "other", incoterm: "CIP", payment: "open" }
      : doc === "road consignment note" ? { mode: "land", origin: "other", incoterm: "DAP", payment: "open" }
      : doc === "rail consignment note" ? { mode: "rail", origin: "other", incoterm: "CPT", payment: "open" }
      : { mode: "sea", bill: "paper", origin: "other", incoterm: "CIF", payment: "lc" };
    const out: string[] = [];
    for (const [doc, sees] of Object.entries(SEES)) {
      st = seed(AT);
      const s = open(on(doc)), type = TYPE[doc][0];
      // (the broker's own document, where it owes it, is its own to see)
      const toBroker = usersOf(st, s, type).includes(s.broker!) || s.checklist.some((i) => i.type === type && i.owner === s.broker), toCustoms = govUses(st, CUSTOMS).includes(type);
      if (toBroker !== sees.broker) out.push(`${doc}: ${toBroker ? "goes" : "doesn't go"} to the broker, the spec says it ${sees.broker ? "does" : "doesn't"}`);
      if (toCustoms !== sees.customs) out.push(`${doc}: ${toCustoms ? "goes" : "doesn't go"} to customs, the spec says it ${sees.customs ? "does" : "doesn't"}`);
    }
    expect(out).toEqual([]);
  });
});

describe("the goods of the bodies that license before import", () => {
  // the importer's approval, from the body's own system, before the goods ship
  for (const c of LICENSING) it(`${c.body} (${c.number}): ${c.sample.goods}`, () => {
    const s = open({ ...{ mode: "sea", bill: "paper", origin: "other", incoterm: "CIF", payment: "open" } as Shape }, [c.sample.code]);
    // (Roszdravnadzor's registration follows the declarant's word that the goods are medical devices, RG-08)
    if (c.number === 9) COMMANDS.setDevice(st, imp, s.id, c.sample.code, true);
    const it = s.checklist.find((i) => i.type === (c.doc ?? "AGENCY") && (!!c.doc || i.agencies?.includes(c.number)));
    expect(it, "the body's approval on the checklist").toBeTruthy();
    expect([partOn(st, s, it!.owner), it!.due]).toEqual(["importer", c.due ?? "before_shipping"]);
  });
});

describe("every check Sila runs on the documents", () => {
  it("says its rule and the law it rests on (or the practice decision it applies)", () => {
    // the checks the engine makes (an origin claim's own proofs aside: they cite their agreement's articles themselves)
    const src = fs.readFileSync(new URL("../../web/src/lib/sila/engine.ts", import.meta.url), "utf8");
    const proofs = new Set(["listed", "form", "issued", "valid", "direct", "residents"]);
    const kinds = new Set<string>(Object.values(CHECK));
    const literal = [...new Set([...src.matchAll(/key: "([a-z][a-z0-9-]*)"/g)].map((m) => m[1]))].filter((k) => !proofs.has(k));
    expect(literal.length).toBeGreaterThan(20);
    // (a check's key is one of CHECK's, which CHECK_LAW is keyed by: a key written out in the engine that isn't there fails here)
    expect(literal.filter((k) => !kinds.has(k))).toEqual([]);
    expect([...kinds].filter((k) => !(CHECK_LAW as Record<string, (typeof CHECK_LAW)[keyof typeof CHECK_LAW]>)[k] || (!CHECK_LAW[k as keyof typeof CHECK_LAW].cite.length && !CHECK_LAW[k as keyof typeof CHECK_LAW].practice))).toEqual([]);
    expect(Object.keys(CHECK_LAW).filter((k) => !kinds.has(k))).toEqual([]);
  });

  it("the sender check cites the simple signature's own article until the user agreement is accepted (63-ФЗ, B-13)", () => {
    expect(citeText(checkLaw("issuer")!.cite).ru).toContain("ст. 5(2)");
    expect(citeText(checkLaw("issuer", true)!.cite).ru).toContain("ст. 6(2)");
  });
});

describe("the declaration sheet", () => {
  it("carries every field of the EAEU unified declaration, by mode", () => {
    const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
    for (const mode of ["sea", "air", "land", "rail"] as const) {
      st = seed(AT);
      const s = open({ mode, ...(mode === "sea" ? { bill: "paper" } : {}), origin: "other", incoterm: mode === "land" ? "DAP" : mode === "rail" ? "CPT" : mode === "air" ? "CIP" : "CIF", payment: "open" } as Shape);
      const keys = sheetRows(st, s, st.orgs[s.broker!], words as never).map((r) => r.k);
      expect(DECLARATION.filter((f) => (!f.modes || f.modes.includes(mode)) && !keys.some((k) => f.label.test(k))).map((f) => `${mode}: ${f.field}`)).toEqual([]);
    }
  });
});
