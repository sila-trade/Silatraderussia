import { beforeEach, describe, expect, it, onTestFinished } from "vitest";
import { COMMANDS } from "@core/actions";
import { handChecks } from "@core/review";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { papersFor } from "@core/catalog";

// The workflow's e-mails (mail.ts): each event someone has to act on or know at once reaches the people it is for by
// e-mail, with its own kind (what they are asked to do, the button), and the day's e-mail leaves it out. Parties on a
// link get theirs with the link.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const fresh = (before: number) => st.mails.slice(0, st.mails.length - before);

beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });
/** The papers a company gives registering's second step (catalog: papersFor), each with its file and number. */
const givePapers = (st: State, a: { org: string; person: string }) => {
  const o = st.orgs[a.org];
  for (const t of papersFor(o))
    COMMANDS.addPaper(st, a, t, { name: `${t}.pdf`, size: 40_000, sha256: t.toLowerCase().padEnd(64, "0").replace(/[^0-9a-f]/g, "a") }, { number: `${t}-${a.org.slice(-4)}`, validUntil: "2027-09-30T00:00:00.000Z" });
};


describe("an importer bringing its customs broker to Sila", () => {
  it("invites it by e-mail, hears when it has registered, and appoints it: each step its own e-mail", () => {
    const before = st.mails.length;
    const broker = COMMANDS.inviteBroker(st, imp, "Rodnik Customs Brokerage", "ops@rodnik-brokers.ru")!;
    expect(st.orgs[broker]).toMatchObject({ kind: "broker", member: false, verified: "unverified" });
    expect(st.mandates.find((m) => m.importer === "gorizont" && m.broker === broker)).toMatchObject({ state: "pending" });
    expect(fresh(before)).toEqual([expect.objectContaining({ to: broker, email: "ops@rodnik-brokers.ru", kind: "invite_broker", href: `/register/?invite=${broker}` })]);
    // the same brokerage again is the same record; one on Sila already, by its e-mail or its people's, is added
    // without an invitation, its appointment waiting for the importer's signature; one appointed already isn't again
    expect(COMMANDS.inviteBroker(st, imp, "Rodnik", "OPS@rodnik-brokers.ru")).toBe(broker);
    const sent = st.mails.length;
    const staff = Object.values(st.people).find((p) => p.org === "deklarant" && p.email)!;
    expect(COMMANDS.inviteBroker(st, imp, "Bahar", staff.email!.toUpperCase())).toBe("deklarant");
    expect(st.mails.length).toBe(sent);
    expect(st.mandates.filter((m) => m.importer === "gorizont" && m.broker === "deklarant" && m.state === "pending")).toHaveLength(1);
    expect(() => COMMANDS.inviteBroker(st, imp, "Tamozhenny Partner", st.orgs.tpartner.email)).toThrow(expect.objectContaining({ code: "already_your_broker" }));
    expect(() => COMMANDS.inviteBroker(st, { org: "tpartner", person: "p-orlov" }, "X", "x@y.ru")).toThrow(expect.objectContaining({ code: "not_importer" }));

    // it registers from its link, into the company the importer created; the importer is e-mailed to sign
    const n = st.mails.length;
    const reg = COMMANDS.registerCompany(st, null, { kind: "broker", name: "Rodnik Customs Brokerage", cr: "CR-77101", city: "Russia", email: "ops@rodnik-brokers.ru", licence: "0384/00",
      person: { name: "Yuri Rogov", role: "Licensed broker", email: "volkov@rodnik-brokers.ru" } }, broker);
    expect(reg.org).toBe(broker);
    expect(st.orgs[broker]).toMatchObject({ member: true, verified: "pending" });
    const told = fresh(n).filter((m) => m.to === "gorizont");
    expect(told.length).toBeGreaterThan(0);
    expect(told.every((m) => m.kind === "registered" && m.href === "/trade/partners/" && !!m.person && !!m.email)).toBe(true);
    expect(st.notices.find((x) => x.org === "gorizont" && /registered on Sila/.test(x.title.en))).toMatchObject({ mailed: true });

    // registering's second step: the brokerage's papers; then Sila verifies it
    givePapers(st, { org: broker, person: reg.person });
    const v = st.verifications.find((x) => x.org === broker && !x.person && x.state === "pending_review")!;
    for (const c of handChecks(st, v)) COMMANDS.checkByHand(st, { org: "sila", person: "p-grigorieva" }, v.id, c.key);
    COMMANDS.decideVerification(st, { org: "sila", person: "p-grigorieva" }, v.id, true, "Papers match their issuers");
    // the importer signs the appointment: the broker's people are e-mailed at once, to answer it
    const m2 = st.mails.length;
    COMMANDS.appointBroker(st, imp, broker, true);
    expect(fresh(m2)).toEqual([expect.objectContaining({ to: broker, person: reg.person, email: "volkov@rodnik-brokers.ru", kind: "appointment_asked", href: "/broker/requests/" })]);
    // the broker accepts: the importer's people hear it
    const m3 = st.mails.length;
    COMMANDS.acceptAppointment(st, { org: broker, person: reg.person }, "gorizont");
    const answered = fresh(m3);
    expect(answered.length).toBeGreaterThan(0);
    expect(answered.every((m) => m.to === "gorizont" && m.kind === "appointment_answered")).toBe(true);
  });

  it("appoints it by its e-mail alone, signed as the file opens: once it registers, the appointment and the shipment wait for its answer", () => {
    const s = st.shipments.find((x) => x.importer === "gorizont" && !x.broker && !x.cancelled) ?? st.shipments.find((x) => x.importer === "gorizont" && !x.cancelled)!;
    delete s.broker; delete s.awaitingBroker; delete s.brokerAskedAt;
    const before = st.mails.length;
    const { broker, state } = COMMANDS.appointBrokerByEmail(st, imp, "desk@najd-clearing.ru", true, s.id);
    expect(state).toBe("requested");
    // named by its e-mail until it names itself; invited, the invitation saying the appointment is signed
    expect(st.orgs[broker]).toMatchObject({ kind: "broker", member: false, name: { en: "desk@najd-clearing.ru" } });
    expect(st.mandates.find((m) => m.importer === "gorizont" && m.broker === broker)).toMatchObject({ state: "requested", shareWithCustoms: true });
    expect(s.awaitingBroker).toBe(broker);
    expect(fresh(before)).toEqual([expect.objectContaining({ to: broker, email: "desk@najd-clearing.ru", kind: "invite_broker", subject: expect.objectContaining({ en: expect.stringMatching(/has appointed you as its customs broker/) }) })]);

    // it registers from the invitation, under its own name: the importer hears it is on Sila; the appointment is asked
    // of it once Sila has verified it, as it can't answer before (M33); nothing more to sign
    const n = st.mails.length;
    const reg = COMMANDS.registerCompany(st, null, { kind: "broker", name: "Najd Customs Clearance", cr: "CR-88120", city: "Saint Petersburg", email: "desk@najd-clearing.ru", licence: "CB-3312",
      person: { name: "Saleh Al-Najdi", role: "Licensed broker", email: "saleh@najd-clearing.ru" } }, broker);
    expect(st.orgs[broker].name.en).toBe("Najd Customs Clearance");
    const sent = fresh(n);
    expect(sent.filter((m) => m.kind === "appointment_asked")).toEqual([]);
    expect(sent.filter((m) => m.to === "gorizont").every((m) => m.kind === "registered")).toBe(true);
    expect(st.notices.find((x) => x.org === "gorizont" && /registered on Sila/.test(x.title.en))?.body.en).toMatch(/^It answers your appointment once Sila has verified it: the files waiting for it go to it once it accepts\.$/);

    // verified by Sila: the appointment is asked of it now, by e-mail, with the shipment waiting on it; it accepts, in
    // force, and the shipment is its to take on
    givePapers(st, { org: broker, person: reg.person });
    expect(fresh(n).filter((m) => m.kind === "appointment_asked")).toEqual([]);
    const v = st.verifications.find((x) => x.org === broker && !x.person && x.state === "pending_review")!;
    for (const c of handChecks(st, v)) COMMANDS.checkByHand(st, { org: "sila", person: "p-grigorieva" }, v.id, c.key);
    const k = st.mails.length;
    COMMANDS.decideVerification(st, { org: "sila", person: "p-grigorieva" }, v.id, true, "Papers match their issuers");
    expect(fresh(k)).toContainEqual(expect.objectContaining({ to: broker, person: reg.person, email: "saleh@najd-clearing.ru", kind: "appointment_asked", href: "/broker/requests/",
      lines: [expect.objectContaining({ en: expect.stringContaining(s.id) })] }));
    COMMANDS.acceptAppointment(st, { org: broker, person: reg.person }, "gorizont");
    expect(st.mandates.find((m) => m.importer === "gorizont" && m.broker === broker)?.state).toBe("active");
    expect(s.awaitingBroker === broker || s.broker === broker).toBe(true);
  });

  it("appoints one already on Sila by the e-mail of someone working there, asked at once", () => {
    const staff = Object.values(st.people).find((p) => p.org === "deklarant" && p.email)!;
    const n = st.mails.length;
    expect(COMMANDS.appointBrokerByEmail(st, imp, staff.email!.toUpperCase(), false)).toEqual({ broker: "deklarant", state: "requested" });
    expect(fresh(n).every((m) => m.to === "deklarant" && m.kind === "appointment_asked")).toBe(true);
    // one that is the importer's broker already is appointed again for the shipment, not invited
    expect(COMMANDS.appointBrokerByEmail(st, imp, st.orgs.tpartner.email, true).broker).toBe("tpartner");
  });
});

describe("e-mails for people working in Sila", () => {
  it("go to everyone at the company at once, and the day's e-mail leaves them out", () => {
    const n = st.mails.length;
    COMMANDS.appointBroker(st, imp, "tpartner", true);
    const sent = fresh(n);
    const people = Object.values(st.people).filter((p) => p.org === "tpartner" && !p.left && p.email);
    expect(sent.map((m) => m.person).sort()).toEqual(people.map((p) => p.id).sort());
    expect(sent.every((m) => m.kind === "appointed" && m.href === "/broker/clients/?id=gorizont")).toBe(true);
    // the day's e-mail for the broker doesn't repeat it
    COMMANDS.sendDigests(st, { org: "sila", person: "p-grigorieva" });
    const digests = st.mails.filter((m) => m.kind === "digest" && m.to === "tpartner");
    expect(digests.every((m) => !m.lines?.some((l) => /Appointed by/.test(l.en)))).toBe(true);
  });

  it("a message reaches the other company by e-mail once, until it reads the conversation", () => {
    const n = st.mails.length;
    COMMANDS.sendMessage(st, imp, "tpartner", { en: "Can you check the invoice?", ar: "هل يمكنكم مراجعة الفاتورة؟" }, "SF-26-0412");
    const first = fresh(n);
    expect(first.length).toBeGreaterThan(0);
    expect(first.every((m) => m.to === "tpartner" && m.kind === "message" && m.shipment === "SF-26-0412")).toBe(true);
    const m2 = st.mails.length;
    COMMANDS.sendMessage(st, imp, "tpartner", { en: "And the packing list.", ar: "وقائمة التعبئة." }, "SF-26-0412");
    expect(fresh(m2)).toEqual([]);
  });

  it("a party on a link gets its own kind, with its link", () => {
    // a supplier with no account on Sila works from its link
    const member = st.orgs.ningbo.member;
    st.orgs.ningbo.member = false;
    onTestFinished(() => { st.orgs.ningbo.member = member; });
    const s = st.shipments.find((x) => x.id === "SF-26-0412")!;
    const owed = s.checklist.find((i) => i.owner === "ningbo" && (i.state === "to_submit" || i.state === "needs_correction"));
    if (!owed) return;
    const n = st.mails.length;
    COMMANDS.requestItems(st, imp, s.id, "ningbo", [owed.key]);
    const sent = fresh(n).filter((m) => m.to === "ningbo");
    expect(sent.length).toBeGreaterThan(0);
    expect(sent.every((m) => !!m.token && !m.person && ["documents_asked", "reminder", "request"].includes(m.kind ?? ""))).toBe(true);
  });
});

describe("the day's e-mail", () => {
  // what is new for a company in its workspace: unread notices not e-mailed when they happened
  // (the day's e-mail reads the last three days' news, as the server does: the clock an hour after the news)
  beforeEach(() => { setEnv({ now: () => Date.parse(AT) + 3_600_000 }); });
  const news = (org: string, n: number) => { for (let i = 0; i < n; i++) st.notices.unshift({ id: `N-T${i}`, ws: "trade", org, at: AT, title: { en: `Update ${i + 1}`, ar: `تحديث ${i + 1}` }, body: { en: "On a file", ar: "على ملف" }, href: "/trade/", read: false }); };
  const day = () => { const n = st.mails.length; COMMANDS.sendDigests(st, { org: "sila", person: "p-grigorieva" }); return fresh(n).filter((m) => m.kind === "digest" && m.to === "gorizont"); };
  it("lists twelve things and counts the rest, once, each said once; someone who turned it off gets none until they turn it on", () => {
    for (const n of st.notices.filter((x) => x.org === "gorizont")) n.read = true;
    news("gorizont", 15);
    // the same news twice (a check run again with the same finding) is one thing new
    st.notices.unshift({ ...st.notices[0], id: "N-T0-again" });
    const people = Object.values(st.people).filter((p) => p.org === "gorizont" && !p.left && p.email);
    const first = day();
    expect(first.map((m) => m.person).sort()).toEqual(people.map((p) => p.id).sort());
    for (const m of first) {
      expect(m.lines).toHaveLength(13);
      expect(new Set(m.lines!.map((x) => x.en)).size).toBe(13);
      expect(m.lines!.at(-1)).toEqual({ en: "and 3 more", ar: "و3 أخرى" });
      // the count is of what is new, the three in "and 3 more" too
      expect(m.subject.en).toBe("What's new for you on Sila (15)");
    }
    // nothing new since: no e-mail
    expect(day()).toEqual([]);
    // turned off by one person: the others still get theirs; turned on again, theirs comes too
    COMMANDS.setDigest(st, imp, false, "daily");
    st.notices.unshift({ id: "N-T99", ws: "trade", org: "gorizont", at: new Date(Date.parse(AT) + 1000).toISOString(), title: { en: "Later", ar: "لاحقاً" }, body: { en: "On a file", ar: "على ملف" }, href: "/trade/", read: false });
    expect(day().map((m) => m.person)).not.toContain(imp.person);
    COMMANDS.setDigest(st, imp, true, "daily");
    expect(st.people[imp.person].daily).toBeUndefined();
    // and only one's own setting changes: another company's person isn't touched
    COMMANDS.setDigest(st, { org: "gorizont", person: "p-orlov" }, false, "daily");
    expect(st.people["p-orlov"].daily).not.toBe(false);
  });
});
