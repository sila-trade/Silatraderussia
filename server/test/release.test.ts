import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { gateOf, stage } from "@core/engine";
import { canPrepare, prepareBlockers } from "@core/procedure";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { CUSTOMS, seesDoc, toRelease, viewFor } from "@core/view";

// Documents reach the importer first; the importer releases them to the parties it tags (docs/adr/0014).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" }, supplier = { org: "ningbo", person: "p-chen" };
const FILE = "SF-26-0412";
let st: State;
const file = (x = st) => x.shipments.find((s) => s.id === FILE)!;
const itemOf = (type: string, x = st) => file(x).checklist.find((i) => i.type === type)!;
const send = (type: string, a = supplier) => FORM.submitDocument(st, a, FILE, itemOf(type).key, { name: `${type}.pdf`, size: 1000 }, "link");
// the file reaches the post with the supplier's invoice and packing list, sent to customs
const reach = () => { send("PL"); send("INV"); COMMANDS.releaseDocuments(st, imp, FILE, [CUSTOMS], [itemOf("INV").doc!]); };

beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

describe("a document sent into a file", () => {
  it("reaches the importer, not the broker, the forwarder or customs, until the importer releases it", () => {
    send("INV");
    const inv = itemOf("INV").doc!;
    expect(seesDoc(st, file(), "gorizont", inv)).toBe(true);
    expect(seesDoc(st, file(), "ningbo", inv)).toBe(true);
    for (const o of ["tpartner", CUSTOMS, "gma"]) expect(seesDoc(st, file(), o, inv), o).toBe(false);
    // the supplier's submission is the importer's news alone
    const about = (org: string) => st.notices.filter((n) => n.org === org && n.title.en.includes(FILE) && /invoice/i.test(n.title.en));
    expect(about("tpartner")).toEqual([]);
    expect(about("gorizont").length).toBe(1);
    COMMANDS.releaseDocuments(st, imp, FILE, ["tpartner"], [inv]);
    expect(seesDoc(st, file(), "tpartner", inv)).toBe(true);
    expect(seesDoc(st, file(), CUSTOMS, inv)).toBe(false);
    expect(st.notices.find((n) => n.org === "tpartner" && n.title.en.includes("sent you"))).toBeDefined();
    expect(file().events.at(-1)?.action.en).toMatch(/^Sent 1 document to Tamozhenny Partner/);
  });

  it("is left out of what the others are sent: the document, the checks that read it, its goods lines", () => {
    send("INV");
    const inv = itemOf("INV").doc!;
    const seen = viewFor(st, "tpartner");
    expect(seen.docs[inv]).toBeUndefined();
    // in, or back with the supplier where a check caught something (this invoice's codes are 10 digits)
    expect(itemOf("INV", seen)).toMatchObject({ held: true, state: itemOf("INV").state === "needs_correction" ? "needs_correction" : "checked" });
    expect(itemOf("INV", seen).doc).toBeUndefined();
    expect(file(seen).docs).not.toContain(inv);
    expect(file(seen).checks.every((c) => !c.docs.includes(inv))).toBe(true);
    // waiting on the importer is not ready to declare
    expect(stage(file(seen))).not.toBe("ready");
    // the importer sees all of it
    const own = viewFor(st, "gorizont");
    expect(own.docs[inv]).toBeDefined();
    // (the file as it is, with the acts on it the view carries: view.ts withActs)
    const { actsSeen, ...whole } = file(own);
    expect(actsSeen).toBeDefined();
    expect(whole).toEqual(file());
  });

  it("back with its sender for correction before it was sent on: the broker sees it being corrected, the file still collecting for it", () => {
    send("INV");
    COMMANDS.returnItem(st, imp, FILE, itemOf("INV").key, { en: "Wrong consignee", ar: "المرسل إليه خطأ" });
    const seen = viewFor(st, "tpartner");
    expect(itemOf("INV", seen)).toMatchObject({ held: true, state: "needs_correction" });
    // what the importer wrote stays between it and the supplier
    expect(itemOf("INV", seen).reason).toBeUndefined();
    expect(itemOf("INV", seen).returnedBy).toBeUndefined();
    // the problem is the importer's and its supplier's to put right; for the broker, not sent it yet, it is still to come
    // (owner, 23 Oct)
    expect(stage(file(seen))).toBe("collecting");
    expect(stage(file())).toBe("problems");
  });

  it("tells the broker what waits for the importer's release, and that the file is ready once it has it", () => {
    // everything the declaration is made from, sent by whoever owes it, in the order it comes (the delivery order last);
    // a correction is sent again where Sila caught one
    const by = (org: string) => (org === supplier.org ? supplier : { org, person: Object.values(st.people).find((p) => p.org === org)!.id });
    const due = () => file().checklist.filter((i) => (i.state === "to_submit" || i.state === "needs_correction") && gateOf(i) !== "release");
    for (let round = 0; round < 4 && due().length; round++) {
      // a paper bill says how many originals were issued, as the form asks
      // (one an earlier document took off the list is not sent: the packing list a detailed invoice stands for, Customs
      // Instruction 43/2024)
      for (const i of due().filter((x) => x.type !== "DO")) if (file().checklist.includes(i)) FORM.submitDocument(st, by(i.owner), FILE, i.key, { name: `${i.type}.pdf`, size: 1000 }, i.owner === supplier.org ? "link" : "member",
        i.type === "BL" ? { originals: { issued: 3 } } : undefined);
      for (const r of st.reviews.filter((x) => x.shipment === FILE && x.state === "open")) COMMANDS.resolveReview(st, by(st.docs[r.doc].submittedBy), r.id);
    }
    for (const i of due()) FORM.submitDocument(st, by(i.owner), FILE, i.key, { name: `${i.type}.pdf`, size: 1000 }, "member");
    expect(due()).toEqual([]);
    expect(file().wentAhead, JSON.stringify(file().wentAhead?.map((w) => w.open.map((o) => o.reason.en)))).toBeUndefined();
    // all in, with the importer: the broker may prepare, and is told what still waits for the importer's release
    const notReleased = () => prepareBlockers(st, file(), broker).filter((b) => b.code === "not_released");
    expect(notReleased().length).toBeGreaterThan(0);
    expect(canPrepare(st, file(), broker)).toBe(true);
    const pending = toRelease(st, file());
    expect(pending.length).toBeGreaterThan(0);
    expect(pending.every((p) => p.to.includes("tpartner") || seesDoc(st, file(), "tpartner", p.doc)), JSON.stringify(pending.map((p) => [st.docs[p.doc].type, p.to]))).toBe(true);
    COMMANDS.releaseDocuments(st, imp, FILE, ["tpartner"], pending.map((p) => p.doc));
    // listed as one sentence lists them: "Commercial invoice, bill of lading", never "…, Bill of lading" (run K3's e-mails)
    // (sent with the last of them, they are named in the notice that says the file is ready: one e-mail, D694)
    const sent = st.notices.find((n) => n.org === "tpartner" && (/sent you \d+ documents/.test(n.title.en) || /sent you \d+ documents: /.test(n.body.en)))!;
    const listed = sent.body.en.replace(/^.*sent you \d+ documents: /, "").replace(/\. Every document is in and checked\.$/, "");
    expect(listed.split(", ").slice(1).filter((x) => /^[A-Z][a-z]/.test(x)), sent.body.en).toEqual([]);
    expect(prepareBlockers(st, file(), broker)).toEqual([]);
    expect(stage(file())).toBe("ready");
    expect(st.notices.find((n) => n.org === "tpartner" && n.title.en.startsWith("Ready to declare"))).toBeDefined();
  });

  it("in a new version goes to the importer first again, suggested to whoever had the one before", () => {
    // (agencies on Sila: a later stage, off in the MVP)
    setEnv({ agencies: true, afterFiling: true });
    send("PL"); send("INV");
    const v1 = itemOf("INV").doc!;
    COMMANDS.releaseDocuments(st, imp, FILE, ["tpartner", CUSTOMS], [v1]);
    COMMANDS.returnItem(st, imp, FILE, itemOf("INV").key, { en: "Wrong consignee", ar: "المرسل إليه خطأ" });
    expect(itemOf("INV").state).toBe("needs_correction");
    send("INV");
    const v2 = itemOf("INV").doc!;
    expect(v2).not.toBe(v1);
    expect(seesDoc(st, file(), "tpartner", v2)).toBe(false);
    // and, the file shared with customs, customs too (no body controls these lamps at the border: their certificate of
    // conformity is customs' to check)
    expect(toRelease(st, file()).find((p) => p.doc === v2)?.to.sort()).toEqual(["fts", "tpartner"]);
  });

  it("in a new version reaches whoever had the one before, by itself on a file that sends automatically", () => {
    send("PL"); send("INV");
    const v1 = itemOf("INV").doc!;
    COMMANDS.releaseDocuments(st, imp, FILE, ["tpartner", CUSTOMS], [v1]);
    COMMANDS.setDistribution(st, imp, FILE, true);
    COMMANDS.returnItem(st, imp, FILE, itemOf("INV").key, { en: "Wrong consignee", ar: "المرسل إليه خطأ" });
    send("INV");
    const v2 = itemOf("INV").doc!;
    expect(seesDoc(st, file(), "tpartner", v2)).toBe(true);
    expect(seesDoc(st, file(), CUSTOMS, v2)).toBe(true);
    // nothing left for the importer to send by hand
    expect(toRelease(st, file()).some((p) => p.doc === v2 && p.to.some((o) => o === "tpartner" || o === CUSTOMS))).toBe(false);
  });
});

describe("who may release, and to whom", () => {
  it("the importer, to the parties the file names; releasing to customs shares the file", () => {
    COMMANDS.setShared(st, imp, FILE, false);
    send("PL"); send("INV");
    const inv = itemOf("INV").doc!;
    COMMANDS.releaseDocuments(st, imp, FILE, [CUSTOMS], [inv]);
    expect(file().customs.shared).toBe(true);
    expect(seesDoc(st, file(), CUSTOMS, inv)).toBe(true);
    // the broker, sent it after customs, reads that customs has it (it needn't send it again), though the importer sent it
    COMMANDS.releaseDocuments(st, imp, FILE, ["tpartner"], [inv]);
    const bv = viewFor(st, "tpartner");
    expect(seesDoc(bv, file(bv), CUSTOMS, inv)).toBe(true);
    // a company not on the file can't be tagged: refused, and nothing changes
    const before = JSON.stringify(file());
    expect(() => COMMANDS.releaseDocuments(st, imp, FILE, ["kap"], [inv])).toThrow(expect.objectContaining({ code: "not_a_party" }));
    expect(JSON.stringify(file())).toBe(before);
  });
  it("not the supplier; the broker only to customs and the agencies, what was released to it", () => {
    send("PL"); send("INV");
    const inv = itemOf("INV").doc!;
    expect(() => COMMANDS.releaseDocuments(st, supplier, FILE, ["tpartner"], [inv])).toThrow(expect.objectContaining({ code: "not_releaser" }));
    expect(seesDoc(st, file(), "tpartner", inv)).toBe(false);
    expect(() => COMMANDS.releaseDocuments(st, broker, FILE, [CUSTOMS], [inv])).toThrow(expect.objectContaining({ code: "not_your_document" }));
    expect(seesDoc(st, file(), CUSTOMS, inv)).toBe(false);
    COMMANDS.releaseDocuments(st, imp, FILE, ["tpartner"], [inv]);
    expect(() => COMMANDS.releaseDocuments(st, broker, FILE, ["ningbo"], [inv])).toThrow(expect.objectContaining({ code: "not_a_party" }));
    expect(file().releases?.at(-1)?.to).toEqual(["tpartner"]);
    COMMANDS.releaseDocuments(st, broker, FILE, [CUSTOMS], [inv]);
    expect(seesDoc(st, file(), CUSTOMS, inv)).toBe(true);
  });
});

describe("what the rules of a step give a party without a release", () => {
  it("the broker sees the importer's company papers and the appointment", () => {
    const s = file();
    // the appointment for this shipment is the broker's by the rules of its step, as the importer's company papers are
    const papers = s.checklist.filter((i) => i.doc && (st.docs[i.doc].source === "papers" || st.docs[i.doc].type === "MANDATE")).map((i) => i.doc!);
    expect(papers.length).toBeGreaterThan(0);
    s.releases = [];
    for (const d of papers) expect(seesDoc(st, s, "tpartner", d), d).toBe(true);
    for (const d of papers) expect(seesDoc(st, s, "ningbo", d), d).toBe(false);
  });
  it("a customs question the importer answers with a document reaches customs as it is sent", () => {
    reach();
    COMMANDS.askQuestion(st, { org: CUSTOMS, person: "p-petrov" }, FILE, { en: "Send the inspection report", ar: "أرسلوا تقرير الفحص" }, "INSPECTION");
    const it = file().checklist.find((i) => i.question)!;
    it.owner = "gorizont";
    FORM.submitDocument(st, imp, FILE, it.key, { name: "insp.pdf", size: 1 });
    const q = file().customs.questions.find((x) => x.id === it.question)!;
    expect(seesDoc(st, file(), CUSTOMS, it.doc!)).toBe(true);
    expect(q.state).toBe("answered");
  });
  it("the supplier's answer waits for the importer, and the question is answered on release", () => {
    reach();
    COMMANDS.askQuestion(st, { org: CUSTOMS, person: "p-petrov" }, FILE, { en: "Send the export declaration", ar: "أرسلوا بيان التصدير" }, "EXPORTDECL");
    const it = file().checklist.find((i) => i.question)!;
    // with the importer to decide, who passes it on to the supplier
    expect([it.owner, it.from]).toEqual(["gorizont", "ningbo"]);
    COMMANDS.passOn(st, imp, FILE, [it.key]);
    FORM.submitDocument(st, supplier, FILE, it.key, { name: "ex.pdf", size: 1 }, "link");
    const q = () => file().customs.questions.find((x) => x.id === it.question)!;
    expect(q().state).toBe("open");
    COMMANDS.releaseDocuments(st, imp, FILE, [CUSTOMS], [itemOf("EXPORTDECL").doc ?? it.doc!]);
    expect(q().state).toBe("answered");
  });
});

describe("the shipping agent's delivery order", () => {
  it("reaches the broker clearing the goods as the agent sends it; the importer isn't asked to release it to the broker", () => {
    const agent = { org: "gma", person: "p-gma" };
    expect(file().agent).toBe("gma");
    expect(file().checklist.map((i) => i.type)).not.toContain("ARRIVAL");
    // (the delivery order is issued against the bill of lading: its line sends it first, as on any file)
    const bl = file().checklist.find((i) => i.type === "BL")!;
    if (!bl.doc) FORM.submitDocument(st, { org: bl.owner, person: Object.values(st.people).find((p) => p.org === bl.owner)!.id }, FILE, bl.key, { name: "bl.pdf", size: 1000 }, "link");
    FORM.submitDocument(st, agent, FILE, itemOf("DO").key, { name: "do.pdf", size: 1000 }, "link", undefined, { number: "GMA-DO-1" });
    const order = itemOf("DO").doc!;
    expect(seesDoc(st, file(), "tpartner", order)).toBe(true);
    expect(toRelease(st, file()).find((r) => r.doc === order)?.to ?? []).not.toContain("tpartner");
  });
});

describe("the importer's answer on sending the file to customs before arrival", () => {
  const NEW = { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], payment: "open", broker: "tpartner" } as const;
  const open = (share: boolean) => COMMANDS.createShipment(st, imp, { ...NEW, share } as never) as string;
  const customs = (id: string) => st.shipments.find((s) => s.id === id)!.customs;
  it("a no, at opening or since, is kept on the file, and a signature for the file's appointment gives its own", () => {
    // asked as it opened the file with its broker named: no
    const no = open(false);
    expect(customs(no).declined).toBe(true);
    // yes, to send as the broker accepts; then no, before the broker does: the broker's acceptance sends nothing
    const later = open(true);
    expect(customs(later)).toMatchObject({ shareOnAccept: true });
    expect(customs(later).declined).toBeUndefined();
    COMMANDS.setShared(st, imp, later, false);
    expect(customs(later)).toMatchObject({ declined: true });
    expect(customs(later).shareOnAccept).toBeUndefined();
    COMMANDS.acceptShipment(st, broker, later);
    expect(customs(later).shared).toBe(false);
    // the appointment for the file, signed consenting after all: the file goes as the importer now says
    COMMANDS.appointBroker(st, imp, "tpartner", true, later);
    expect(customs(later)).toMatchObject({ shared: true });
    expect(customs(later).declined).toBeUndefined();
    // and sent, then withdrawn: a no again
    COMMANDS.setShared(st, imp, later, false);
    expect(customs(later)).toMatchObject({ shared: false, declined: true });
  });
});
