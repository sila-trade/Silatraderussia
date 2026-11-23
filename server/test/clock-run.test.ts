import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The verification plan's stage 3 (VERIFY-PLAN §10, CHECK-PLAN 2.9): the clock run. A file's life with the clock moved
// a day at a time through Sila's daily round (07:00 in Russia): whoever owes a document hears of it from two days before
// it is due, once a day, until it is in; nothing after; nothing on a file cancelled.

const DAY = 86_400_000, START = Date.parse("2026-10-01T04:00:00.000Z"); // 07:00 in Russia
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, round = { org: "sila", person: "system" };
let st: State, now = START;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.question)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.padEnd(64, "0").slice(0, 64) });
const day = (d: number) => new Date(START + d * DAY).toISOString().slice(0, 10);
/** the reminders the round sent to a company about a file (each names its documents by their short names) */
const reminders = (org: string, id: string) => st.notices.filter((n) => n.org === org && n.title.en.includes(id) && /due|overdue|reminder/i.test(`${n.title.en} ${n.body.en}`));

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = START; setEnv({ fabricate: false, now: () => now }); st = seed(new Date(START).toISOString()); });

describe("the clock run", () => {
  it("a supplier owing a document hears from two days before it's due, once a day while it's overdue, and nothing once it's in", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "swb", etd: day(10), eta: day(30) } as NewShipment) as string;
    // (the deal first: its proforma, then the supplier is asked for its shipping documents)
    FORM.submitDocument(st, seller, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1", currency: "USD", total: 1000 } as Entered);
    const dueDay = Math.round((Date.parse(item(id, "INV").dueAt!) - START) / DAY), sentOn = dueDay + 3;
    const days: number[] = [];
    for (let d = 0; d <= 40; d++) {
      now = START + d * DAY;
      const before = reminders("ningbo", id).length;
      COMMANDS.remindDue(st, round);
      const fresh = reminders("ningbo", id).slice(0, reminders("ningbo", id).length - before);
      // (the reminder names its documents in full: manual run 1, round 2, R1-F2)
      if (fresh.some((x) => /^Commercial invoice\b/.test(x.body.en))) days.push(d);
      expect(fresh.length).toBeLessThanOrEqual(1);
      if (d === sentOn) FORM.submitDocument(st, seller, id, item(id, "INV").key, pdf("inv"), "link", undefined,
        { number: "INV-1", currency: "USD", incoterm: "CFR Saint Petersburg", total: 1000, lines: [{ hs: "9405420039", desc: { en: "LED panels", ar: "LED" }, qty: 100, unit: "pcs", unitPrice: 10, value: 1000, origin: "CN", packages: 10, grossKg: 110, netKg: 100 }] } as Entered);
    }
    // the days the invoice was reminded: from two days before its day, every day until it was sent, none after
    expect(days).toEqual(Array.from({ length: sentOn - (dueDay - 2) + 1 }, (_, k) => dueDay - 2 + k));
  });

  it("a file cancelled hears nothing more", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "swb", etd: day(5), eta: day(25) } as NewShipment) as string;
    COMMANDS.cancelShipment(st, imp, id, "test");
    for (let d = 0; d <= 20; d++) { now = START + d * DAY; COMMANDS.remindDue(st, round); }
    expect(reminders("ningbo", id)).toEqual([]);
  });
});
