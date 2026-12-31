import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { hasAgent } from "@core/catalog";
import { FORM } from "./form";
import { agentOf, agentRoleOf, houseBillExpected, isOpen, underHouseBill } from "@core/engine";
import { stepDetail } from "@core/process";
import { readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";
import { declarationCard } from "@core/declaration-card";
import { originalsCardWords } from "@core/link-words";
import { planFor } from "@core/plan";
import { tariffQty, tariffUnitWord } from "@core/filing";
import { OKEI } from "@core/units";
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
import { withProducts } from "./products";

// The by-hand run on Test after batch AI, run I (10 Nov, SF-26-01233: coffee and tea makers by sea from Ningbo, FOB, open
// account; the forwarder sends the bill of lading and its freight invoice from a link, the file goes to the Gulf of Finland's
// broker). What the screens did wrongly, held here.

const AT = "2026-11-10T09:00:00.000Z";
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

const person = (x: Partial<Person>) => ({ id: "p", org: "o", name: { en: "Boris" }, role: { en: "" }, email: "", ...x }) as Person;

describe("run I", () => {
  it("a person's title line says each thing once: never \"Customs declarations authorised signatory · Admin · Authorised signatory\"", () => {
    const smirnov = person({ role: { en: "Customs declarations authorised signatory" }, admin: true, licence: "CB-2291" });
    expect(titleOf("broker", smirnov)).toEqual({ en: "Customs declarations authorised signatory · Admin" });
    // (an access the title doesn't already say stays, and a plain repeat goes as before)
    expect(titleOf("broker", person({ role: { en: "Declarations" }, licence: "CB-1" })).en).toBe("Declarations · Authorised signatory");
    expect(titleOf("trade", person({ role: { en: "Admin" }, admin: true })).en).toBe("Admin");
  });

  it("an authorised signatory's sheet says once what is still to come to it, and never \"you can sign it now\" while that holds the signing", () => {
    const s = st.shipments.find((x) => x.mode === "sea" && !!x.broker && x.declaration.state === "not_ready" && x.checklist.some((i) => i.type === "DO" && isOpen(i))
      && Object.values(st.people).some((p) => p.org === x.broker && isLicensed(p)))!;
    const who = Object.values(st.people).find((p) => p.org === s.broker && isLicensed(p))!;
    // (everything in and checked; the invoice with the importer, still to send on to the broker)
    s.checklist = s.checklist.map((i) => (i.type === "DO" ? i : { ...i, state: "checked", reason: undefined, doc: undefined, held: i.type === "INV" ? true : undefined }));
    const card = declarationCard(st, s, { org: s.broker!, person: who.id });
    expect(card.open?.reasons.map((x) => x.en)).toContainEqual(expect.stringMatching(/^The commercial invoice is in, with .+ to send to you$/));
    expect(card.open?.sub.en).toMatch(/^Approval waits for these\./);
    // (the signing step names nothing else holding it, not the invoice again: the delivery order never holds it, ТК ЕАЭС
    // ст. 104, 114)
    expect(card.sign?.held.map((x) => x.en)).toEqual([]);
    expect(card.status?.en).toBe("Not ready to approve yet");
    // (with the invoice sent on, only the delivery order holds it)
    s.checklist = s.checklist.map((i) => ({ ...i, held: undefined }));
    const after = declarationCard(st, s, { org: s.broker!, person: who.id });
    expect(after.open).toBeUndefined();
    expect(after.status?.en).not.toMatch(/delivery order/);
  });

  it("under a forwarder's house bill the supplier hands the originals for the forwarder's agent, and surrenders them at the forwarder's office", () => {
    const imp = { org: "gorizont", person: "p-sokolova" }, sup = { org: "ningbo", person: "p-chen" };
    const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", forwarder: "severput", currency: "USD", incoterm: "FOB Ningbo",
      codes: ["9403208009"], share: true, broker: "tpartner", payment: "open", billKind: "paper" }) as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    const file = () => st.shipments.find((x) => x.id === id)!;
    const item = (t: string) => file().checklist.find((x) => x.type === t)!;
    const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
    const lines = [{ desc: { en: "Metal shelving" }, hs: "9403208009", qty: 500, unit: "pcs", unitPrice: 30, value: 15000, netKg: 2000, grossKg: 2400, packages: 50, origin: "CN" }];
    const send = (a: { org: string; person: string }, t: string, e: Record<string, unknown>, dates?: { etd?: string; eta: string }) =>
      FORM.submitDocument(st, a, id, item(t).key, pdf(`${id}-${t}`), "member", dates ? { dates } as never : undefined, e as never);
    if (item("PROFORMA")) send(sup, "PROFORMA", { number: "PI-1", date: "2026-11-08", currency: "USD", incoterm: "FOB", total: 15000, lines });
    send(sup, "INV", { number: "INV-1", date: "2026-11-09", currency: "USD", incoterm: "FOB", total: 15000, lines });
    if (item("PL")) send(sup, "PL", { number: "PL-1", date: "2026-11-09", lines });
    send(actor(item("BL").owner), "BL", { number: "HBL-1", date: "2026-11-10", vessel: "PEARL RIVER STAR", voyage: "2648W", container: "SFLU4812330", packages: 50, grossKg: 2400, pol: "Ningbo", polCode: "CNNGB", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: "gorizont", originals: 3 }, { etd: "2026-11-10", eta: "2026-12-03" });
    expect(underHouseBill(st, file())).toBe(true);
    // (its agent at the port not named yet, as the forwarder's bill on Test left it)
    file().agent = undefined;
    // (the parties list the agent by the role the bill gives it: the forwarder's, never "Shipping agent"; run J)
    expect(agentRoleOf(st, file()).en).toBe("Forwarder's agent");
    const v = viewFor(st, "ningbo"), s = v.shipments.find((x) => x.id === id)!;
    const me = { ws: "trade", org: v.orgs.ningbo, person: v.people["p-chen"], actor: sup, admin: true, licensed: false, st: v } as unknown as Parameters<typeof planFor>[1];
    const step = planFor(s, me, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
    expect(String(step.title)).toMatch(/^Send the originals to /);
    expect(String(step.body)).toContain("by courier: the forwarder's agent at the port issues the delivery order against one of them");
    // (and the step list's "what happens" says the same agent: never "the shipping agent" under a house bill; D388)
    expect(stepDetail(file(), "arrival", agentOf(st, file())).en).toMatch(/^When the goods arrive, the forwarder's agent at the port issues the delivery order/);
    // (once the goods are in, the broker collects the delivery order from that agent: never "from the carrier's agent")
    if (file().awaitingBroker) COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
    // (the supplier couriers the original bills, and the importer has them: one is handed in for the order)
    COMMANDS.sendOriginals(st, sup, id, "DHL Express", "1234567890");
    COMMANDS.receiveBills(st, imp, id);
    // (the order with the broker to collect, its agent not on the file, as on Test)
    // (each other row checked with its document filed, as a checked row has one)
    const f = file(); f.eta = "2026-11-09T09:00:00.000Z"; f.checklist = f.checklist.map((x) => (x.type === "DO" ? { ...x, owner: "tpartner" } : { ...x, state: "checked" }));
    for (const x of f.checklist) if (x.type !== "DO" && !x.doc) { const d = `DOC-${x.type}-${id}`; st.docs[d] = { id: d, type: x.type, number: `${x.type}-1`, shipment: id, issuer: x.owner, submittedBy: x.owner, at: AT } as never; x.doc = d; }
    const rp = releasePlan(st, f)!; COMMANDS.releaseDocuments(st, imp, id, rp.to, rp.docs, rp.plan);
    const bv = viewFor(st, "tpartner"), bs = bv.shipments.find((x) => x.id === id)!, bp = Object.values(bv.people).find((x) => x.org === "tpartner" && !x.left)!;
    const bme = { ws: "broker", org: bv.orgs.tpartner, person: bp, actor: { org: "tpartner", person: bp.id }, admin: true, licensed: true, st: bv } as unknown as Parameters<typeof planFor>[1];
    const bstep = planFor(bs, bme, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
    // (the declaration comes first: it doesn't wait for the order, ТК ЕАЭС ст. 104, 114)
    expect(String(bstep.title)).not.toMatch(/delivery order/);
    // (the broker adds the order; one issued for another file is sent back, and the corrected one's number is the file's,
    // never the first one in the key facts)
    const doKey = file().checklist.find((x) => x.type === "DO")!.key;
    FORM.submitDocument(st, { org: "tpartner", person: "p-orlov" }, id, doKey, pdf(`${id}-do-1`), "member", undefined, { number: "PRFL-DO-26-1232", date: "2026-11-10", issuingBody: "Severny Put Logistics" } as never);
    expect(file().refs.do).toBe("PRFL-DO-26-1232");
    file().checklist.find((x) => x.type === "DO")!.state = "needs_correction";
    FORM.submitDocument(st, { org: "tpartner", person: "p-orlov" }, id, doKey, pdf(`${id}-do-2`), "member", undefined, { number: "SFL-DO-26-1233", date: "2026-11-10", issuingBody: "Severny Put Logistics" } as never);
    expect(file().refs.do).toBe("SFL-DO-26-1233");
    // (released, the Arabic overview says the goods were: "أُفرج عن البضاعة", never "أُفرج عنها" under the declaration's row)
    file().declaration = { ...file().declaration, release: { on: "2026-11-10", at: AT, by: "p-sokolova" } } as never;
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

  it("the importer's forwarder arranging the clearance collects a delivery order by sea only (manual run 27, RA-149)", () => {
    // (a delivery order by sea only: by air the terminal releases the goods; RA-149)
    for (const m of ["land", "rail", "air"] as const) expect(forwarderArrangesWords(m).en).not.toMatch(/delivery order/);
    expect(forwarderArrangesWords("sea").en).toMatch(/collects the delivery order/);
  });

  it("the delivery order form's \"Issued by\" speaks the file's mode, the forwarder's agent among them: never the airline on a sea file", () => {
    for (const m of ["sea", "air", "land"] as const) {
      const f = orderIssuerField(m);
      expect(f.en).not.toMatch(OTHER_MODES_WORDS[m]);
      expect(f.en).toMatch(/forwarder's agent/);
    }
    expect(orderIssuerField("sea").en).toBe("Issued by (the shipping agent, or the forwarder's agent under its house bill)");
  });

  it("a tariff quantity's unit agrees with its count: \"700 units\", never \"700 unit\"", () => {
    const line = { desc: { en: "Electric drip coffee makers" }, hs: "8516710000", qty: 700, unit: "pcs", unitPrice: 14, value: 9800, netKg: 1890, grossKg: 2240, packages: 140, origin: "CN" } as never;
    const q = tariffQty(line)!;
    expect(q.unit.en).toBe("unit"); // (the tariff's own unit, the code the declaration data carries)
    // (with its code in the classifier of units beside it, RF-08)
    expect(tariffUnitWord(q.qty, q.unit)).toEqual({ en: "units (796)" });
    expect(tariffUnitWord(1, q.unit).en).toBe("unit (796)");
    expect(tariffUnitWord(12.5, { en: "litre" }).en).toBe("litres (112)");
    expect(tariffUnitWord(1890, { en: "kg" })).toEqual({ en: "kg (166)" });
    expect(tariffUnitWord(40, { en: "pairs", ru: "пар" })).toEqual({ en: "pairs (715)", ru: "пар (715)" });
    // each code is the classifier's, as Sila's law library holds it (Решение КТС № 378, прил. 15)
    const a15 = (JSON.parse(readFileSync(new URL("../../web/public/law/cu-378-2010.json", import.meta.url), "utf8")) as { provisions: { id: string; text: { ru: string } }[] }).provisions.find((x) => x.id === "A15")!.text.ru;
    for (const [unit, code] of Object.entries(OKEI)) expect(a15, unit).toMatch(new RegExp(`(^|[^0-9])${code} [0-9А-ЯЁ]`));
    expect(lineOf("8516710000")?.unit.en).toBe("unit");
  });

  // (moved to the sea, 29 November: by air there is no agent at arrival in Russia, the terminal hands the goods out on
  // customs' notice of their release)
  it("run J: the forwarder sending its own house bill is asked for its own agent at the port, not the line's", () => {
    const imp = { org: "gorizont", person: "p-sokolova" }, sup = { org: "ningbo", person: "p-chen" };
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", billKind: "swb", country: "CN", post: "spb", exporter: "ningbo", forwarder: "severput", currency: "USD", incoterm: "FOB Ningbo",
      codes: ["6911100000"], share: true, broker: "tpartner", payment: "open" }) as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    const s = st.shipments.find((x) => x.id === id)!;
    expect(s.checklist.find((x) => x.type === "BL")?.owner).toBe("severput");
    expect(houseBillExpected(st, s)).toBe(true);
    expect(agentFieldFor(s.mode, houseBillExpected(st, s)).en).toMatch(/^The forwarder's agent at the arrival port/);
    // (the line's own bill, no forwarder: the carrier's agent, as before)
    expect(agentFieldFor("sea", false)).toEqual(modeTerms("sea").agentField);
    // (and by air none at all: the terminal releases the goods)
    expect(hasAgent("air")).toBe(false);
  });
});
