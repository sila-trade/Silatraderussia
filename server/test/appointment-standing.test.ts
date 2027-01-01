import fs from "node:fs";
import path from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { APPOINTMENT } from "@core/ui-words";
import { COMMANDS } from "@core/actions";
import { isOpen } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { checklistRowWords } from "@core/checklist-words";
import { docDetailsWords } from "@core/doc-words";
import { currentDocs, inForce, importerSide, releasePlan, runsForClient, seesDoc, sendsAsOwner, viewFor } from "@core/view";
import { planFor } from "@core/plan";
import { canShare } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// A broker's appointment is the importer's, signed once: the owner's authorisation for the customs procedures of every
// shipment it gives that broker (ТК ЕАЭС ст. 401, 405), until either ends it, with no period of Sila's.
// No appointment per shipment (the owner, 7 November): an importer works with several brokers, each file with whichever
// it chooses, and each file the broker takes holds a copy of the appointment in force.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-kozlova" };
const yugstroy = { org: "yugstroy", person: "p-akuznetsov" };
const FILE = { mode: "sea" as const, country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], payment: "open" as const, billKind: "swb" as const, share: false };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const appointment = (id: string) => file(id).checklist.find((i) => i.type === "MANDATE")!;
const code = (f: () => unknown) => { try { f(); } catch (e) { return (e as { code?: string }).code; } return undefined; };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ now: () => Date.parse(AT) }); st = seed(AT); });

describe("a broker's appointment, signed once for every shipment", () => {
  it("runs until ended: no end date, and an old end date ends nothing", () => {
    const m = st.mandates.find((x) => x.importer === "gorizont" && x.broker === "tpartner")!;
    expect(m.until).toBeUndefined();
    m.until = "2020-01-01T00:00:00.000Z";
    expect(inForce(st, "gorizont", "tpartner")).toBe(true);
    COMMANDS.remindDue(st, { org: "sila", person: "p-grigorieva" });
    expect(m.state).toBe("active");
  });

  it("a file given to the importer's broker holds its appointment in force once the broker accepts: nothing is signed for the shipment", () => {
    const m = st.mandates.find((x) => x.importer === "gorizont" && x.broker === "tpartner")!;
    const a = COMMANDS.createShipment(st, imp, withProducts({ ...FILE, broker: "tpartner" })) as string;
    // the broker accepts the shipment first: until then the file is the importer's
    expect(file(a).broker).toBeUndefined();
    expect(file(a)).toMatchObject({ awaitingBroker: "tpartner" });
    COMMANDS.acceptShipment(st, broker, a);
    expect(file(a).broker).toBe("tpartner");
    expect(isOpen(appointment(a))).toBe(false);
    const doc = st.docs[appointment(a).doc!];
    expect(doc).toMatchObject({ type: "MANDATE", shipment: a, holder: "tpartner", issuer: "gorizont", number: "", date: m.signed!.at });
    // (no contract number recorded: never Sila's own id for the appointment, audit R2-45)
    // the importer's row reads the appointment's own signature, and nothing is left to sign
    expect(checklistRowWords(st, file(a), appointment(a), imp).status?.en).toMatch(/^Signed /);
    // another shipment: its own copy of the same appointment
    const b = COMMANDS.createShipment(st, imp, withProducts({ ...FILE, broker: "tpartner" })) as string;
    COMMANDS.acceptShipment(st, broker, b);
    expect(appointment(b).state).toBe("checked");
    expect(appointment(b).doc).not.toBe(appointment(a).doc);
    expect(st.docs[appointment(b).doc!]).toMatchObject({ shipment: b, number: "" });
    // its signer, on the copy's details
    expect(docDetailsWords(st, doc).signature.en).toBe(`Signed and sent by ${st.people["p-sokolova"].name.en}`);
  });

  it("a copy of an appointment signed before Sila recorded its signer names the importer that signed it", () => {
    // (appointments signed before 8 November carry no signer: their copies read "Signed by —")
    const m = st.mandates.find((x) => x.importer === "gorizont" && x.broker === "tpartner")!;
    delete m.signed;
    const a = COMMANDS.createShipment(st, imp, withProducts({ ...FILE, broker: "tpartner" })) as string;
    COMMANDS.acceptShipment(st, broker, a);
    const doc = st.docs[appointment(a).doc!];
    expect(doc).toMatchObject({ type: "MANDATE", person: "", date: m.from });
    expect(docDetailsWords(st, doc).signedFor).toEqual(st.orgs.gorizont.name);
    expect(docDetailsWords(st, doc).signedBy).toBeUndefined();
  });

  it("an importer with several brokers gives each file to whichever it chooses, without a signature; one not appointed is appointed first", () => {
    const a = COMMANDS.createShipment(st, yugstroy, withProducts(FILE)) as string;
    const b = COMMANDS.createShipment(st, yugstroy, withProducts(FILE)) as string;
    COMMANDS.chooseBroker(st, yugstroy, a, "tpartner", true);
    COMMANDS.chooseBroker(st, yugstroy, b, "deklarant", false);
    expect(file(a)).toMatchObject({ awaitingBroker: "tpartner" });
    expect(file(b)).toMatchObject({ awaitingBroker: "deklarant" });
    expect(file(a).customs.shareOnAccept).toBe(true);
    expect(file(b).customs.declined).toBe(true);
    COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-kozlova" }, a);
    COMMANDS.acceptShipment(st, { org: "deklarant", person: Object.values(st.people).find((p) => p.org === "deklarant")!.id }, b);
    expect(file(a).broker).toBe("tpartner");
    expect(file(b).broker).toBe("deklarant");
    expect(st.docs[appointment(a).doc!].holder).toBe("tpartner");
    expect(st.docs[appointment(b).doc!].holder).toBe("deklarant");
    // a brokerage the importer hasn't appointed isn't chosen: its appointment is signed first
    const c = COMMANDS.createShipment(st, imp, withProducts(FILE)) as string;
    expect(code(() => COMMANDS.chooseBroker(st, imp, c, "deklarant", true))).toBe("not_appointed");
    // and only the importer chooses
    expect(code(() => COMMANDS.chooseBroker(st, broker, c, "tpartner", true))).toBe("not_for_this_workspace");
  });

  it("the file goes to another of its brokers, with that broker's appointment", () => {
    const a = COMMANDS.createShipment(st, yugstroy, withProducts({ ...FILE, broker: "tpartner" })) as string;
    COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-kozlova" }, a);
    COMMANDS.chooseBroker(st, yugstroy, a, "deklarant", false);
    COMMANDS.acceptShipment(st, { org: "deklarant", person: Object.values(st.people).find((p) => p.org === "deklarant")!.id }, a);
    expect(file(a).broker).toBe("deklarant");
    expect(st.docs[appointment(a).doc!]).toMatchObject({ holder: "deklarant", number: "" });
  });

  it("a file shared with customs that changes broker sends on the new broker's appointment only, the earlier one replaced", () => {
    // (a broker changed after the first had accepted: both appointments went to customs, 9 November)
    const deklarant = { org: "deklarant", person: Object.values(st.people).find((p) => p.org === "deklarant")!.id };
    const a = COMMANDS.createShipment(st, yugstroy, withProducts({ ...FILE, broker: "tpartner", share: true })) as string;
    COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-kozlova" }, a);
    // (the file has reached customs: it is sent what it uses as it comes)
    file(a).customs = { ...file(a).customs, shared: true, reachedAt: AT };
    const first = appointment(a).doc!;
    COMMANDS.chooseBroker(st, yugstroy, a, "deklarant", true);
    COMMANDS.acceptShipment(st, deklarant, a);
    const second = appointment(a).doc!;
    expect(st.docs[second]).toMatchObject({ holder: "deklarant", supersedes: first, version: 2 });
    const sent = (releasePlan(st, file(a))?.docs ?? []).filter((d) => st.docs[d].type === "MANDATE");
    expect(sent).toEqual([second]);
    expect(currentDocs(st, file(a))).not.toContain(first);
    // back to the broker it had before: a new copy of its appointment, the two before it replaced
    COMMANDS.chooseBroker(st, yugstroy, a, "tpartner", true);
    COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-kozlova" }, a);
    const third = appointment(a).doc!;
    expect(third).not.toBe(first);
    expect(st.docs[third]).toMatchObject({ holder: "tpartner", supersedes: second, version: 3 });
    expect(currentDocs(st, file(a)).filter((d) => st.docs[d].type === "MANDATE")).toEqual([third]);
  });

  it("the broker the file was taken from is told in the shipment's own e-mails, sent to its desk, not to a file it no longer opens", () => {
    const deklarant = { org: "deklarant", person: Object.values(st.people).find((p) => p.org === "deklarant")!.id };
    const a = COMMANDS.createShipment(st, yugstroy, withProducts({ ...FILE, broker: "tpartner" })) as string;
    COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-kozlova" }, a);
    COMMANDS.chooseBroker(st, yugstroy, a, "deklarant", false);
    const n = st.mails.length;
    COMMANDS.acceptShipment(st, deklarant, a);
    const told = st.mails.slice(0, st.mails.length - n).filter((m) => m.to === "tpartner");
    expect(told.length).toBeGreaterThan(0);
    expect(told.every((m) => m.shipment === a && m.href === "/broker/" && m.kind === "appointment_answered" && /gave the shipment to a new broker · /.test(m.subject.en))).toBe(true);
  });

  it("a broker named by the party arranging the clearance that is the importer's broker already is asked at once", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...FILE, clearance: { as: "forwarder", org: "severput" } })) as string;
    COMMANDS.nameBroker(st, { org: "severput", person: "p-smirnov" }, id, "tpartner");
    expect(file(id)).toMatchObject({ awaitingBroker: "tpartner" });
    expect(file(id).brokerAskedAt).toBeTruthy();
    COMMANDS.acceptShipment(st, broker, id);
    expect(file(id).broker).toBe("tpartner");
    expect(isOpen(appointment(id))).toBe(false);
  });

  it("an appointment that ends takes the broker off the files, whose copy is no longer theirs", () => {
    const a = COMMANDS.createShipment(st, imp, withProducts({ ...FILE, broker: "tpartner" })) as string;
    COMMANDS.acceptShipment(st, broker, a);
    const m = st.mandates.find((x) => x.importer === "gorizont" && x.broker === "tpartner")!;
    // (a second file whose declaration the broker signed and hadn't recorded filed: QA WL-13)
    const b = COMMANDS.createShipment(st, imp, withProducts({ ...FILE, broker: "tpartner" })) as string;
    COMMANDS.acceptShipment(st, broker, b);
    Object.assign(file(b).declaration, { state: "approved", approvedBy: broker.person, approvedAt: AT });
    COMMANDS.endMandate(st, imp, m.id);
    expect(file(a).broker).toBeUndefined();
    expect(isOpen(appointment(a))).toBe(true);
    // an ended appointment files nothing: the signed declaration is withdrawn, and the importer chooses another broker
    expect(file(b).broker).toBeUndefined();
    expect(file(b).declaration.state).toBe("not_ready");
    expect(file(b).declaration.approvedAt).toBeUndefined();
    expect(code(() => COMMANDS.recordFiled(st, broker, b, "10228020/011026/0000001"))).toBe("not_the_broker");
    expect(code(() => COMMANDS.chooseBroker(st, imp, b, "tpartner", false))).toBe("not_appointed");
    expect(file(b).events.some((e) => /approved and hadn't recorded filed is withdrawn/.test(e.action.en))).toBe(true);
  });

  it("a file given to another broker doesn't carry the first broker's draft declaration (A7-02)", () => {
    const id = COMMANDS.createShipment(st, yugstroy, withProducts({ ...FILE, broker: "tpartner" })) as string;
    COMMANDS.appointBroker(st, yugstroy, "tpartner", true, id);
    COMMANDS.acceptShipment(st, broker, id);
    Object.assign(file(id).declaration, { state: "draft", preparedBy: broker.person, preparedAt: AT });
    COMMANDS.correctDetails(st, yugstroy, id, { broker: "deklarant" });
    COMMANDS.acceptShipment(st, { org: "deklarant", person: "p-belov" }, id);
    expect(file(id).broker).toBe("deklarant");
    expect(file(id).declaration).toMatchObject({ state: "not_ready" });
    expect(file(id).declaration.preparedBy).toBeUndefined();
  });

  it("a brokerage ends its appointment while a file waits for its answer: the file waits for another, and the importer is told (manual run E2)", () => {
    const a = COMMANDS.createShipment(st, imp, withProducts({ ...FILE, broker: "tpartner" })) as string;
    expect(file(a).awaitingBroker).toBe("tpartner");
    const m = st.mandates.find((x) => x.importer === "gorizont" && x.broker === "tpartner")!;
    st.mails.length = 0;
    COMMANDS.endMandate(st, broker, m.id);
    expect(file(a).awaitingBroker).toBeUndefined();
    // (the file lost its broker with nothing on it, nor to the importer)
    expect(file(a).events.some((e) => /is no longer asked to clear the file: its appointment ended/.test(e.action.en))).toBe(true);
    const told = st.mails.filter((x) => x.to === "gorizont");
    // (to choose another broker: on its desk, and in the day's e-mail)
    expect(st.notices.some((x) => x.org === "gorizont" && x.shipment === a && x.title.en === `Choose a broker for ${a}`)).toBe(true);
    expect(told.some((x) => x.kind === "appointment_answered" && /ended its appointment as your customs broker/.test(x.subject.en))).toBe(true);
  });

  // (readiness audit R2-35: the client was asked to name a supplier the broker named a minute later; the broker names it,
  // as it runs the rest of its client's file: the owner, 21 December)
  it("the client of a file its broker opens is told of it, never asked to name the supplier", () => {
    const { exporter: _e, ...rest } = FILE;
    const title = (id: string) => st.mails.find((x) => x.to === "gorizont" && x.shipment === id && x.kind === "new_file")!.subject.en;
    for (const d of [FILE, rest]) expect(title(COMMANDS.createShipment(st, broker, withProducts({ ...d, importer: "gorizont" })) as string)).toMatch(/^Tamozhenny Partner opened a file for you · /);
  });

  it("a broker runs its client's file alone, under its appointment in force: opens it, names the supplier, sends the client's documents (the owner, 15 December)", () => {
    const { exporter: _e, ...rest } = FILE;
    // with no appointment from the importer, no file
    expect(code(() => COMMANDS.createShipment(st, broker, withProducts({ ...rest, importer: "kap" })))).toBe("client_opens");
    // a client recorded from the broker's contract signed outside Sila: in force at once, the client off Sila; one on
    // Sila appoints its broker there
    const client = COMMANDS.recordClient(st, broker, { name: "ООО «Северный ветер»", inn: "7701234560", kpp: "770101001", ogrn: "1027700132195", address: "Москва, ул. Тверская, д. 7", contract: { no: "ТП-17/26", on: "2026-09-01" } });
    expect(st.orgs[client]).toMatchObject({ member: false, profile: "importer", city: { en: "Москва, ул. Тверская, д. 7" }, ids: { customsCode: "7701234560", kpp: "770101001", cr: "1027700132195" } });
    expect(code(() => COMMANDS.recordClient(st, broker, { name: "Y", inn: "7702234563", ogrn: "10277", address: "Москва", contract: { no: "1", on: "2026-09-01" } }))).toBe("bad_ogrn");
    expect(code(() => COMMANDS.recordClient(st, broker, { name: "Z", inn: "7702234568", ogrn: "1027700132195", address: "Москва", contract: { no: "1", on: "2026-09-01" } }))).toBe("bad_inn");
    expect(inForce(st, client, "tpartner")).toBe(true);
    // a client is one company on the broker's desk however often it is added: invited, then recorded under its contract,
    // by its e-mail or its name with quotes and case aside; another name and e-mail is another client
    const asked = COMMANDS.inviteClient(st, broker, "ООО Заря", "zarya@client.example") as string;
    expect(COMMANDS.recordClient(st, broker, { name: "ооо «ЗАРЯ»" })).toBe(asked);
    expect(st.mandates.filter((m) => m.importer === asked && m.broker === "tpartner").map((m) => m.state)).toEqual(["active"]);
    expect(COMMANDS.inviteClient(st, broker, "Заря", "zarya@client.example")).toBe(asked);
    expect(COMMANDS.recordClient(st, broker, { name: "ООО «Северный ветер»" })).toBe(client);
    expect(COMMANDS.recordClient(st, broker, { name: "ООО «Рассвет»", email: "rassvet@client.example" })).not.toBe(asked);
    expect(code(() => COMMANDS.recordClient(st, broker, { name: "Горизонт", inn: "7714052367", ogrn: "1027700132195", address: "Москва", contract: { no: "1", on: "2026-09-01" } }))).toBe("client_on_sila");
    expect(code(() => COMMANDS.recordClient(st, imp, { name: "X", inn: "7701234568", ogrn: "1027700132195", address: "Москва", contract: { no: "1", on: "2026-09-01" } }))).toBe("not_for_this_workspace");
    // the broker opens the file: it is the file's broker, and the file holds its contract as the appointment
    const id = COMMANDS.createShipment(st, broker, withProducts({ ...rest, importer: client })) as string;
    expect(file(id)).toMatchObject({ importer: client, broker: "tpartner", createdBy: "tpartner" });
    expect(st.docs[appointment(id).doc!]).toMatchObject({ number: "ТП-17/26", date: "2026-09-01", submittedBy: "tpartner", addedFor: client, holder: "tpartner" });
    // it names the supplier, and sends the client's own document as received from it
    COMMANDS.nameSupplier(st, broker, id, "ningbo");
    expect(file(id).exporter).toBe("ningbo");
    const contract = file(id).checklist.find((i) => i.type === "CONTRACT")!;
    expect(contract.owner).toBe(client);
    COMMANDS.submitDocument(st, broker, id, contract.key, { name: "contract.pdf", size: 1, sha256: "c".repeat(64) }, "member", undefined, { number: "SV-NB-2026/04", date: "2026-08-20" } as never);
    expect(st.docs[contract.doc!]).toMatchObject({ submittedBy: "tpartner", issuer: client, addedFor: client });
    // the broker runs the file in the client's place: what the supplier sends is with it at once, nothing waits for the
    // client to send it on (manual broker run, 15 December: the declaration waited on the client off Sila)
    expect(runsForClient(st, file(id))).toBe(true);
    // (and the broker marks the release: the client is off Sila; manual run AU4 F14)
    expect(importerSide(st, file(id))).toBe("tpartner");
    // (so it sends what its client owes, and adds a document good to add itself, not asking the client: the real shipments' run)
    expect([sendsAsOwner(st, file(id), "tpartner", client), sendsAsOwner(st, file(id), "tpartner", "ningbo"), sendsAsOwner(st, file(id), client, client)]).toEqual([true, false, true]);
    // (and sends it to the post before arrival, the client having no switch of its own: audit RA2 file 10)
    expect(canShare(st, broker, file(id))).toBe(true);
    const seller = Object.values(st.people).find((p) => p.org === "ningbo" && !p.left)!;
    const pro = file(id).checklist.find((i) => i.type === "PROFORMA" && i.owner === "ningbo")!;
    COMMANDS.submitDocument(st, { org: "ningbo", person: seller.id }, id, pro.key, { name: "pi.pdf", size: 1, sha256: "d".repeat(64) }, "member", undefined, { number: "PI-1", date: "2026-08-21" } as never);
    expect(seesDoc(st, file(id), "tpartner", file(id).checklist.find((i) => i.key === pro.key)!.doc!)).toBe(true);
    expect(releasePlan(st, file(id))).toBeUndefined();
    // the client opens its own too, the broker it appointed on Sila taking the file once it accepts
    const own = COMMANDS.createShipment(st, imp, withProducts({ ...FILE, broker: "tpartner" })) as string;
    expect(file(own)).toMatchObject({ importer: "gorizont", createdBy: "gorizont", awaitingBroker: "tpartner" });
    expect(runsForClient(st, file(own))).toBe(false);
    expect(importerSide(st, file(own))).toBe("gorizont");
    expect(sendsAsOwner(st, file(own), "tpartner", "gorizont")).toBe(false);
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
    const before = mailsTo("tpartner").length;
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...FILE, broker: "tpartner" })) as string;
    const sent = mailsTo("tpartner").slice(0, mailsTo("tpartner").length - before);
    expect(sent.length).toBeGreaterThan(0);
    expect(sent.map((m) => m.kind)).not.toContain("new_file");
    expect(sent.every((m) => m.kind === "appointment_asked" && m.shipment === id)).toBe(true);
    expect(st.notices.filter((n) => n.org === "tpartner" && n.href.includes(id) && /^New file from/.test(n.title.en))).toHaveLength(0);
  });

  it("an importer whose own broker is named by the arranger is told so, not asked to sign (Y4-e)", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...FILE, clearance: { as: "forwarder", org: "severput" } })) as string;
    COMMANDS.nameBroker(st, { org: "severput", person: "p-smirnov" }, id, "tpartner");
    // (told on its desk, and in the day's e-mail: there is nothing for it to sign)
    expect(st.notices.some((n) => n.org === "gorizont" && n.shipment === id && /named Tamozhenny Partner|named .*to clear/.test(n.title.en))).toBe(true);
    expect(mailsTo("gorizont").filter((m) => m.shipment === id).map((m) => m.kind)).not.toContain("broker_named");
  });

  it("the arranger reads that a broker the importer appointed takes the shipment at once, and a reason typed with its stop ends once (Y3-d, Y3-e)", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...FILE, clearance: { as: "forwarder", org: "severput" } })) as string;
    const asked = planOf("severput", "p-smirnov", id);
    expect(asked.body).not.toMatch(/signs its appointment/);
    expect(asked.body).toMatch(/appointed already takes the shipment once it accepts/);
    COMMANDS.nameBroker(st, { org: "severput", person: "p-smirnov" }, id, "tpartner");
    COMMANDS.declineShipment(st, broker, id, "No capacity that week.");
    const after = planOf("severput", "p-smirnov", id);
    expect(after.body).toMatch(/^"No capacity that week\." Name a new brokerage\./);
    const notice = st.notices.find((n) => n.org === "gorizont" && /declined shipment/.test(n.title.en))!;
    expect(notice.body.en).toMatch(/Their reason: No capacity that week\.$/);
    // the importer, waiting on the arranger: nothing said of signing for a broker it appointed
    expect(planOf("gorizont", "p-sokolova", id).body).not.toMatch(/you sign its appointment for this shipment/);
  });

  it("a seller left the clearance under DDP hears of it with its order, in one e-mail (Y4-a)", () => {
    const before = mailsTo("ningbo").length;
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...FILE, incoterm: "DDP Russia", clearance: { as: "supplier" } })) as string;
    const sent = mailsTo("ningbo").slice(0, mailsTo("ningbo").length - before).filter((m) => m.shipment === id);
    const people = new Set(sent.map((m) => m.person));
    expect(sent.length).toBe(people.size);
    expect(sent.every((m) => m.kind === "order")).toBe(true);
    // (in its line or its list: the order told from its row says it as the order's own line, as its page does)
    expect(`${sent[0].body?.en ?? ""} ${sent[0].lines?.map((l) => l.en).join(" ") ?? ""}`).toMatch(/You arrange the customs clearance too/);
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
