import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// A5-02: a party on a link with no request yet (a forwarder the supplier named, before anything is asked of it) is
// e-mailed the file's news ("New dates"), and the e-mail has neither its link nor a page: notify() writes the mail with
// `token: req?.token` and no `href`, so the outbox points its button "Open the file" at the site's home page
// (outbox.ts renderMails: `${PUBLIC_URL}${m.href ?? "/"}`) and signs it as to someone working in Sila. Stack A:
// outbox 129 (Pearl Delta, SF-26-01002), 272, 439, 958, 971, 986.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("A5-02: every e-mail to a party on a link opens its file", () => {
  it("the forwarder the supplier named hears of new dates with a way into the file", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: "2026-10-20", eta: "2026-11-20" })) as string;
    const s = file(id);
    if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s.awaitingBroker), id);
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    COMMANDS.nameForwarder(st, actor("ningbo"), id, { name: "Harbourline Logistics Co., Ltd.", email: "ops@harbourline.example", country: "CN" });
    const fwd = file(id).forwarder!;
    COMMANDS.updateDates(st, imp, id, "2026-10-22", "2026-11-25");
    const told = st.mails.filter((m) => m.to === fwd && m.shipment === id && m.subject.en.startsWith("New dates"));
    expect(told.length).toBe(1);
    // its link to the file, or at least the file's page: never the site's home page
    expect(!!told[0].token || !!told[0].href).toBe(true);
  });

  it("but a forwarder whose documents wait for the credit gets no link from the news, nor the e-mail (release run of 8 December)", () => {
    const fwd = COMMANDS.inviteOrg(st, imp, "Ningbo Ocean Link Logistics", "CN", "ops@oceanlink.example", "forwarder") as string;
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "RUB", incoterm: "FOB",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "lc", billKind: "paper", forwarder: fwd })) as string;
    const s = file(id);
    if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s.awaitingBroker), id);
    COMMANDS.updateDates(st, imp, id, "2026-10-22", "2026-11-25");
    expect(st.requests.some((r) => r.shipment === id && r.to === fwd)).toBe(false);
    expect(st.mails.some((m) => m.to === fwd && m.shipment === id)).toBe(false);
  });
});
