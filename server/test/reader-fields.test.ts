import { beforeAll, describe, expect, it } from "vitest";
import type { Entered } from "@core/actions";
import { DOC, entryKind, issuesOriginals } from "@core/catalog";
import { docFields, HELD, readsOf, shownRows, stillNeeded, STATES_AMOUNT, valueAt, type FieldCtx, type Row } from "@core/doc-fields";
import { entryMissing, entryProblem } from "@core/entry-rules";
import type { DocType, Payment, Shipment } from "@core/types";
import { SCALARS, scalarsOf } from "../src/reader/fields";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// What each document states is one table (web/src/lib/sila/doc-fields.ts): the form draws its rows, signing marks and
// refuses by them, the reader reads exactly them. Before 18 November six lists kept by hand held it: a bill of
// exchange's amount was asked by no form and read by no reader (D873), an inspection report's day of inspection the same
// (D874), a certificate's reference was read on 19 types that showed it nowhere, and the models an approval names were
// marked as needed and never refused. These hold every type and every row to the one table, whatever a document says.

const TYPES = Object.keys(DOC) as DocType[];

// (the whole tariff: which lines are medicines is the Ministry of Health's list, on the lines)
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
const tx = (en: string) => en;
const PAYMENTS: (Payment | undefined)[] = [undefined, "advance", "open", "lc", "cad", "ncv"];

/** the figures whose form holds them to a range (a credit's insurance cover, 100 to 200 per cent) */
const SAMPLE: Record<string, unknown> = { cover: 110 };
/** A value a row takes as its sender would fill it, whatever the type. */
function filled(r: Row, c: FieldCtx): unknown {
  if (r.key in SAMPLE) return SAMPLE[r.key];
  switch (r.widget) {
    case "number": return 1;
    case "date": return "2026-10-01";
    case "currency": return "USD";
    case "incoterm": return "FOB Jebel Ali";
    case "check": return true;
    case "list": return ["X-1"];
    case "calls": return [{ type: "INV" }];
    case "choice": case "country": return r.options?.(c)[0]?.value ?? "RU";
    // (as its form shows one where it has a form of its own: a SWIFT code, container numbers)
    default: return r.placeholder ?? "X-1";
  }
}
/** whether a type's form shows a row now (rows are made afresh: by their key) */
const shows = (c: FieldCtx, r?: Row) => !!r && shownRows(c).some((x) => x.key === r.key);
const set = (e: Entered, key: string, v: unknown): Entered => {
  const [head, part] = key.split(".");
  return (part ? { ...e, [head]: { ...((e as Record<string, object>)[head] ?? {}), [part]: v } } : { ...e, [key]: v }) as Entered;
};
/** Every row of a type filled, and a goods line where its form has them. */
function complete(type: DocType, payment?: Payment, seller = false): Entered {
  let e: Entered = { lines: [{ desc: { en: "LED panels" }, hs: "9405420039", qty: 1, unit: "pcs", unitPrice: 1, value: 1, netKg: 1, grossKg: 2, packages: 1, origin: "CN" }] };
  // (a row's need may turn on another's value: filled in the form's order, then again)
  for (let pass = 0; pass < 2; pass++) for (const r of docFields(type)) {
    const c = { type, value: e, payment, seller };
    if (valueAt(e, r.key) !== undefined && valueAt(e, r.key) !== "") continue;
    const v = filled(r, c);
    e = r.put && typeof v === "string" ? { ...e, ...r.put(v, e) } : set(e, r.key, v);
    // (a place picked from the list carries its code)
    if (r.widget === "port") e = set(e, `${r.key}Code`, "CNSHA");
  }
  return e;
}

describe("each document type's one table", () => {
  it("the reader reads exactly the rows the table reads, each a field it knows", () => {
    for (const t of TYPES) expect(scalarsOf(t), t).toEqual(readsOf(t));
  });

  it("what the rules reader looks for on a kind of document, some type of that kind reads", () => {
    for (const [kind, fields] of Object.entries(SCALARS)) {
      const read = new Set(TYPES.filter((t) => (entryKind(t) ?? "paper") === kind).flatMap(readsOf));
      expect(fields.filter((f) => !read.has(f)), kind).toEqual([]);
    }
  });

  // what Sila reads and its form doesn't show would stand unseen over what the sender confirmed (manual run 29)
  it("every row is on its form, or confirmed where its sender confirms it, or kept beside the goods lines", () => {
    for (const t of TYPES) for (const r of docFields(t)) {
      if (r.confirmed || r.kept || !r.show) { expect(r.confirmed || r.kept || shows({ type: t, value: {} }, r), `${t}.${r.key}`).toBeTruthy(); continue; }
      // (one shown only so: shown for some file, payment and fields of its own)
      // (a file of medicines: the invoice names their maker, 61-FZ; 3004 10 000 1 is on the Ministry of Health's list)
      // (and by rail in transit to a station inland: the transit declaration's number, DT-12; by road to a post inland under
      // a TIR carnet: the office of entry on its voucher, R2-84)
      const files = (["sea", "air", "land"] as const).flatMap((mode) => PAYMENTS.map((payment) => ({ mode, payment, bulk: true, incoterm: "DAP Moscow", checklist: [], lines: [{ hs: "3004100001" }] } as unknown as Shipment)))
        .concat([{ mode: "rail", post: "moscow_rail", transit: true, incoterm: "DAP Moscow", checklist: [], lines: [] } as unknown as Shipment,
          { mode: "land", post: "lvovsky", transit: true, incoterm: "DAP Moscow", checklist: [], lines: [] } as unknown as Shipment,
          // (and a port whose region has posts of actual control: the warehouse report's post, В-20)
          { mode: "sea", post: "spb", incoterm: "CIF Saint Petersburg", checklist: [], lines: [] } as unknown as Shipment]);
      const values: Entered[] = [{}, complete(t), { ...complete(t), basis: "lab" } as Entered, { ...complete(t), amendment: "1" }];
      const st = { orgs: {}, docs: {} };
      const shown = files.some((s) => values.some((value) => shows({ type: t, value, s, st, payment: s.payment }, r)));
      expect(shown, `${t}.${r.key}: shown on no form`).toBe(true);
    }
  });

  it("a row signing needs is marked while it is empty and refused with what its sender is told, its number first", () => {
    for (const t of TYPES) for (const payment of PAYMENTS) for (const seller of [false, true]) {
      const full = complete(t, payment, seller);
      expect(entryProblem(t, full, tx, [], seller, payment), `${t} ${payment ?? ""} filled`).toBeNull();
      for (const r of docFields(t)) {
        // (emptied as its own form empties it: a consignee unpicked, a number at none, a list with nothing in it)
        const value = set(full, r.key, r.empty ? undefined : r.widget === "number" ? 0 : r.widget === "list" || r.widget === "calls" ? [] : "");
        const say = r.need?.({ type: t, value, payment, seller });
        if (!say) continue;
        expect(stillNeeded({ type: t, value, payment, seller }).map((x) => x.key), `${t}.${r.key}`).toContain(r.key);
        expect(entryMissing(t, value, [], payment), `${t}.${r.key} marked`).toContain(r.key);
        expect(entryProblem(t, value, tx, [], seller, payment), `${t}.${r.key} refused`).toBe(say.en);
      }
    }
  });

  it("an extract's ОГРН is taken by its check digit: the extract's own number read into it is refused (RA2 file 6)", () => {
    const needs = (number: string) => stillNeeded({ type: "CR", value: { number } as Entered }).some((x) => x.key === "number");
    expect(needs("ЮЭ9965-26-46002010")).toBe(true);
    expect(needs("1027700132196")).toBe(true);
    expect(needs("1027700132195")).toBe(false);
  });

  // a bill's originals issued: read on the bills issued in a set of originals, and confirmed in the sending step for the
  // same ones (submit.tsx, actions.ts read issuesOriginals). Before 18 November the reader read them on the paper and
  // house bills, the sending step asked them on the paper bill alone, and the action kept them on the paper and
  // multimodal bills
  it("every field the checks hold a file's reading against (HELD) is a row some type's table reads, from the reader's own fields", () => {
    for (const k of Object.keys(HELD)) expect(TYPES.some((t) => readsOf(t).includes(k)), k).toBe(true);
  });

  it("a bill's originals are read on exactly the bills issued in originals", () => {
    for (const t of TYPES) expect(readsOf(t).includes("originals"), t).toBe(issuesOriginals(t));
    expect(TYPES.filter((t) => issuesOriginals(t))).toEqual(expect.arrayContaining(["BL", "FBL"]));
  });

  // what a rule reads off a document its form never asked stands unseen, or never at all: a bill of exchange's sum, the
  // amount a collection asks (bank.ts dueFrom, askVsInvoice), was asked by no form (manual run E6, F12)
  it("a document's amount the rules read is a row its form shows, needs and its reader reads", () => {
    expect(Object.keys(STATES_AMOUNT)).toContain("BOE");
    for (const t of Object.keys(STATES_AMOUNT) as DocType[]) for (const k of ["currency", "total"]) {
      const r = docFields(t).find((x) => x.key === k);
      expect(shows({ type: t, value: {} }, r), `${t}.${k} shown`).toBe(true);
      expect(r?.need?.({ type: t, value: {} }), `${t}.${k} needed`).toEqual(STATES_AMOUNT[t]);
      expect(readsOf(t), t).toContain(k);
    }
    // an invoice's total, which its lines are checked against, the same
    expect(shownRows({ type: "INV", value: {} }).some((r) => r.key === "total")).toBe(true);
    expect(readsOf("INV")).toContain("total");
  });
});
