// A2-02: a rule left from the prototype platform says the importer's bank checks that the goods may be imported before it opens a credit
// (and an advance should wait for the permits). Nothing in UCP 600 or in Russian currency control (173-ФЗ, Инструкция
// 181-И) makes a Russian bank's credit wait for Rosselkhoznadzor's import permit: banks deal with documents (UCP 600
// Art. 4, 5), the permit is the importer's matter with Rosselkhoznadzor and customs. Sila still tells the importer to
// get it first, and records a credit asked without it as gone ahead.
import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { nameBankWords } from "@core/bank-words";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0415";
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const itemOf = (type: string) => file().checklist.find((i) => i.type === type)!;
const imp = { org: "kap", person: "p-kap" };
beforeEach(() => {
  resetEnv(); st = seed(AT); setEnv({ fabricate: false });
  // the importer has yet to ask its bank for the credit; the goods need Rosselkhoznadzor's import permit before they ship
  const lc = itemOf("LC");
  lc.owner = "kap"; lc.doc = undefined; lc.state = "to_submit" as never;
  file().checklist.push({ ...itemOf("COO"), key: "x-imp", type: "IMPPERMIT", owner: "kap", due: "before_shipping", doc: undefined, state: "to_submit",
    rule: "G-IMPPERMIT", label: { en: "Rosselkhoznadzor's import permit", ru: "Разрешение Россельхознадзора на ввоз" } } as never);
});

describe("A2-02 a credit or an advance doesn't wait for the import permit", () => {
  it("the bank's words don't tell the importer the bank checks the permit before it opens the credit", () => {
    expect(nameBankWords(file()).permitsOut).toBeUndefined();
  });
  it("a credit asked before the permit is in isn't recorded as gone ahead of it", () => {
    COMMANDS.shareWithBank(st, imp, FILE, "severny", [], [itemOf("LC").key]);
    const went = (file().wentAhead ?? []).filter((w) => w.step === "bank:permit");
    expect(went).toEqual([]);
  });
});
