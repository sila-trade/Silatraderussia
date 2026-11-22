import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { agentOf, agentRoleOf, houseBillExpected, isOpen, underHouseBill } from "@core/engine";
import { roleOn } from "@core/parties-card";
import { stepDetail } from "@core/process";
import { readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";
import { declarationCard } from "@core/declaration-card";
import { originalsCardWords } from "@core/link-words";
import { planFor } from "@core/plan";
import { tariffQty, tariffUnitWord } from "@core/filing";
import { overviewWords } from "@core/file-words";
import { lineOf } from "@core/tariff";
import { ENTRY_UI } from "@core/entry-ui";
import { BORDER_OF_ENTRY, agentFieldFor, forwarderArrangesWords, modeTerms, OTHER_MODES_WORDS, orderIssuerField } from "@core/mode-words";
import { sheetWords } from "@core/sheet-words";
import { releasePlan, viewFor } from "@core/view";
import { isLicensed, titleOf } from "@core/roles";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Person, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The by-hand run on Test after batch AI, run I (10 Nov, SF-26-01233: coffee and tea makers by sea from Ningbo, FOB, open
// account; the forwarder sends the bill of lading and its freight invoice from a link, the file goes to Kuwait Bay's
// broker). What the screens did wrongly, held here.

const AT = "2026-11-10T09:00:00.000Z";
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

const person = (x: Partial<Person>) => ({ id: "p", org: "o", name: { en: "Bader", ar: "بدر" }, role: { en: "", ar: "" }, email: "", ...x }) as Person;

describe("run I", () => {
  it("a person's title line says each thing once: never \"Licensed customs broker · Admin · Licensed broker\"", () => {
    const bader = person({ role: { en: "Licensed customs broker", ar: "مخلّص جمركي مرخّص" }, admin: true, licence: "CB-2291" });
    expect(titleOf("broker", bader)).toEqual({ en: "Licensed customs broker · Admin", ar: "مخلّص جمركي مرخّص · مسؤول" });
    // (an access the title doesn't already say stays, and a plain repeat goes as before)
    expect(titleOf("broker", person({ role: { en: "Declarations", ar: "البيانات" }, licence: "CB-1" })).en).toBe("Declarations · Licensed broker");
    expect(titleOf("trade", person({ role: { en: "Admin", ar: "مسؤول" }, admin: true })).en).toBe("Admin");
  });

  it("a licensed broker's sheet says once what is still to come to it, and never \"you can sign it now\" while that holds the signing", () => {
    const s = st.shipments.find((x) => x.mode === "sea" && !!x.broker && x.declaration.state === "not_ready" && x.checklist.some((i) => i.type === "DO" && isOpen(i))
      && Object.values(st.people).some((p) => p.org === x.broker && isLicensed(p)))!;
    const who = Object.values(st.people).find((p) => p.org === s.broker && isLicensed(p))!;
    // (everything in and checked; the invoice with the importer, still to send on to the broker)
    s.checklist = s.checklist.map((i) => (i.type === "DO" ? i : { ...i, state: "checked", reason: undefined, doc: undefined, held: i.type === "INV" ? true : undefined }));
    const card = declarationCard(st, s, { org: s.broker!, person: who.id });
    expect(card.open?.reasons.map((x) => x.en)).toContainEqual(expect.stringMatching(/^The commercial invoice is in, with .+ to send to you$/));
    expect(card.open?.sub.en).toMatch(/^Signing waits for these\./);
    // (the signing step names what else holds it, the delivery order, and not the invoice again)
    expect(card.sign?.held.map((x) => x.en)).toEqual([expect.stringMatching(/^The delivery order isn't in yet/)]);
    expect(card.status?.en).toBe("Not ready to sign yet");
    // (with the invoice sent on, only the delivery order holds it)
    s.checklist = s.checklist.map((i) => ({ ...i, held: undefined }));
    const after = declarationCard(st, s, { org: s.broker!, person: who.id });
    expect(after.open).toBeUndefined();
    expect(after.status?.en).toBe("Approve and sign once the delivery order is in");
  });

  it("under a forwarder's house bill the supplier hands the originals for the forwarder's agent, and surrenders them at the forwarder's office", () => {
    const imp = { org: "gulf", person: "p-fatima" }, sup = { org: "ningbo", person: "p-chen" };
    const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", forwarder: "wafra", currency: "USD", incoterm: "FOB Ningbo",
      codes: ["940320909999"], share: true, broker: "mirqab", payment: "open", billKind: "paper" } as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    const file = () => st.shipments.find((x) => x.id === id)!;
    const item = (t: string) => file().checklist.find((x) => x.type === t)!;
    const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
    const lines = [{ desc: { en: "Metal shelving", ar: "رفوف معدنية" }, hs: "940320909999", qty: 500, unit: "pcs", unitPrice: 30, value: 15000, netKg: 2000, grossKg: 2400, packages: 50, origin: "CN" }];
    const send = (a: { org: string; person: string }, t: string, e: Record<string, unknown>, dates?: { etd?: string; eta: string }) =>
      FORM.submitDocument(st, a, id, item(t).key, pdf(`${id}-${t}`), "member", dates ? { dates } as never : undefined, e as never);
    if (item("PROFORMA")) send(sup, "PROFORMA", { number: "PI-1", date: "2026-11-08", currency: "USD", incoterm: "FOB", total: 15000, lines });
    send(sup, "INV", { number: "INV-1", date: "2026-11-09", currency: "USD", incoterm: "FOB", total: 15000, lines });
    if (item("PL")) send(sup, "PL", { number: "PL-1", date: "2026-11-09", lines });
    send(actor(item("BL").owner), "BL", { number: "HBL-1", date: "2026-11-10", vessel: "PEARL RIVER STAR", voyage: "2648W", container: "SFLU4812330", packages: 50, grossKg: 2400, pol: "Ningbo", polCode: "CNNGB", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: "gulf", originals: 3 }, { etd: "2026-11-10", eta: "2026-12-03" });
    expect(underHouseBill(st, file())).toBe(true);
    // (its agent at the port not named yet, as the forwarder's bill on Test left it)
    file().agent = undefined;
    // (the parties list the agent by the role the bill gives it: the forwarder's, never "Shipping agent"; run J)
    expect(agentRoleOf(st, file()).en).toBe("Forwarder's agent");
    expect(roleOn(st, { ...file(), agent: "x-agent" }, "x-agent").ar).toBe("وكيل الشحن في ميناء الوصول");
    const v = viewFor(st, "ningbo"), s = v.shipments.find((x) => x.id === id)!;
    const me = { ws: "trade", org: v.orgs.ningbo, person: v.people["p-chen"], actor: sup, admin: true, licensed: false, st: v } as unknown as Parameters<typeof planFor>[1];
    const step = planFor(s, me, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
    expect(String(step.title)).toMatch(/^Send the originals to /);
    expect(String(step.body)).toContain("by courier: the forwarder's agent at the port issues the delivery order against one of them");
    // (and the step list's "what happens" says the same agent: never "the shipping agent" under a house bill; D388)
    expect(stepDetail(file(), "arrival", agentOf(st, file())).en).toMatch(/^When the goods arrive, the forwarder's agent at the port issues the delivery order/);
    expect(stepDetail(file(), "arrival", agentOf(st, file())).ar).toContain("وكيل الشحن في ميناء الوصول");
    // (once the goods are in, the broker collects the delivery order from that agent: never "from the carrier's agent")
    if (file().awaitingBroker) COMMANDS.acceptShipment(st, { org: "mirqab", person: "p-khalid" }, id);
    // (the supplier couriers the original bills, and the importer has them: one is handed in for the order)
    COMMANDS.sendOriginals(st, sup, id, "DHL Express", "1234567890");
    COMMANDS.receiveBills(st, imp, id);
    // (the order with the broker to collect, its agent not on the file, as on Test)
    const f = file(); f.eta = "2026-11-09T09:00:00.000Z"; f.checklist = f.checklist.map((x) => (x.type === "DO" ? { ...x, owner: "mirqab" } : { ...x, state: "checked" }));
    const rp = releasePlan(st, f)!; COMMANDS.releaseDocuments(st, imp, id, rp.to, rp.docs, rp.plan);
    const bv = viewFor(st, "mirqab"), bs = bv.shipments.find((x) => x.id === id)!, bp = Object.values(bv.people).find((x) => x.org === "mirqab" && !x.left)!;
    const bme = { ws: "broker", org: bv.orgs.mirqab, person: bp, actor: { org: "mirqab", person: bp.id }, admin: true, licensed: true, st: bv } as unknown as Parameters<typeof planFor>[1];
    const bstep = planFor(bs, bme, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
    expect(String(bstep.title)).toBe("Add the delivery order from the forwarder's agent at the port");
    expect(String(bstep.body)).toMatch(/^The forwarder's agent at the port gives it once the goods have arrived\./);
    // (the broker adds the order; one issued for another file is sent back, and the corrected one's number is the file's,
    // never the first one in the key facts)
    const doKey = file().checklist.find((x) => x.type === "DO")!.key;
    FORM.submitDocument(st, { org: "mirqab", person: "p-khalid" }, id, doKey, pdf(`${id}-do-1`), "member", undefined, { number: "PRFL-DO-26-1232", date: "2026-11-10", issuingBody: "Severny Put Logistics" } as never);
    expect(file().refs.do).toBe("PRFL-DO-26-1232");
    file().checklist.find((x) => x.type === "DO")!.state = "needs_correction";
    FORM.submitDocument(st, { org: "mirqab", person: "p-khalid" }, id, doKey, pdf(`${id}-do-2`), "member", undefined, { number: "SFL-DO-26-1233", date: "2026-11-10", issuingBody: "Severny Put Logistics" } as never);
    expect(file().refs.do).toBe("SFL-DO-26-1233");
    // (released, the Arabic overview says the goods were: "أُفرج عن البضاعة", never "أُفرج عنها" under the declaration's row)
    file().declaration = { ...file().declaration, release: { on: "2026-11-10", at: AT, by: "p-fatima" } } as never;
    expect(overviewWords(st, file()).declaration?.ar).toBe("أُفرج عن البضاعة في 10 نوفمبر 2026");
    // (and the bill's "What it needs" says whom it is presented to)
    const sw = JSON.stringify(sheetWords(st, file(), file().checklist.find((x) => x.type === "BL")!, imp, Date.parse(AT)));
    expect(sw).toContain("presents it to the forwarder's agent at the port for the delivery order");
    expect(sw).not.toMatch(/shipping agent/);
    const w = originalsCardWords(st, file(), "ningbo") as { surrender?: { en: string }; releaseRef?: { en: string } };
    expect(w.surrender?.en).toBe("Or surrender them at the forwarder's office at origin.");
    expect(w.releaseRef?.en).toBe("Forwarder's release reference (optional)");
  });

  it("no screen or sentence names the unnamed agent by the mode alone: it is the one the file's bill makes it (agentOf)", () => {
    const root = join(__dirname, "../../web/src");
    const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });
    // (the vocabulary itself, the agent's name by role, and the step details that read it)
    const own = /\/(mode-words|catalog|process|engine)\.ts$/;
    // (nor a form's agent field by the mode alone: agentFieldFor, run J)
    const by = files(root).filter((p) => !own.test(p) && /\.(theAgent|agentField)\b|\bagentRole\(s\.mode\)/.test(readFileSync(p, "utf8")));
    expect(by.map((p) => p.slice(root.length + 1))).toEqual([]);
  });

  it("a road consignment note's border post is asked as the border post of entry, never as the CMR's place of delivery (manual run 27)", () => {
    expect(BORDER_OF_ENTRY.en).toBe("Border post of entry");
    expect(Object.values(ENTRY_UI).some((x) => /^Place of delivery$/.test(x.en))).toBe(false);
  });

  it("the importer's forwarder arranging the clearance collects a delivery order by sea and air only (manual run 27)", () => {
    expect(forwarderArrangesWords("land").en).not.toMatch(/delivery order/);
    expect(forwarderArrangesWords("land").ar).not.toMatch(/إذن التسليم/);
    for (const m of ["sea", "air"] as const) expect(forwarderArrangesWords(m).en).toMatch(/collects the delivery order/);
  });

  it("the delivery order form's \"Issued by\" speaks the file's mode, the forwarder's agent among them: never the airline on a sea file", () => {
    for (const m of ["sea", "air", "land"] as const) {
      const f = orderIssuerField(m);
      expect(f.en).not.toMatch(OTHER_MODES_WORDS[m]);
      expect(f.en).toMatch(/forwarder's agent/);
      expect(f.ar).toMatch(/وكيل الشحن بموجب/);
    }
    expect(orderIssuerField("sea").en).toBe("Issued by (the shipping agent, or the forwarder's agent under its house bill)");
  });

  it("a tariff quantity's unit agrees with its count: \"700 units\", never \"700 unit\"", () => {
    const line = { desc: { en: "Electric drip coffee makers", ar: "" }, hs: "851671000000", qty: 700, unit: "pcs", unitPrice: 14, value: 9800, netKg: 1890, grossKg: 2240, packages: 140, origin: "CN" } as never;
    const q = tariffQty(line)!;
    expect(q.unit.en).toBe("unit"); // (the tariff's own unit, the code the declaration data carries)
    expect(tariffUnitWord(q.qty, q.unit)).toEqual({ en: "units", ar: "وحدة" });
    expect(tariffUnitWord(1, q.unit).en).toBe("unit");
    expect(tariffUnitWord(12.5, { en: "litre", ar: "لتر" }).en).toBe("litres");
    expect(tariffUnitWord(1890, { en: "kg", ar: "الكيلوجرام" })).toEqual({ en: "kg", ar: "كغ" });
    expect(tariffUnitWord(3, { en: "pairs", ar: "وحدتين" }).ar).toBe("زوج");
    expect(lineOf("851671000000")?.unit.en).toBe("unit");
  });

  it("run J: the forwarder sending its own air waybill is asked for its own agent at the airport, not the airline's", () => {
    const imp = { org: "gulf", person: "p-fatima" }, sup = { org: "ningbo", person: "p-chen" };
    const id = COMMANDS.createShipment(st, imp, { mode: "air", country: "CN", post: "airport", exporter: "ningbo", forwarder: "wafra", currency: "USD", incoterm: "FCA Ningbo",
      codes: ["691110009999"], share: true, broker: "mirqab", payment: "open" } as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    const s = st.shipments.find((x) => x.id === id)!;
    expect(s.checklist.find((x) => x.type === "AWB")?.owner).toBe("wafra");
    expect(underHouseBill(st, s)).toBe(false);
    expect(houseBillExpected(st, s)).toBe(true);
    expect(agentFieldFor(s.mode, houseBillExpected(st, s)).en).toBe("The forwarder's agent at the arrival airport (issues the delivery order)");
    // (the line's own bill, no forwarder: the carrier's agent, as before)
    expect(agentFieldFor("air", false)).toEqual(modeTerms("air").agentField);
    // (and the agent it names with its waybill is told it is the forwarder's agent: never "the airline's cargo agent"; a
    // forwarder abroad, as Shenzhen Fastlink on Test, has no agent on the file until its waybill names one)
    s.agent = undefined;
    expect(agentOf(st, s).en).toBe("the forwarder's agent at the airport");
    const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
    const lines = [{ desc: { en: "Porcelain dinnerware sets", ar: "أطقم مائدة من الخزف" }, hs: "691110009999", qty: 400, unit: "sets", unitPrice: 16, value: 6400, netKg: 760, grossKg: 860, packages: 40, origin: "CN" }];
    const item = (t: string) => st.shipments.find((x) => x.id === id)!.checklist.find((x) => x.type === t);
    if (item("PROFORMA")) FORM.submitDocument(st, sup, id, item("PROFORMA")!.key, pdf(`${id}-pi`), "member", undefined, { number: "PI-J", date: "2026-11-10", currency: "USD", incoterm: "FCA", total: 6400, lines } as never);
    FORM.submitDocument(st, sup, id, item("INV")!.key, pdf(`${id}-inv`), "member", undefined, { number: "INV-J", date: "2026-11-10", currency: "USD", incoterm: "FCA", total: 6400, lines } as never);
    const fwd = { org: "wafra", person: Object.values(st.people).find((p) => p.org === "wafra" && !p.left)!.id };
    FORM.submitDocument(st, fwd, id, item("AWB")!.key, pdf(`${id}-awb`), "member", { dates: { etd: "2026-11-10", eta: "2026-11-12" }, agent: { name: "Fastlink Kuwait Air Cargo", email: "do@fastlink-kw.example", country: "KW" } } as never,
      { number: "HAWB-J", date: "2026-11-10", packages: 40, grossKg: 860 } as never);
    const ag = st.shipments.find((x) => x.id === id)!.agent!;
    const told = JSON.stringify([...st.notices.filter((n) => n.org === ag), ...st.mails.filter((m) => m.to === ag)]);
    expect(told).toContain("names you as the forwarder's agent at the airport");
    expect(told).not.toContain("airline's cargo agent");
  });
});
