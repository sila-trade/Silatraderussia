import fs from "node:fs";
import path from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { APPOINTMENT } from "@core/ui-words";
import { COMMANDS } from "@core/actions";
import { isOpen } from "@core/engine";
import { resetEnv } from "@core/env";
import { checklistRowWords } from "@core/checklist-words";
import { docDetailsWords } from "@core/doc-words";
import { currentDocs, inForce, releasePlan, viewFor } from "@core/view";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A broker's appointment is the importer's, signed once: the owner's authorisation for the customs procedures of every
// shipment it gives that broker (GCC Common Customs Law Arts. 110–111), until either ends it, with no period of Sila's.
// No appointment per shipment (the owner, 7 November): an importer works with several brokers, each file with whichever
// it chooses, and each file the broker takes holds a copy of the appointment in force.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, broker = { org: "mirqab", person: "p-mona" };
const sahara = { org: "sahara", person: "p-hamad" };
const FILE = { mode: "sea" as const, country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["940330100000"], payment: "open" as const, billKind: "swb" as const, share: false };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const appointment = (id: string) => file(id).checklist.find((i) => i.type === "MANDATE")!;
const code = (f: () => unknown) => { try { f(); } catch (e) { return (e as { code?: string }).code; } return undefined; };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("a broker's appointment, signed once for every shipment", () => {
  it("runs until ended: no end date, and an old end date ends nothing", () => {
    const m = st.mandates.find((x) => x.importer === "gulf" && x.broker === "mirqab")!;
    expect(m.until).toBeUndefined();
    m.until = "2020-01-01T00:00:00.000Z";
    expect(inForce(st, "gulf", "mirqab")).toBe(true);
    COMMANDS.remindDue(st, { org: "sila", person: "p-mariam" });
    expect(m.state).toBe("active");
  });

  it("a file given to the importer's broker holds its appointment in force once the broker accepts: nothing is signed for the shipment", () => {
    const m = st.mandates.find((x) => x.importer === "gulf" && x.broker === "mirqab")!;
    const a = COMMANDS.createShipment(st, imp, { ...FILE, broker: "mirqab" }) as string;
    // the broker accepts the shipment first: until then the file is the importer's
    expect(file(a).broker).toBeUndefined();
    expect(file(a)).toMatchObject({ awaitingBroker: "mirqab" });
    COMMANDS.acceptShipment(st, broker, a);
    expect(file(a).broker).toBe("mirqab");
    expect(isOpen(appointment(a))).toBe(false);
    const doc = st.docs[appointment(a).doc!];
    expect(doc).toMatchObject({ type: "MANDATE", shipment: a, holder: "mirqab", issuer: "gulf", number: m.id, date: m.signed!.at });
    // the importer's row reads the appointment's own signature, and nothing is left to sign
    expect(checklistRowWords(st, file(a), appointment(a), imp).status?.en).toMatch(/^Signed /);
    // another shipment: its own copy of the same appointment
    const b = COMMANDS.createShipment(st, imp, { ...FILE, broker: "mirqab" }) as string;
    COMMANDS.acceptShipment(st, broker, b);
    expect(appointment(b).state).toBe("checked");
    expect(appointment(b).doc).not.toBe(appointment(a).doc);
    expect(st.docs[appointment(b).doc!]).toMatchObject({ shipment: b, number: m.id });
    // its signer, on the copy's details
    expect(docDetailsWords(st, doc).signature.en).toBe(`Signed and sent by ${st.people["p-fatima"].name.en}`);
  });

  it("a copy of an appointment signed before Sila recorded its signer names the importer that signed it", () => {
    // (appointments signed before 8 November carry no signer: their copies read "Signed by —")
    const m = st.mandates.find((x) => x.importer === "gulf" && x.broker === "mirqab")!;
    delete m.signed;
    const a = COMMANDS.createShipment(st, imp, { ...FILE, broker: "mirqab" }) as string;
    COMMANDS.acceptShipment(st, broker, a);
    const doc = st.docs[appointment(a).doc!];
    expect(doc).toMatchObject({ type: "MANDATE", person: "", date: m.from });
    expect(docDetailsWords(st, doc).signedFor).toEqual(st.orgs.gulf.name);
    expect(docDetailsWords(st, doc).signedBy).toBeUndefined();
  });

  it("an importer with several brokers gives each file to whichever it chooses, without a signature; one not appointed is appointed first", () => {
    const a = COMMANDS.createShipment(st, sahara, FILE) as string;
    const b = COMMANDS.createShipment(st, sahara, FILE) as string;
    COMMANDS.chooseBroker(st, sahara, a, "mirqab", true);
    COMMANDS.chooseBroker(st, sahara, b, "bahar", false);
    expect(file(a)).toMatchObject({ awaitingBroker: "mirqab" });
    expect(file(b)).toMatchObject({ awaitingBroker: "bahar" });
    expect(file(a).customs.shareOnAccept).toBe(true);
    expect(file(b).customs.declined).toBe(true);
    COMMANDS.acceptShipment(st, { org: "mirqab", person: "p-mona" }, a);
    COMMANDS.acceptShipment(st, { org: "bahar", person: Object.values(st.people).find((p) => p.org === "bahar")!.id }, b);
    expect(file(a).broker).toBe("mirqab");
    expect(file(b).broker).toBe("bahar");
    expect(st.docs[appointment(a).doc!].holder).toBe("mirqab");
    expect(st.docs[appointment(b).doc!].holder).toBe("bahar");
    // a brokerage the importer hasn't appointed isn't chosen: its appointment is signed first
    const c = COMMANDS.createShipment(st, imp, FILE) as string;
    expect(code(() => COMMANDS.chooseBroker(st, imp, c, "bahar", true))).toBe("not_appointed");
    // and only the importer chooses
    expect(code(() => COMMANDS.chooseBroker(st, broker, c, "mirqab", true))).toBe("importer_chooses");
  });

  it("the file goes to another of its brokers, with that broker's appointment", () => {
    const a = COMMANDS.createShipment(st, sahara, { ...FILE, broker: "mirqab" }) as string;
    COMMANDS.acceptShipment(st, { org: "mirqab", person: "p-mona" }, a);
    COMMANDS.chooseBroker(st, sahara, a, "bahar", false);
    COMMANDS.acceptShipment(st, { org: "bahar", person: Object.values(st.people).find((p) => p.org === "bahar")!.id }, a);
    expect(file(a).broker).toBe("bahar");
    expect(st.docs[appointment(a).doc!]).toMatchObject({ holder: "bahar", number: st.mandates.find((m) => m.importer === "sahara" && m.broker === "bahar")!.id });
  });

  it("a file shared with customs that changes broker sends on the new broker's appointment only, the earlier one replaced", () => {
    // (a broker changed after the first had accepted: both appointments went to customs, 9 November)
    const bahar = { org: "bahar", person: Object.values(st.people).find((p) => p.org === "bahar")!.id };
    const a = COMMANDS.createShipment(st, sahara, { ...FILE, broker: "mirqab", share: true }) as string;
    COMMANDS.acceptShipment(st, { org: "mirqab", person: "p-mona" }, a);
    // (the file has reached customs: it is sent what it uses as it comes)
    file(a).customs = { ...file(a).customs, shared: true, reachedAt: AT };
    const first = appointment(a).doc!;
    COMMANDS.chooseBroker(st, sahara, a, "bahar", true);
    COMMANDS.acceptShipment(st, bahar, a);
    const second = appointment(a).doc!;
    expect(st.docs[second]).toMatchObject({ holder: "bahar", supersedes: first, version: 2 });
    const sent = (releasePlan(st, file(a))?.docs ?? []).filter((d) => st.docs[d].type === "MANDATE");
    expect(sent).toEqual([second]);
    expect(currentDocs(st, file(a))).not.toContain(first);
    // back to the broker it had before: a new copy of its appointment, the two before it replaced
    COMMANDS.chooseBroker(st, sahara, a, "mirqab", true);
    COMMANDS.acceptShipment(st, { org: "mirqab", person: "p-mona" }, a);
    const third = appointment(a).doc!;
    expect(third).not.toBe(first);
    expect(st.docs[third]).toMatchObject({ holder: "mirqab", supersedes: second, version: 3 });
    expect(currentDocs(st, file(a)).filter((d) => st.docs[d].type === "MANDATE")).toEqual([third]);
  });

  it("the broker the file was taken from is told in the shipment's own e-mails, sent to its desk, not to a file it no longer opens", () => {
    const bahar = { org: "bahar", person: Object.values(st.people).find((p) => p.org === "bahar")!.id };
    const a = COMMANDS.createShipment(st, sahara, { ...FILE, broker: "mirqab" }) as string;
    COMMANDS.acceptShipment(st, { org: "mirqab", person: "p-mona" }, a);
    COMMANDS.chooseBroker(st, sahara, a, "bahar", false);
    const n = st.mails.length;
    COMMANDS.acceptShipment(st, bahar, a);
    const told = st.mails.slice(0, st.mails.length - n).filter((m) => m.to === "mirqab");
    expect(told.length).toBeGreaterThan(0);
    expect(told.every((m) => m.shipment === a && m.href === "/broker/" && m.kind === "appointment_answered" && /gave the shipment to another broker · /.test(m.subject.en))).toBe(true);
  });

  it("a broker named by the party arranging the clearance that is the importer's broker already is asked at once", () => {
    const id = COMMANDS.createShipment(st, imp, { ...FILE, clearance: { as: "forwarder", org: "wafra" } }) as string;
    COMMANDS.nameBroker(st, { org: "wafra", person: "p-bader" }, id, "mirqab");
    expect(file(id)).toMatchObject({ awaitingBroker: "mirqab" });
    expect(file(id).brokerAskedAt).toBeTruthy();
    COMMANDS.acceptShipment(st, broker, id);
    expect(file(id).broker).toBe("mirqab");
    expect(isOpen(appointment(id))).toBe(false);
  });

  it("an appointment that ends takes the broker off the files, whose copy is no longer theirs", () => {
    const a = COMMANDS.createShipment(st, imp, { ...FILE, broker: "mirqab" }) as string;
    COMMANDS.acceptShipment(st, broker, a);
    const m = st.mandates.find((x) => x.importer === "gulf" && x.broker === "mirqab")!;
    COMMANDS.endMandate(st, imp, m.id);
    expect(file(a).broker).toBeUndefined();
    expect(isOpen(appointment(a))).toBe(true);
  });

  it("a brokerage ends its appointment while a file waits for its answer: the file waits for another, and the importer is told (manual run E2)", () => {
    const a = COMMANDS.createShipment(st, imp, { ...FILE, broker: "mirqab" }) as string;
    expect(file(a).awaitingBroker).toBe("mirqab");
    const m = st.mandates.find((x) => x.importer === "gulf" && x.broker === "mirqab")!;
    st.mails.length = 0;
    COMMANDS.endMandate(st, broker, m.id);
    expect(file(a).awaitingBroker).toBeUndefined();
    // (the file lost its broker with nothing on it, nor to the importer)
    expect(file(a).events.some((e) => /is no longer asked to clear the file: its appointment ended/.test(e.action.en))).toBe(true);
    const told = st.mails.filter((x) => x.to === "gulf");
    expect(told.some((x) => x.shipment === a && x.subject.en === `Choose a broker for ${a}`)).toBe(true);
    expect(told.some((x) => x.kind === "appointment_answered" && /ended its appointment as your customs broker/.test(x.subject.en))).toBe(true);
  });

  it("a broker doesn't open shipments: it invites its client, which opens its own and names it (the owner, 3 November)", () => {
    const { exporter: _e, ...rest } = FILE;
    expect(() => COMMANDS.createShipment(st, broker, { ...FILE, importer: "gulf", broker: "mirqab" })).toThrow(expect.objectContaining({ code: "client_opens" }));
    expect(() => COMMANDS.createShipment(st, broker, { ...rest, importer: "gulf", broker: "mirqab" })).toThrow(expect.objectContaining({ code: "client_opens" }));
    expect(() => COMMANDS.createShipment(st, broker, { ...FILE, broker: "mirqab" })).toThrow(expect.objectContaining({ code: "client_opens" }));
    // the client opens it, naming the broker it appointed
    const id = COMMANDS.createShipment(st, imp, { ...FILE, broker: "mirqab" }) as string;
    expect(file(id)).toMatchObject({ importer: "gulf", createdBy: "gulf" });
  });
});

// What each party reads of the standing appointment, as the by-hand runs of 8 November read it on Test (findings Y1-a,
// Y1-c, Y1-f, Y3-a, Y3-d, Y3-e, Y4-a, Y4-e): nothing tells an importer to sign for a broker it appointed already, and
// a broker only asked hears of the shipment once, in its conversation.
describe("the words around a standing appointment (the runs of 8 November)", () => {
  const mailsTo = (org: string) => st.mails.filter((m) => m.to === org);
  const planOf = (org: string, person: string, id: string) => {
    const v = viewFor(st, org), p = v.people[person];
    const me = { ws: v.orgs[org].kind === "broker" ? "broker" : "trade", org: v.orgs[org], person: p, actor: { org, person }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
    return planFor(v.shipments.find((s) => s.id === id)!, me, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (en: string) => en } as never);
  };

  it("a broker only asked is told once, in the ask, which joins its shipment's conversation (Y1-f)", () => {
    const before = mailsTo("mirqab").length;
    const id = COMMANDS.createShipment(st, imp, { ...FILE, broker: "mirqab" }) as string;
    const sent = mailsTo("mirqab").slice(0, mailsTo("mirqab").length - before);
    expect(sent.length).toBeGreaterThan(0);
    expect(sent.map((m) => m.kind)).not.toContain("new_file");
    expect(sent.every((m) => m.kind === "appointment_asked" && m.shipment === id)).toBe(true);
    expect(st.notices.filter((n) => n.org === "mirqab" && n.href.includes(id) && /^New file from/.test(n.title.en))).toHaveLength(0);
  });

  it("an importer whose own broker is named by the arranger is told so, not asked to sign (Y4-e)", () => {
    const id = COMMANDS.createShipment(st, imp, { ...FILE, clearance: { as: "forwarder", org: "wafra" } }) as string;
    COMMANDS.nameBroker(st, { org: "wafra", person: "p-bader" }, id, "mirqab");
    const told = mailsTo("gulf").filter((m) => m.shipment === id && /named Mirqab|named .*to clear/.test(m.subject.en));
    expect(told.length).toBeGreaterThan(0);
    expect(told.map((m) => m.kind)).not.toContain("broker_named");
  });

  it("the arranger reads that a broker the importer appointed takes the shipment at once, and a reason typed with its stop ends once (Y3-d, Y3-e)", () => {
    const id = COMMANDS.createShipment(st, imp, { ...FILE, clearance: { as: "forwarder", org: "wafra" } }) as string;
    const asked = planOf("wafra", "p-bader", id);
    expect(asked.body).not.toMatch(/signs its appointment/);
    expect(asked.body).toMatch(/appointed already takes the shipment once it accepts/);
    COMMANDS.nameBroker(st, { org: "wafra", person: "p-bader" }, id, "mirqab");
    COMMANDS.declineShipment(st, broker, id, "No capacity that week.");
    const after = planOf("wafra", "p-bader", id);
    expect(after.body).toMatch(/^"No capacity that week\." Name another brokerage\./);
    const notice = st.notices.find((n) => n.org === "gulf" && /declined shipment/.test(n.title.en))!;
    expect(notice.body.en).toMatch(/Their reason: No capacity that week\.$/);
    // the importer, waiting on the arranger: nothing said of signing for a broker it appointed
    expect(planOf("gulf", "p-fatima", id).body).not.toMatch(/you sign its appointment for this shipment/);
  });

  it("a seller left the clearance under DDP hears of it with its order, in one e-mail (Y4-a)", () => {
    const before = mailsTo("ningbo").length;
    const id = COMMANDS.createShipment(st, imp, { ...FILE, incoterm: "DDP Kuwait", clearance: { as: "supplier" } }) as string;
    const sent = mailsTo("ningbo").slice(0, mailsTo("ningbo").length - before).filter((m) => m.shipment === id);
    const people = new Set(sent.map((m) => m.person));
    expect(sent.length).toBe(people.size);
    expect(sent.every((m) => m.kind === "order")).toBe(true);
    expect(sent[0].lines?.map((l) => l.en).join(" ")).toMatch(/You arrange the customs clearance too/);
  });

  it("the screens say what a standing appointment covers, never that it is signed per shipment (Y1-a, Y1-c, Y3-a)", () => {
    const src = (f: string) => fs.readFileSync(path.join(import.meta.dirname, "../../web/src/components/sila", f), "utf8");
    // (the screens' words are in the core's word modules since the owner's plan, step 2: read them all together)
    const lib = path.join(import.meta.dirname, "../../web/src/lib/sila");
    const words = fs.readdirSync(lib).filter((f) => /-ui\.ts$|^ui-words\.ts$/.test(f)).map((f) => fs.readFileSync(path.join(lib, f), "utf8")).join("\n");
    const form = src("new-shipment.tsx");
    expect(words).not.toMatch(/Covered by your appointment of them/);
    expect(words).not.toMatch(/Your broker: you sign (their|its) appointment as you open the file/);
    // (the partners page said it too, until the run of 10 November: D374)
    expect(words).not.toMatch(/appointment for each shipment/);
    expect(APPOINTMENT.coveredNote.en).toMatch(/^Your broker: your appointment covers this shipment, nothing to sign/);
    expect(form).toMatch(/APPOINTMENT\.coveredNote/);
    // (a section's "Nothing more for these goods" only where it lists nothing, not even a document good to add: D383)
    expect(form).toMatch(/sec\.empty && !extras\.length \?/);
    // (one wording for what it covers, on every screen that shows or signs one; a company is "it": D494)
    expect(APPOINTMENT.everyShipment.en).toBe("Every shipment you give it, until either of you ends the appointment");
    for (const f of ["new-shipment.tsx", "file-view.tsx", "appoint.tsx"]) expect(src(f), f).toMatch(/say\(APPOINTMENT\.covers\), value: say\(APPOINTMENT\.everyShipment\)/);
  });
});
