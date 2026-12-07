import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// A6-07: Keycloak's password policy refuses "common passwords" (SECURITY.md, Sign-in) from infra/keycloak/
// password-blacklists/sila.txt, which holds 9. Keyboard patterns of 12 characters and more that head every breach list
// pass the policy, which otherwise asks only for 12 characters that aren't all the same.

const kc = path.resolve(__dirname, "../../../infra/keycloak");
const policy = (JSON.parse(fs.readFileSync(path.join(kc, "realm-sila.json"), "utf8")) as { passwordPolicy: string }).passwordPolicy;
const listed = new Set(fs.readFileSync(path.join(kc, "password-blacklists/sila.txt"), "utf8").split("\n").map((l) => l.trim().toLowerCase()).filter(Boolean));
const min = Number(/length\((\d+)\)/.exec(policy)![1]);
const pattern = new RegExp(/regexPattern\((.*)\)$/.exec(policy)![1]);
/** what the realm's policy lets through, as Keycloak applies it (the list compared in lower case) */
const accepted = (pw: string) => pw.length >= min && !listed.has(pw.toLowerCase()) && pattern.test(pw);

describe("A6-07: the sign-in refuses common passwords", () => {
  it("refuses the keyboard patterns of twelve characters and more that common-password lists carry", () => {
    const common = ["qwerty123456", "1q2w3e4r5t6y", "1qaz2wsx3edc", "123qweasdzxc", "qwertyuiop123", "123456789qwe"];
    const through = common.filter(accepted);
    console.log(`A6-07: the list holds ${listed.size} passwords; accepted: ${through.join(", ")}`);
    expect(through).toEqual([]);
  });
});
