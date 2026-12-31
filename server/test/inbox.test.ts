import { describe, expect, it } from "vitest";
import { type Folder, foldersFound, partyOpen } from "@core/inbox";

// The inbox's folders (inbox.ts): which a search and the unread filter leave (foldersFound, the owner, c34), and the
// party a folder opens on (partyOpen).

const org = (id: string, en: string, ru: string) => ({ id, short: { en, ru }, name: { en: `${en} LLC`, ru: `ООО «${ru}»` } }) as never;
const msg = (from: string, to: string, shipment: string | undefined, en: string, read = true) =>
  ({ id: `${from}-${en}`, from, to, shipment, text: { en, ru: en }, read, at: "2026-10-01T09:00:00Z" });
const ningbo = org("ningbo", "Ningbo Brightway", "Нинбо Брайтвей"), tpartner = org("tpartner", "Trade Partner", "Трейд Партнер");
const messages = [msg("ningbo", "gorizont", "SH-1", "The invoice is attached", false), msg("gorizont", "tpartner", undefined, "Duty paid today")];
const st = { messages } as never;
const files: Folder[] = [
  { id: "SH-1", s: { id: "SH-1", goods: { en: "Table fans", ru: "Настольные вентиляторы" }, broker: "tpartner", importer: "gorizont" } as never, parties: [ningbo, tpartner], unread: 1 },
  { id: "general", parties: [tpartner], unread: 0 },
];
const general = { en: "General", ru: "Общие" };

describe("the inbox's folders", () => {
  it("are found by the file's number or goods, a company in them, or a message's text; unread leaves the unread", () => {
    const found = (q: string, unread = false) => foldersFound(st, "gorizont", files, q, unread, general).map((f) => f.id);
    expect(found("")).toEqual(["SH-1", "general"]);
    expect(found("sh-1")).toEqual(["SH-1"]);
    expect(found("вентилятор")).toEqual(["SH-1"]);
    expect(found("Брайтвей")).toEqual(["SH-1"]);
    expect(found("duty paid")).toEqual(["general"]);
    expect(found("Общие")).toEqual(["general"]);
    expect(found("trade partner")).toEqual(["SH-1", "general"]);
    expect(found("", true)).toEqual(["SH-1"]);
    expect(found("nothing like it")).toEqual([]);
  });

  it("open on the party asked for, else the one with unread messages, else the broker or its client, else the first", () => {
    const me = (ws: string) => ({ st, org: { id: "gorizont" }, ws }) as never;
    expect(partyOpen(me("trade"), files[0], "tpartner")?.id).toBe("tpartner");
    expect(partyOpen(me("trade"), files[0])?.id).toBe("ningbo");
    expect(partyOpen(me("trade"), { ...files[0], parties: [tpartner, org("x", "X", "Икс")] })?.id).toBe("tpartner");
    expect(partyOpen({ st, org: { id: "tpartner" }, ws: "broker" } as never, { ...files[0], parties: [ningbo, org("gorizont", "Gorizont", "Горизонт")] })?.id).toBe("gorizont");
    expect(partyOpen(me("trade"), files[1])?.id).toBe("tpartner");
  });
});
