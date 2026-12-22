import { beforeEach, describe, expect, it } from "vitest";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { stage } from "@core/engine";
import type { State } from "@core/types";
import { fileStage, viewFor } from "@core/view";
import { guideSteps } from "@core/file-page";
import { rulesCoo } from "./coo";

// A file's stage, and each of its steps' day and who does it, are one fact each, the same on every seat (audit Obs-11g:
// «Готово к декларированию» to the importer while its broker read «Сбор документов»; R2-54, Obs-7g: a step dated and
// named on the client's side, blank on the broker's).

const AT = "2026-10-01T09:00:00.000Z";
const supplier = { org: "ningbo", person: "p-chen" };
const FILE = "SF-26-0412";
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const send = (type: string) => FORM.submitDocument(st, supplier, FILE, file().checklist.find((i) => i.type === type)!.key, { name: `${type}.pdf`, size: 1000 }, "link");
beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); rulesCoo(st, FILE); });

describe("a file's stage", () => {
  it("reads the same to the importer and to the broker that declares it, at every document", () => {
    const seen = () => [fileStage(st, file()), stage(viewFor(st, file().broker!).shipments.find((s) => s.id === FILE)!)];
    const steps = [...new Set(file().checklist.filter((i) => i.owner === supplier.org && i.state !== "checked").map((i) => i.type))];
    expect(steps.length).toBeGreaterThan(1);
    for (const t of steps) {
      const [mine, broker] = seen();
      expect(mine, t).toBe(broker);
      send(t);
    }
    const [mine, broker] = seen();
    expect(mine).toBe(broker);
  });

  it("names each step's day and who does it the same to the importer and to its broker", () => {
    for (const t of ["INV", "PL", "BL"]) if (file().checklist.some((i) => i.type === t)) send(t);
    const steps = (org: string) => new Map(guideSteps(viewFor(st, org), viewFor(st, org).shipments.find((s) => s.id === FILE)!, org, Date.parse(AT)).map((x) => [x.key, [x.when, x.who.join()]]));
    const imp = steps(file().importer), broker = steps(file().broker!);
    expect(broker.size).toBeGreaterThan(2);
    for (const [k, v] of broker) if (imp.has(k)) expect(v, k).toEqual(imp.get(k));
  });
});
