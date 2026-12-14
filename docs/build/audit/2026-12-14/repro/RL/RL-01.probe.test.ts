// RL audit probe (not in any suite): a road file of one item in several consignments under a classification decision;
// what the declaration sheet and box 44 carry. Run: cd server && npx vitest run --dir <this folder> RL-01.probe
import { beforeAll, beforeEach, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { sheetRows, box44, declItems } from "@core/filing";
import { partsCheck } from "@core/road";
import { checkLaw } from "@core/check-law";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../server/src/core/env";
import { FORM } from "../../../../../../server/test/form";

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, sup = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const pdf = () => ({ name: "doc.pdf", size: 900 });
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

it("parts: the sheet and box 44", () => {
  const id = COMMANDS.createShipment(st, imp, { mode: "land", country: "TR", post: "lvovsky", exporter: "ningbo", currency: "USD", eta: "2026-10-20",
    incoterm: "DAP", codes: ["8414510000"], share: true, broker: "tpartner", payment: "open" } as NewShipment) as string;
  if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
  COMMANDS.setParts(st, imp, id, "several");
  const key = (rule: string) => file(id).checklist.find((i) => i.rule === rule)!.key;
  COMMANDS.submitDocument(st, imp, id, key("B-PARTS-DECISION"), pdf(), "member", undefined, { number: "10013000/150926/КР-0042", date: "2026-09-15", itemCode: "8414510000", validUntil: "2027-09-15" } as Entered);
  FORM.submitDocument(st, broker, id, key("B-PARTS-NOTICE"), pdf(), "member", undefined, { number: "УВ-1", date: "2026-09-20", decisionNo: "10013000/150926/КР-0042" } as Entered);
  const line = (desc: string, ru: string, value: number) => ({ hs: "8414510000", desc: { en: desc, ru }, qty: 1, unit: "pcs", unitPrice: value, value, origin: "TR", packages: 1, grossKg: 500, netKg: 450 });
  const inv = file(id).checklist.find((i) => i.type === "INV")!.key;
  FORM.submitDocument(st, sup, id, inv, pdf(), "link", undefined, { number: "INV-A", currency: "USD", incoterm: "DAP", total: 1500, lines: [line("Press frame", "Рама пресса", 1000), line("Hydraulic unit", "Гидроагрегат", 500)] } as Entered);
  const s = file(id);
  console.log("partsCheck:", JSON.stringify(partsCheck(st, s)));
  console.log("checkLaw(parts):", JSON.stringify(checkLaw("parts")), "checkLaw(carriers):", JSON.stringify(checkLaw("carriers")));
  const words = { L: (x: { ru?: string; en: string }) => x.ru ?? x.en, tx: (_en: string, ru: string) => ru, lang: "ru" as const };
  for (const r of sheetRows(st, s, st.orgs[s.broker!], words as never)) console.log("SHEET |", r.k, "|", String(r.v).slice(0, 160));
  for (const b of box44(st, s)) console.log("BOX44 |", b.doc.type, "|", b.line.ru);
  console.log("ITEMS:", JSON.stringify(declItems(st, s).map((it) => ({ hs: it.hs, desc: it.desc.ru, lines: it.lines }))));
});
