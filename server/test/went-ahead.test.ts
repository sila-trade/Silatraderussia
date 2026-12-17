import fs from "node:fs";
import path from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { partyFilePage } from "@core/file-page";
import { ownFilePage } from "@core/own-page";
import { pageWords, type PageBlock } from "@core/page";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { WENT_AHEAD, wentKind } from "@core/went-ahead";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { FORM } from "./form";
import { withProducts } from "./products";

// A step taken while something was still open is kept on the file (docs/adr/0018), and every kind of it is in one table
// (went-ahead.ts WENT_AHEAD): its name, who reads it, and the block each party's page lists it in. Before 18 November
// eleven of the twelve kinds were kept and said only in the file's history, and what was kept was what the one taking
// the step had been told ("You haven't confirmed the payment reached you yet"), read so by the importer (manual run E6,
// D877). These hold the table to the actions that record, and every page to the table.

const CORE = path.resolve(__dirname, "../../web/src/lib/sila");
const src = (f: string) => fs.readFileSync(path.join(CORE, f), "utf8");

/** Each call of `fn` in a source, its arguments as written (top level only; strings, templates, comments kept apart). */
function callsOf(text: string, fn: string): string[][] {
  const out: string[][] = [];
  const re = new RegExp(`(?<![\\w.$])${fn}\\(`, "g");
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const args: string[] = [], stack: string[] = [];
    let i = m.index + m[0].length, depth = 1, cur = "";
    const inCode = () => !stack.length || stack[stack.length - 1] === "{" || stack[stack.length - 1] === "${";
    while (i < text.length) {
      const c = text[i], top = stack[stack.length - 1];
      if (top === "\"" || top === "'") { cur += c; if (c === "\\") cur += text[++i]; else if (c === top) stack.pop(); i++; continue; }
      if (top === "`") {
        cur += c;
        if (c === "\\") cur += text[++i];
        else if (c === "`") stack.pop();
        else if (c === "$" && text[i + 1] === "{") { cur += "{"; i++; stack.push("${"); }
        i++; continue;
      }
      if (inCode() && c === "/" && text[i + 1] === "/") { while (i < text.length && text[i] !== "\n") i++; continue; }
      if (inCode() && c === "/" && text[i + 1] === "*") { i = text.indexOf("*/", i) + 2; continue; }
      if (c === "\"" || c === "'" || c === "`") { stack.push(c); cur += c; i++; continue; }
      if (c === "{") { stack.push("{"); cur += c; i++; continue; }
      if (c === "}") { stack.pop(); cur += c; i++; continue; }
      if (c === "(" || c === "[") { depth++; cur += c; i++; continue; }
      if (c === ")" || c === "]") { depth--; if (depth === 0) break; cur += c; i++; continue; }
      if (c === "," && depth === 1 && !stack.length) { args.push(cur.trim()); cur = ""; i++; continue; }
      cur += c; i++;
    }
    if (cur.trim()) args.push(cur.trim());
    out.push(args);
  }
  return out;
}

/** The steps the actions record as taken past something open: their kinds as the table keys them. */
const recorded = () => callsOf(src("actions.ts"), "goneAhead").filter((a) => a[0] === "st" && /^["`]/.test(a[3] ?? "")).map((a) => {
  const step = a[3];
  return step.startsWith("`") ? step.slice(1, step.indexOf("${")).replace(/:$/, "") : step.slice(1, -1);
});

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.charCodeAt(0).toString(16).padStart(2, "0").repeat(32) });
const open = () => COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
  codes: ["1006302100"], share: true, broker: "tpartner", payment: "lc", billKind: "swb",
})) as string;
/** what a party's pages for the file say, in English, as the walks read them */
const said = (org: string, id: string, a: { org: string; person: string }) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!;
  const pages: PageBlock[][] = org === s.importer || org === s.broker ? Object.values(ownFilePage(v, s, org, a, undefined, undefined, org === s.broker ? "broker" : "trade")) : [partyFilePage(v, s, org, a)];
  const block = pages.flat().find((b) => b.id === "steps taken with something open" && b.shown);
  return { words: pageWords(pages.flat(), "").map((w) => w.words.en).join("\n"), headings: block?.rows?.map((r) => r.heading.en) ?? [], events: s.events.map((e) => e.action.en) };
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false }); st = seed(AT); });

describe("a step taken with something still open", () => {
  it("is of a kind the table lists, and every kind it lists is one the actions record", () => {
    const kinds = recorded();
    expect(kinds.length).toBeGreaterThan(10);
    for (const k of kinds) expect(wentKind(k), `goneAhead(…, "${k}") has no entry in went-ahead.ts WENT_AHEAD`).toBeDefined();
    expect(Object.keys(WENT_AHEAD).sort()).toEqual([...new Set(kinds)].sort());
  });

  it("keeps what was open said of the parties by name, never to the one who took the step", () => {
    // (a flag whose words speak to the one taking the step carries its record: refuse.ts flag's third value)
    const second = /\b(you|your|you're|yours)\b/i;
    const missing = ["procedure.ts", "actions.ts"].flatMap((f) => callsOf(src(f), "flag").filter((a) => a.length < 3 && second.test(a[1] ?? "")).map((a) => `${f}: flag(${a[0]}, …)`));
    expect(missing).toEqual([]);
  });

  it("is listed, with what was open, on the page of each party that reads it, and said in its history in the same words", () => {
    const id = open();
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1" });
    // the supplier sends its invoice before the credit is in: its call, kept with the banks' steps
    FORM.submitDocument(st, supplier, id, item(id, "INV").key, pdf("inv"), "link", undefined, { number: "INV-1" });
    const w = file(id).wentAhead!.find((x) => x.step === "credit:early")!;
    expect(w).toMatchObject({ type: "INV", open: [{ code: "before_credit", reason: { en: "The letter of credit isn't in yet" } }] });
    for (const [org, a] of [["gorizont", imp], ["ningbo", supplier]] as const) {
      const p = said(org, id, a);
      expect(p.headings, org).toContain("Commercial invoice sent");
      expect(p.words, org).toContain("The letter of credit isn't in yet");
      expect(p.events.join("\n"), org).toContain("Went ahead with this still open: The letter of credit isn't in yet");
      expect(p.events.join("\n"), org).not.toMatch(/still open: .*\byou/i);
    }
    // (the broker reads nothing of the credit: view.ts)
    expect(said("tpartner", id, broker).headings).not.toContain("Commercial invoice sent");
    // nor does any party outside the sale and its banks read the credit's own documents sent with something open: the
    // forwarder read "Letter of credit sent" on its link (by-hand review, 29 November)
    file(id).forwarder = "severput";
    file(id).wentAhead!.push({ step: "submit:LC", at: AT, org: "severny", by: "p-bank", type: "LC", open: [{ code: "no_proforma", reason: { en: "The proforma invoice isn't in yet", ru: "" } }] });
    expect(said("gorizont", id, imp).headings).toContain("Letter of credit sent");
    for (const [org, a] of [["tpartner", broker], ["severput", { org: "severput", person: "p-x" }]] as const) expect(said(org, id, a).headings, org).not.toContain("Letter of credit sent");
    // the same step past the same things, taken again (a corrected version sent): listed once, the latest (by-hand
    // review of the meat shipment: a certificate sent back twice read "sent" three times)
    file(id).wentAhead!.push({ ...file(id).wentAhead!.find((x) => x.step === "submit:LC")!, at: "2026-10-02T09:00:00.000Z" });
    expect(said("gorizont", id, imp).headings.filter((h) => h === "Letter of credit sent")).toHaveLength(1);
  });

  it("comes off the pages once what was open came in; the history keeps it as it was taken", () => {
    // (by hand, meat shipment: the import permit in and checked, the steps taken before it still read "isn't in yet")
    const id = open();
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1" });
    FORM.submitDocument(st, supplier, id, item(id, "INV").key, pdf("inv"), "link", undefined, { number: "INV-1" });
    expect(said("gorizont", id, imp).headings).toContain("Commercial invoice sent");
    COMMANDS.shareWithBank(st, imp, id, "severny", [], [item(id, "LC").key]);
    const bank = file(id).bank!, desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc"), "link", undefined, { number: "ILC-26-9", currency: "USD", total: 30000, latestShipment: "2027-03-31", validUntil: "2027-04-30" });
    expect(file(id).wentAhead!.find((x) => x.step === "credit:early")!.settled).toBeDefined();
    expect(said("gorizont", id, imp).headings).not.toContain("Commercial invoice sent");
    expect(said("gorizont", id, imp).events.join("\n")).toContain("Went ahead with this still open: The letter of credit isn't in yet");
  });

  it("the declaration prepared with something open is the importer's side's: never the supplier's", () => {
    const id = open();
    COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    COMMANDS.acceptShipment(st, broker, id);
    COMMANDS.prepareDeclaration(st, broker, id);
    expect(file(id).wentAhead?.some((x) => x.step === "prepare")).toBe(true);
    expect(said("tpartner", id, broker).headings).toContain("Declaration prepared");
    expect(said("gorizont", id, imp).headings).toContain("Declaration prepared");
    const s = viewFor(st, "ningbo").shipments.find((x) => x.id === id)!;
    expect(s.wentAhead?.some((x) => x.step === "prepare") ?? false).toBe(false);
    expect(s.events.some((e) => /still open/.test(e.action.en))).toBe(false);
    expect(said("ningbo", id, supplier).headings).not.toContain("Declaration prepared");
  });
});
