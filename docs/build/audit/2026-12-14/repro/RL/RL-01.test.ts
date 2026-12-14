// RL-01 repro (red while the defect stands): one item imported in parts in several consignments under a classification
// decision (ТК ЕАЭС ст. 117 п. 3; Порядок заполнения ДТ, Решение КТС № 257 в действующей редакции, разд. X.2 п. 41.5–41.8).
// The sheet should name box 7 (ОКТ/ЗПК), box 44 should carry the decision and the notification, and box 31 should number
// the components "1 / 1.1". Run: cd server && npx vitest run --dir <this folder> RL-01
import { beforeAll, beforeEach, expect, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { sheetRows, box44 } from "@core/filing";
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

function partsFile() {
  const id = COMMANDS.createShipment(st, imp, { mode: "land", country: "TR", post: "lvovsky", exporter: "ningbo", currency: "USD", eta: "2026-10-20",
    incoterm: "DAP", codes: ["8414510000"], share: true, broker: "tpartner", payment: "open" } as NewShipment) as string;
  if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
  COMMANDS.setParts(st, imp, id, "several");
  const key = (rule: string) => file(id).checklist.find((i) => i.rule === rule)!.key;
  COMMANDS.submitDocument(st, imp, id, key("B-PARTS-DECISION"), pdf(), "member", undefined, { number: "10013000/150926/КР-0042", date: "2026-09-15", itemCode: "8414510000", validUntil: "2027-09-15" } as Entered);
  FORM.submitDocument(st, broker, id, key("B-PARTS-NOTICE"), pdf(), "member", undefined, { number: "УВ-1", date: "2026-09-20", decisionNo: "10013000/150926/КР-0042" } as Entered);
  const line = (en: string, ru: string, value: number) => ({ hs: "8414510000", desc: { en, ru }, qty: 1, unit: "pcs", unitPrice: value, value, origin: "TR", packages: 1, grossKg: 500, netKg: 450 });
  const inv = file(id).checklist.find((i) => i.type === "INV")!.key;
  FORM.submitDocument(st, sup, id, inv, pdf(), "link", undefined, { number: "INV-A", currency: "USD", incoterm: "DAP", total: 1500, lines: [line("Press frame", "Рама пресса", 1000), line("Hydraulic unit", "Гидроагрегат", 500)] } as Entered);
  return file(id);
}
const words = { L: (x: { ru?: string; en: string }) => x.ru ?? x.en, tx: (_en: string, ru: string) => ru, lang: "ru" as const };

it("box 44 carries the classification decision and the notification (п. 41.7)", () => {
  const s = partsFile();
  const lines = box44(st, s).map((b) => b.line.ru).join("\n");
  expect(lines).toContain("10013000/150926/КР-0042");
  expect(lines).toContain("УВ-1");
});

it("the sheet names box 7 for a component's declaration (ОКТ / ЗПК, п. 41.5)", () => {
  const s = partsFile();
  const rows = sheetRows(st, s, st.orgs[s.broker!], words as never).map((r) => `${r.k} ${String(r.v)}`).join("\n");
  expect(rows).toMatch(/ОКТ|ЗПК|ПКТ/);
});
