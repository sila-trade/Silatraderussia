// TF repro (not part of any suite): case 1 and 16, paid in advance through a payment agent, as 72% of importers pay
// China now: the importer pays the agent in roubles under an agency contract, the agent pays the seller in yuan from
// its own account. What Sila's advance check says of the importer's own bank's payment order.
// Run: cd <stand>/server && npx vitest run --root . --dir <this folder> agent-pay
import { appendFileSync } from "node:fs";
import { beforeAll, beforeEach, describe, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { runChecks } from "@core/engine";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/src/core/env";
import { withProducts } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/test/products";
import { FORM } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/test/form";
const OUT = "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/run/agent-pay.out";
const log = (x: string) => appendFileSync(OUT, x + "\n");
const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });
describe("advance through a payment agent", () => {
  it("the importer's own payment order: roubles, to the agent's account", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "vladivostok", exporter: "ningbo", currency: "CNY", incoterm: "FOB Shanghai",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "advance", billKind: "swb", forwarder: "severput" })) as string;
    COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    COMMANDS.answerOrder(st, seller, id, true);
    FORM.submitDocument(st, seller, id, item(id, "PROFORMA").key, pdf("pf"), "link", undefined, { number: "PI-1", currency: "CNY", total: 154800, payAccount: "6222 0212 3456 7890" });
    FORM.submitDocument(st, imp, id, item(id, "SETTLE").key, pdf("pp"), "member", undefined, { number: "ПП-418", currency: "RUB", total: 1_750_000, payAccount: "40702810900000012345" });
    const checks = runChecks(st, file(id)).filter((c) => /transfer/i.test(String(c.key)));
    for (const c of checks) log(`${c.key} ${c.state}\n  en: ${c.label.en} :: ${c.detail.en}\n  ru: ${c.label.ru} :: ${c.detail.ru}`);
    log(`SETTLE item: ${JSON.stringify({ owner: item(id, "SETTLE").owner, doc: !!item(id, "SETTLE").doc })}`);
  });
});
