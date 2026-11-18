import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { sendTargets } from "@core/policy";
import { seed } from "@core/seed";
import type { Doc, DocType, State } from "@core/types";
import { seesDoc, viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Any company on the file sends any document it sees to any other company on it (the owner, 8 November: "anyone should
// be able to send any document or request any document from anyone"). The recipient sees it from then, its later
// versions too, and is told; the history records who sent what to whom. Customs and the agencies read what the file
// shares with them, and answer through their questions: never sent to, never sending, here.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, seller = { org: "ningbo", person: "p-chen" };
let st: State, n = 0;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const open = () => {
  const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "FOB", payment: "advance", billKind: "paper", share: false, broker: "mirqab", codes: ["940330100000"] }) as string;
  if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, { org: "mirqab", person: "p-khalid" }, id);
  return id;
};
// a document on the file as its sender stated it, in the item it fills
const put = (id: string, type: DocType, by: string, fields: Partial<Doc> = {}) => {
  const s = file(id), d = { id: `D-${type}-${++n}`, type, shipment: id, number: `${type}-${n}`, issuer: by, submittedBy: by, person: by === "gulf" ? "p-fatima" : "p-chen", at: AT, date: AT, version: 1, fingerprint: "x", source: "link", ...fields } as Doc;
  st.docs[d.id] = d;
  const it = s.checklist.find((i) => i.type === type);
  if (it) { it.doc = d.id; it.state = "checked"; } else s.docs.push(d.id);
  if (!s.docs.includes(d.id)) s.docs.push(d.id);
  return d;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("sending a document on to another company on the file", () => {
  it("the importer sends its bank's transfer confirmation to its broker: the broker sees it, and its corrected version, and is told", () => {
    const id = open();
    const tf = put(id, "SETTLE", "gulf", { currency: "USD", total: 1000 });
    // the transfer is between the sale's parties: the broker doesn't see it until it is sent it
    expect(seesDoc(st, file(id), "mirqab", tf.id)).toBe(false);
    expect(sendTargets(st, file(id), imp, tf.id)).toContain("mirqab");
    // never customs: it reads what the file shares with it
    expect(sendTargets(st, file(id), imp, tf.id).some((o) => st.orgs[o]?.kind === "customs" || st.orgs[o]?.kind === "agency")).toBe(false);
    COMMANDS.sendDoc(st, imp, id, tf.id, ["mirqab"]);
    expect(seesDoc(st, file(id), "mirqab", tf.id)).toBe(true);
    expect(sendTargets(st, file(id), imp, tf.id)).not.toContain("mirqab");
    expect(file(id).events.at(-1)!.action.en).toMatch(/^.+ sent the bank transfer confirmation \(MT103\) SETTLE-\d+ to .+$/i);
    expect([...st.notices.filter((x) => x.org === "mirqab").map((x) => x.title.en), ...st.mails.filter((m) => m.to === "mirqab").map((m) => m.subject.en)].some((x) => /sent you the bank transfer confirmation/i.test(x))).toBe(true);
    // the broker's own view holds it; the supplier's doesn't hold the record of what the importer sent its broker
    expect(viewFor(st, "mirqab").shipments.find((s) => s.id === id)!.docs).toContain(tf.id);
    expect(viewFor(st, "ningbo").shipments.find((s) => s.id === id)!.sent).toBeUndefined();
    // a corrected version of the same document reaches it too
    const v2 = put(id, "SETTLE", "gulf", { currency: "USD", total: 1000, version: 2 });
    expect(seesDoc(st, file(id), "mirqab", v2.id)).toBe(true);
  });

  it("the supplier sends its own proforma on to the broker; nobody sends what it doesn't see, nor to a company off the file", () => {
    const id = open();
    const pf = put(id, "PROFORMA", "ningbo", { currency: "USD", total: 1000 });
    const tf = put(id, "SETTLE", "gulf", { currency: "USD", total: 1000 });
    COMMANDS.sendDoc(st, seller, id, pf.id, ["mirqab"]);
    expect(seesDoc(st, file(id), "mirqab", pf.id)).toBe(true);
    // the broker can't send on what it hasn't been sent
    expect(() => COMMANDS.sendDoc(st, { org: "mirqab", person: "p-khalid" }, id, tf.id, ["ningbo"])).toThrow(expect.objectContaining({ code: "not_yours" }));
    // nor anyone to a company not on the file, or to customs
    expect(() => COMMANDS.sendDoc(st, imp, id, tf.id, ["bahar"])).toThrow(expect.objectContaining({ code: "not_on_file" }));
    expect(() => COMMANDS.sendDoc(st, imp, id, tf.id, ["kgac"])).toThrow(expect.objectContaining({ code: "not_on_file" }));
  });
});
