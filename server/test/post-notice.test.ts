import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { customsSwitchWords } from "@core/file-words";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The importer's Customs card says how many days before arrival its post's customs asks to see a file, as the post's
// head set it: customs reads a file sent later as sent late (signals.ts), and the importer is told so before it is.

const AT = "2026-11-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, {
  mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Big Port of Saint Petersburg",
  codes: ["940542000000"], share: true, broker: "mirqab", payment: "open", billKind: "paper", etd: "2026-12-05", eta: "2026-12-30", ...more,
} as NewShipment) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false }); st = seed(AT); });

describe("the post's notice on the importer's Customs card", () => {
  it("says the days the post's head set, while the goods are to come and the file goes to customs", () => {
    const id = open();
    // none until the post's head sets one
    st.posts = { ...st.posts, spb: {} };
    expect(customsSwitchWords(st, file(id), "gulf").notice).toBeUndefined();
    st.posts.spb = { notice: 5, noticeBy: { at: AT, by: "p-head" } };
    expect(customsSwitchWords(st, file(id), "gulf").notice).toEqual({
      en: "Baltic customs post (electronic declaration centre) asks to see the file at least 5 days before the goods arrive.",
      ar: "تطلب Baltic customs post (electronic declaration centre) الاطّلاع على الملف قبل وصول البضاعة بـ5 أيام على الأقل.",
    });
    st.posts.spb = { notice: 1, noticeBy: { at: AT, by: "p-head" } };
    expect(customsSwitchWords(st, file(id), "gulf").notice?.ar).toContain("بيوم واحد");
    // a file kept from customs, or goods already in, have no notice to give
    const kept = open({ share: false });
    expect(customsSwitchWords(st, file(kept), "gulf").notice).toBeUndefined();
    file(id).eta = "2026-10-20";
    expect(customsSwitchWords(st, file(id), "gulf").notice).toBeUndefined();
  });
});
