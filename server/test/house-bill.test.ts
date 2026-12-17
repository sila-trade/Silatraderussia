import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { deliveryOrderFirstWords } from "@core/broker-words";
import { agentsFor } from "@core/carrier";
import { agentPickerWords, nameAgentWords } from "@core/checklist-words";
import { agentOf, underHouseBill, unnamedIssuer } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Under a forwarder's house bill (LCL, a shared container) the forwarder's agent at the port of discharge takes the goods
// from the line against the master bill and releases them to the consignee against the house bill: the delivery order
// is asked of the forwarder's side, not of the line's shipping agent (engine.ts underHouseBill, agentOf).

const AT = "2026-11-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t && !i.question)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000 });
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo",
  codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: "2026-12-05", eta: "2026-12-30", ...more,
}) as NewShipment) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false }); st = seed(AT);
  // a consolidator at origin, which issues its own house bills
  st.orgs.nbcon = { ...st.orgs.severput, id: "nbcon", country: "CN", name: { en: "Ningbo Consol Logistics" }, short: { en: "Ningbo Consol" }, email: "ops@nbconsol.cn" };
  st.people["p-nbcon"] = { ...Object.values(st.people).find((p) => p.org === "severput")!, id: "p-nbcon", org: "nbcon", email: "ops@nbconsol.cn" };
});

describe("the delivery order under a forwarder's house bill", () => {
  it("is the carrier's agent's until a forwarder's bill is in, then the forwarder's agent's", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", forwarder: "nbcon", currency: "USD", incoterm: "FOB Ningbo",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: "2026-12-05", eta: "2026-12-30" }) as NewShipment) as string;
    expect(underHouseBill(st, file(id))).toBe(false);
    // (the bill is the forwarder's to send: its own house bill is expected, and the agent it names is told so as it
    // comes in; run J, 10 November, where the agent was told "the airline's cargo agent")
    expect(agentOf(st, file(id)).en).toBe("the forwarder's agent at the port");
    FORM.submitDocument(st, { org: "nbcon", person: "p-nbcon" }, id, item(id, "BL").key, pdf("hbl"), "link", undefined, { number: "NBCHB2611" });
    expect(underHouseBill(st, file(id))).toBe(true);
    expect(agentOf(st, file(id))).toEqual({ en: "the forwarder's agent at the port" });
    expect(nameAgentWords(st, file(id)).en).toBe("Name the forwarder's agent at the port");
    expect(agentPickerWords(st, file(id)).en).toBe("The forwarder's agent at the port of discharge");
    expect(deliveryOrderFirstWords(st, file(id)).en).toContain("which the forwarder's agent at the port issues");
    // the forwarders here are offered beside the shipping agents, the consolidator abroad not among them
    const offered = agentsFor(st, "sea", file(id)).map((x) => x.org.id);
    expect(offered).toContain("severput");
    expect(offered).not.toContain("nbcon");
  });

  it("names the agent as the open delivery order's issuer until the file names one", () => {
    const id = open(), dlv = () => item(id, "DO");
    expect(unnamedIssuer(st, file(id), dlv())).toEqual(agentOf(st, file(id)));
    file(id).agent = "severput";
    expect(unnamedIssuer(st, file(id), dlv())).toBeUndefined();
    expect(unnamedIssuer(st, file(id), item(id, "PROFORMA"))).toBeUndefined();
  });

  it("puts the forwarder on the file first where it is in Russia, and the carrier on the bill first otherwise", () => {
    const id = open({ forwarder: "severput" });
    FORM.submitDocument(st, { org: "severput", person: Object.values(st.people).find((p) => p.org === "severput")!.id }, id, item(id, "BL").key, pdf("hbl2"), "link", undefined, { number: "WAFHB2611" });
    expect(underHouseBill(st, file(id))).toBe(true);
    expect(agentsFor(st, "sea", file(id))[0]).toMatchObject({ org: { id: "severput" }, label: { en: "Severny Put Logistics (issued the house bill)" } });
    // a line's own bill: the line's agents only
    const line = open();
    expect(underHouseBill(st, file(line))).toBe(false);
    expect(agentsFor(st, "sea", file(line)).every((x) => x.org.kind === "carrier")).toBe(true);
  });
  it("puts the carrier named on the bill being entered first, before the bill is on the file (run K)", () => {
    const line = open();
    // (a second line here, after the first in the list)
    const gma = agentsFor(st, "sea", file(line))[0].org;
    st.orgs.zline = { ...gma, id: "zline", name: { en: "Zubara Container Line" }, short: { en: "Zubara Line" } };
    const listed = agentsFor(st, "sea", file(line));
    const last = listed[listed.length - 1].org;
    expect(listed[0].org.id).not.toBe(last.id);
    expect(agentsFor(st, "sea", file(line), ` ${last.name.en} `)[0]).toEqual({ org: last, label: { en: `${last.short.en} (the carrier)` } });
    // (a name that is no carrier's changes nothing)
    expect(agentsFor(st, "sea", file(line), "Someone Unknown Lines").map((x) => x.org.id)).toEqual(listed.map((x) => x.org.id));
  });
});
