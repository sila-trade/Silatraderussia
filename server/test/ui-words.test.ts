import { describe, expect, it } from "vitest";
import { DOC } from "@core/catalog";
import * as accountUi from "@core/account-ui";
import * as adminUi from "@core/admin-ui";
import * as agencyUi from "@core/agency-ui";
import * as bankUi from "@core/bank-ui";
import * as billUi from "@core/bill-ui";
import * as brokerUi from "@core/broker-ui";
import * as customsUi from "@core/customs-ui";
import * as docUi from "@core/doc-ui";
import * as entryUi from "@core/entry-ui";
import * as fileUi from "@core/file-ui";
import * as kybUi from "@core/kyb-ui";
import * as libraryUi from "@core/library-ui";
import * as messagesUi from "@core/messages-ui";
import * as partyWords from "@core/party-words";
import * as shellUi from "@core/shell-ui";
import * as tradeUi from "@core/trade-ui";
import * as uiWords from "@core/ui-words";
import * as wizardUi from "@core/wizard-ui";

// The screens' fixed words live in word modules in the core (the owner's plan, step 2). A document is named by the
// catalog's name for it, never written again in a word module: written again, its words drifted (D493, the road
// consignment note).

type Bi = { en: string; ru?: string };
const isBi = (x: unknown): x is Bi => !!x && typeof x === "object" && typeof (x as Bi).en === "string" && Object.keys(x).every((k) => k === "en" || k === "ru");
const words = Object.entries({ accountUi, adminUi, agencyUi, bankUi, billUi, brokerUi, customsUi, docUi, entryUi, fileUi, kybUi, libraryUi, messagesUi, partyWords, shellUi, tradeUi, uiWords, wizardUi }).flatMap(([mod, m]) =>
  Object.entries(m).flatMap(([name, c]) => (c && typeof c === "object" && !isBi(c) ? Object.entries(c as Record<string, unknown>).filter(([, w]) => isBi(w)).map(([k, w]) => ({ at: `${mod}.${name}.${k}`, w: w as Bi })) : [])));

describe("word modules", () => {
  it("hold the screens' words", () => expect(words.length).toBeGreaterThan(500));
  it("name no document the catalog names (D493)", () => {
    // (a note is also any field's "Note")
    const docs = new Map(Object.entries(DOC).filter(([k]) => k !== "NOTE").map(([k, d]) => [d.name.en.toLowerCase(), k]));
    const written = words.filter(({ w }) => docs.has(w.en.toLowerCase())).map(({ at, w }) => `${at}: "${w.en}" is DOC.${docs.get(w.en.toLowerCase())}.name`);
    expect(written).toEqual([]);
  });
});
