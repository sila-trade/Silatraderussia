import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { verifyingWords } from "@core/kyb";
import type { State } from "@core/types";

// A company updates its details from its own profile with the paper that shows them: the details follow the paper,
// Sila's reviewer checks the paper and each change, and the company keeps working meanwhile.

const AT = "2026-10-01T09:00:00.000Z";
const gorizont = { org: "gorizont", person: "p-sokolova" };
const file = (n: string) => ({ name: `${n}.pdf`, size: 40_000, sha256: n.padEnd(64, "0").replace(/[^0-9a-f]/g, "a"), mime: "application/pdf" });
let st: State;
beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

describe("updating the company's details", () => {
  it("a state register extract with a new number: the number follows it, and Sila checks it", () => {
    expect(st.orgs.gorizont.verified).toBe("verified");
    COMMANDS.addPaper(st, gorizont, "CR", file("cr7"), { number: "1027700000800", validUntil: "2027-10-01T00:00:00.000Z" });
    expect(st.orgs.gorizont.ids.cr).toBe("1027700000800");
    const v = st.verifications.find((x) => x.org === "gorizont" && x.state === "pending_review")!;
    expect(v).toBeTruthy();
    expect(v.evidence.find((e) => e.label.en === "State registration (USRLE extract) number")?.note?.en).toMatch(/→ 1027700000800/);
    // the company keeps working while Sila checks
    expect(st.orgs.gorizont.verified).toBe("verified");
    expect(st.notices.some((n) => n.org === "sila" && n.title.en.includes("updated its company details"))).toBe(true);
  });
  it("a new commercial registration with a new name and address", () => {
    COMMANDS.addPaper(st, gorizont, "CR", file("cr2"), { number: st.orgs.gorizont.ids.cr! }, { name: "Gorizont General Trading LLC", address: "Block 1, Street 3, Saint Petersburg Industrial" });
    expect(st.orgs.gorizont.name.en).toBe("Gorizont General Trading LLC");
    expect(st.orgs.gorizont.city.en).toBe("Block 1, Street 3, Saint Petersburg Industrial");
    const v = st.verifications.find((x) => x.org === "gorizont" && x.state === "pending_review")!;
    expect(v.evidence.map((e) => e.label.en)).toEqual(expect.arrayContaining(["Legal name", "Registered address"]));
    // the same number isn't a change
    expect(v.evidence.some((e) => e.label.en === "State registration (USRLE extract) number")).toBe(false);
  });
  it("Sila's reviewer rejects the change: the company is no longer verified", () => {
    COMMANDS.addPaper(st, gorizont, "CR", file("cr3"), { number: "1027700000778" });
    const v = st.verifications.find((x) => x.org === "gorizont" && x.state === "pending_review")!;
    COMMANDS.decideVerification(st, { org: "sila", person: "p-grigorieva" }, v.id, false, "The OGRN isn't in the state register");
    expect(st.orgs.gorizont.verified).toBe("unverified");
  });
  it("turned down, every page says so with the reason, until a paper is given again (audit A6, 9 Nov)", () => {
    COMMANDS.addPaper(st, gorizont, "CR", file("cr4"), { number: "1027700000789" });
    const v = st.verifications.find((x) => x.org === "gorizont" && x.state === "pending_review")!;
    expect(verifyingWords(st, st.orgs.gorizont).title.en).toBe("Verification pending");
    COMMANDS.decideVerification(st, { org: "sila", person: "p-grigorieva" }, v.id, false, "The OGRN isn't in the state register");
    const w = verifyingWords(st, st.orgs.gorizont);
    expect(w.title.en).toBe("Sila couldn't verify your company");
    // (the reviewer's reason in the banner, and no taxpayer number it didn't question: audit 3 US-05)
    expect(w.banner.en).toBe("Sila couldn't verify your company: The OGRN isn't in the state register. Upload the corrected paper on its row: Sila checks the company again.");
    expect(w.why?.map((x) => x.en)).toEqual(["The OGRN isn't in the state register"]);
    // the corrected paper opens a new review: being checked again
    COMMANDS.addPaper(st, gorizont, "CR", file("cr5"), { number: "1027700000790" });
    expect(st.orgs.gorizont.verified).toBe("pending");
    expect(verifyingWords(st, st.orgs.gorizont).title.en).toBe("Verification pending");
  });
  it("the screens take the status from that one place (audit A6)", () => {
    const read = (f: string) => require("node:fs").readFileSync(require("node:path").join(__dirname, "../../web/src", f), "utf8");
    expect(read("components/shell.tsx")).toMatch(/verifyingWords\(me\.st, me\.org\)\.banner/);
    // (the papers page draws its model, papers-page.ts, which takes the status from there)
    expect(read("lib/sila/papers-page.ts")).toMatch(/verifyingWords\(st, o\)\.title/);
    expect(read("app/trade/papers/page.tsx")).toMatch(/say\(page\.verified\.title\)/);
    for (const f of ["app/trade/papers/page.tsx", "lib/sila/papers-page.ts"]) expect(read(f)).not.toMatch(/"Verification pending"/);
  });
});
