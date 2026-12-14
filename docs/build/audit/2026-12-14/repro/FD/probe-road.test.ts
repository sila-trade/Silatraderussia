// FD probe (not part of any suite): the road carriage's rows, who they are asked of, and the chain of carriers on real names.
// Run: cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD probe-road
import { appendFileSync } from "node:fs";
import { beforeAll, beforeEach, describe, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { carrierChain, chainCheck } from "@core/road";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../server/src/core/env";

const log = (...x: unknown[]) => appendFileSync(process.env.FD_OUT ?? "/dev/stderr", x.map(String).join(" ") + "\n");
const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const pdf = () => ({ name: "doc.pdf", size: 900 });
const road = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, { mode: "land", country: "TR", post: "lvovsky", exporter: "ningbo", currency: "USD",
  incoterm: "DAP", codes: ["8414510000"], share: true, broker: "tpartner", payment: "open", ...more } as NewShipment) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("probe", () => {
  it("owners of the road rows by terms", () => {
    for (const incoterm of ["EXW", "FCA", "CPT", "DAP"]) {
      const id = road({ incoterm });
      COMMANDS.setCarriage(st, imp, id, { handover: true });
      const rows = file(id).checklist.filter((i) => ["VEHDOC", "CARRCONTRACT", "FWDCONTRACT", "POA", "TIR", "TIRAPPR", "CMR"].includes(i.type))
        .map((i) => `${i.rule}:${i.type}:${i.owner}${i.optional ? "(opt)" : ""}`);
      log(incoterm, "forwarder:", file(id).forwarder ?? "-", rows.join(" | "));
    }
  });

  it("chain on real names", () => {
    const id = road();
    COMMANDS.setCarriage(st, imp, id, { handover: true });
    const cases: [string, [string, string][]][] = [
      ["full legal form vs ООО", [["ООО «Горизонт Трейд»", "Общество с ограниченной ответственностью «ТрансВосток»"], ["ООО «ТрансВосток»", "ИП Петров"]]],
      ["Cyrillic vs Latin", [["ООО «Горизонт Трейд»", "ООО «ТрансВосток»"], ["TransVostok LLC", "ИП Петров"]]],
      ["ИП full vs short", [["ООО «Горизонт Трейд»", "ИП Петров П.П."], ["Индивидуальный предприниматель Петров Петр Петрович", "ООО «Финиш»"]]],
      ["forwarder contracts each leg", [["ООО «Горизонт Трейд»", "ООО «Экспедитор»"], ["ООО «Экспедитор»", "Anadolu Lojistik A.S."], ["ООО «Экспедитор»", "ООО «ТрансВосток»"]]],
      ["A.Ş. Turkish", [["ООО «Горизонт Трейд»", "Anadolu Lojistik A.Ş."], ["Anadolu Lojistik AŞ", "ООО «ТрансВосток»"]]],
      ["same contract twice (copy and original)", [["ООО «Горизонт Трейд»", "ООО «ТрансВосток»"], ["ООО «Горизонт Трейд»", "ООО «ТрансВосток»"]]],
    ];
    for (const [name, links] of cases) {
      const f = file(id);
      st.docs = Object.fromEntries(Object.entries(st.docs).filter(([, d]) => d.type !== "CARRCONTRACT" || !f.checklist.some((i) => i.doc === d.id) && d.shipment !== id)) as State["docs"];
      for (const i of f.checklist) if (i.type === "CARRCONTRACT") delete i.doc;
      f.checklist = f.checklist.filter((i) => i.type !== "CARRCONTRACT" || i.rule === "M-HANDOVER-CHAIN");
      links.forEach(([o, c], n) => COMMANDS.addDocument(st, imp, id, "CARRCONTRACT", pdf(), { number: `C-${n}`, orderedBy: o, carriedBy: c } as Entered));
      const c = chainCheck(st, file(id))!;
      log(name, "=>", c.state, "|", c.detail.ru, "| links", carrierChain(st, file(id)).links.length);
    }
  });
});
