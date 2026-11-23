import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { planFor } from "@core/plan";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { FORM } from "./form";
import { initialsOf, isolateNames, setLatinNames } from "../../web/src/lib/i18n";

// The fixes from the second round of by-hand runs on the local copy (22 November on): each finding held here
// (runs2 logs; docs/build/MANUAL-RUNS-LOG.md, round 2).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const open = (more: Record<string, unknown> = {}) => {
  const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
    codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", ...more }) as string;
  const s = file(id);
  if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s.awaitingBroker), id);
  return id;
};
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const send = (id: string, t: string, fields: Record<string, unknown>) => {
  const it = file(id).checklist.find((i) => i.type === t)!;
  FORM.submitDocument(st, actor(it.owner), id, it.key, pdf(`${t}-${id}`), "link", undefined, fields as never);
};
const lamps = { hs: "9405420039", desc: { en: "LED lamps", ar: "مصابيح ليد" }, qty: 1000, unit: "PCE", unitPrice: 10, value: 10_000, origin: "CN", packages: 100, grossKg: 2000, netKg: 1800 };
const words = { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (en: string) => en };
const planOf = (org: string, id: string) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, Date.parse(AT), words as never)!;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("run 1: the broker's lead while the supplier hasn't accepted the order (R1-F1)", () => {
  it("open account: \"Waiting for … to accept the order\", not its proforma invoice; once accepted, the proforma", () => {
    // (tableware, which needs no conformity document: lamps carry the importer's certificate of conformity under
    // ТР ТС 004/2011, which it owes from the start and which leads until it is in)
    const id = open({ codes: ["6911100000"] });
    const before = planOf("tpartner", id);
    expect(before.title).toMatch(/^Waiting for Ningbo Everbright Lighting(?: Co\., Ltd\.)? to accept the order$/);
    expect(before.title).not.toMatch(/proforma/i);
    expect(before.body).toMatch(/^Sent today\. The file moves on once it is accepted\. There is nothing for you to do until then\.$/);
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    expect(planOf("tpartner", id).title).toMatch(/proforma invoice/);
  });
});

describe("run 1: the supplier's overdue reminder names the documents in full, the goods once (R1-F2)", () => {
  it("\"Commercial invoice, bill of lading\", never \"Invoice, B/L · <goods>\" above the e-mail's own goods line", () => {
    const id = open();
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    send(id, "PROFORMA", { number: "PI-1", currency: "USD", incoterm: "CFR Saint Petersburg", total: 10_000, lines: [lamps] });
    for (const i of file(id).checklist) if (i.owner === "ningbo" && i.type !== "PROFORMA") i.dueAt = "2026-09-25T00:00:00.000Z";
    COMMANDS.remindDue(st, actor("gorizont"));
    const told = st.notices.filter((n) => n.org === "ningbo" && /overdue on/.test(n.title.en));
    expect(told.length).toBe(1);
    expect(told[0].body.en).toBe("Commercial invoice, bill of lading");
    expect(told[0].body.ar).not.toContain(file(id).goods.ar);
  });
});

describe("run 1: the line's request names who asks what (R1-F3)", () => {
  it("the supplier asks for the bill; the delivery order is the line's own to issue, never asked by the supplier", () => {
    const id = open();
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    COMMANDS.askLine(st, actor("ningbo"), id, "pearl");
    const told = st.notices.filter((n) => n.org === "pearl" && /bill of lading/.test(n.title.en));
    expect(told.length).toBe(1);
    expect(told[0].title.en).toMatch(/asks you to send the bill of lading; you also issue the delivery order once the goods arrive$/);
    expect(told[0].title.en).not.toMatch(/asks you to .*and to issue the delivery order/);
    expect(told[0].title.ar).toMatch(/، وتُصدرون أيضاً إذن التسليم عند وصول البضاعة$/);
  });
});

describe("run 1: an avatar's letters on an Arabic screen (R1-F4)", () => {
  it("a Latin name set apart in an Arabic sentence is \"NE\", never \"E\"", () => {
    expect(initialsOf("\u2068Ningbo Everbright Lighting Co., Ltd.\u2069")).toBe("NE");
    expect(initialsOf("Oazis Customs Clearance", true)).toBe("OC");
    expect(initialsOf("خالد المطيري", true)).toBe("خم");
    setLatinNames(["Ningbo Everbright Lighting Co., Ltd."]);
    expect(initialsOf(isolateNames("Ningbo Everbright Lighting Co., Ltd."))).toBe("NE");
    setLatinNames([]);
  });
});
