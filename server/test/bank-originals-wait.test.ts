import { beforeAll, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The issuing bank the seller presented to on paper, waiting for the originals (UCP 600 Art. 14(b)): two lines, that the
// originals are awaited and its five banking days from receipt (the owner c55); the live run's issuing bank reads it
// (everyone.cjs, part 4).

const AT = "2026-10-01T09:00:00.000Z", FILE = "SF-26-0415";
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

describe("the issuing bank waiting for the originals presented to it", () => {
  it("reads what was presented under the credit, and what it does once the originals arrive", () => {
    resetEnv(); const st: State = seed(AT); setEnv({ fabricate: false });
    const imp = { org: "kap", person: "p-kap" }, seller = { org: "siam", person: "p-somchai" };
    const file = () => st.shipments.find((s) => s.id === FILE)!, itemOf = (t: string) => file().checklist.find((i) => i.type === t)!;
    COMMANDS.returnItem(st, imp, FILE, itemOf("BL").key, { en: "To the bank's order", ru: "Приказу банка" });
    FORM.submitDocument(st, seller, FILE, itemOf("BL").key, { name: "BL.pdf", size: 1000 }, "link", undefined, { number: "BL-0415-2", consignee: "severny" });
    const docs = file().checklist.filter((i) => i.doc && i.owner === "siam").map((i) => i.doc!);
    COMMANDS.presentBankSet(st, seller, FILE, COMMANDS.makeBankSet(st, seller, FILE, docs, { bank: "Siam Commercial Bank", ref: "" })!, "");
    const v = viewFor(st, "severny"), s = v.shipments.find((x) => x.id === FILE)!, per = Object.values(v.people).find((x) => x.org === "severny")!;
    const lead = planFor(s, { ws: "bank", org: v.orgs.severny, person: per, actor: { org: "severny", person: per.id }, admin: true, licensed: true, st: v } as never, Date.parse(AT), words as never) as { title: string; body?: string };
    expect(lead.title).toBe("The original documents are awaited");
    expect(lead.body).toBe("You examine them within five banking days of receipt.");
  });
});
