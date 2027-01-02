import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, noteWork, ownFile } from "@core/actions";
import { isActionable, isOpen } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { fileTeam, handlerOf, seesOwnFile } from "@core/policy";
import { filesOf } from "@core/list-page";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Each person's morning e-mail is about their own work (the owner, 7 November): the files they worked on in Sila, and
// those nobody at their company has touched yet; a company of one gets all of its own. It leads with what is theirs to do
// today (documents due today or overdue, goods arriving today), then what is new.

const AT = "2026-10-01T09:00:00.000Z";
const sokolova = { org: "gorizont", person: "p-sokolova" }, volkov = { org: "gorizont", person: "p-volkov" };
const FILE = { mode: "sea" as const, country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], payment: "open" as const, billKind: "swb" as const, share: false };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
/** a command as the server runs it: the file it names (or opens) is the person's (server/src/core/execute.ts) */
const as = <T,>(a: { org: string; person: string }, f: () => T, file?: string) => { const r = f(); noteWork(st, a, [file, r]); return r; };
const news = (org: string, id: string, title: string) => st.notices.unshift({ id: `N-${title}`, ws: "trade", org, at: new Date(Date.parse(AT) + 60_000).toISOString(), title: { en: title }, body: { en: id }, href: `/trade/shipment/?id=${id}`, read: false });
const morning = () => { const n = st.mails.length; COMMANDS.sendDigests(st, { org: "sila", person: "p-grigorieva" }); return st.mails.slice(0, st.mails.length - n).filter((m) => m.kind === "digest" && m.to === "gorizont"); };
const of = (ms: ReturnType<typeof morning>, person: string) => ms.find((m) => m.person === person);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); st = seed(AT);
  setEnv({ now: () => Date.parse(AT) + 3_600_000 });
  // (only today's news: what the seed holds was read)
  for (const n of st.notices) n.read = true;
  for (const p of Object.values(st.people)) if (p.org !== "gorizont") p.daily = false;
});

describe("each person's morning e-mail, about their own work", () => {
  it("records who worked a file, by the file their act names, each company seeing only its own", () => {
    const a = as(sokolova, () => COMMANDS.createShipment(st, sokolova, withProducts(FILE)) as string);
    expect(file(a).workers).toEqual({ gorizont: ["p-sokolova"] });
    as(volkov, () => COMMANDS.updateDates(st, volkov, a, "2026-10-05T09:00:00.000Z", "2026-10-25T09:00:00.000Z"), a);
    expect(file(a).workers).toEqual({ gorizont: ["p-sokolova", "p-volkov"] });
    // the broker's people on it are the broker's to see
    as(volkov, () => COMMANDS.chooseBroker(st, volkov, a, "tpartner", false), a);
    as({ org: "tpartner", person: "p-kozlova" }, () => COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-kozlova" }, a), a);
    // Sila's staff acting on it work no file of theirs
    noteWork(st, { org: "sila", person: "p-grigorieva" }, [a]);
    expect(file(a).workers?.sila).toBeUndefined();
    expect(file(a).workers?.tpartner).toEqual(["p-kozlova"]);
    expect(viewFor(st, "gorizont").shipments.find((s) => s.id === a)!.workers).toEqual({ gorizont: ["p-sokolova", "p-volkov"] });
    expect(viewFor(st, "tpartner").shipments.find((s) => s.id === a)!.workers).toEqual({ tpartner: ["p-kozlova"] });
  });

  it("tells each person of their own files, and everyone of a file nobody at the company has worked yet", () => {
    const a = as(sokolova, () => COMMANDS.createShipment(st, sokolova, withProducts(FILE)) as string);
    const b = as(volkov, () => COMMANDS.createShipment(st, volkov, withProducts(FILE)) as string);
    const c = COMMANDS.createShipment(st, sokolova, withProducts(FILE)) as string;
    delete file(c).workers;
    news("gorizont", a, "On Elena's file"); news("gorizont", b, "On Dmitry's file"); news("gorizont", c, "On nobody's file");
    const ms = morning();
    const lines = (p: string) => of(ms, p)!.lines!.map((l) => l.en).join("\n");
    expect(lines("p-sokolova")).toContain("On Elena's file");
    expect(lines("p-sokolova")).not.toContain("On Dmitry's file");
    expect(lines("p-volkov")).toContain("On Dmitry's file");
    expect(lines("p-volkov")).not.toContain("On Elena's file");
    for (const p of ["p-sokolova", "p-volkov"]) expect(lines(p)).toContain("On nobody's file");
    // someone who has left works nothing: their files are everyone's again
    st.people["p-volkov"].left = AT;
    expect(ownFile(st, file(b), st.people["p-sokolova"])).toBe(true);
  });

  it("whom a company's file can be given to: its named colleagues still on the team (c106)", () => {
    const team = () => fileTeam(st, "gorizont").map((p) => p.id);
    expect([team().includes("p-volkov"), team().every((id) => st.people[id].org === "gorizont")]).toEqual([true, true]);
    st.people["p-volkov"].left = AT;
    expect(team()).not.toContain("p-volkov");
  });
  it("a seat's «Поставки»: its own files and those nobody handles yet; an administrator's, every one (c106)", () => {
    const a = as(sokolova, () => COMMANDS.createShipment(st, sokolova, withProducts(FILE)) as string);
    const b = as(volkov, () => COMMANDS.createShipment(st, volkov, withProducts(FILE)) as string);
    const seat = (who: typeof sokolova) => filesOf({ ws: "trade", st, org: st.orgs[who.org], actor: who }).map((s) => s.id).filter((id) => id === a || id === b).sort();
    expect([seat(volkov), seat(sokolova)]).toEqual([[b], [a, b].sort()]);
  });
  it("who answers for a file there: the one its administrator names, else who opened or first worked it; its administrators see every file (c106)", () => {
    const a = as(sokolova, () => COMMANDS.createShipment(st, sokolova, withProducts(FILE)) as string);
    as(volkov, () => COMMANDS.updateDates(st, volkov, a, "2026-10-05T09:00:00.000Z", "2026-10-25T09:00:00.000Z"), a);
    const sees = (id: string) => seesOwnFile(st, file(a), st.people[id]);
    expect([handlerOf(st, file(a), "gorizont"), ownFile(st, file(a), st.people["p-volkov"]), sees("p-volkov")]).toEqual(["p-sokolova", false, false]);
    // only the company's administrator names another, on its own team
    expect(() => COMMANDS.assignFile(st, volkov, a, "p-volkov")).toThrow();
    expect(() => COMMANDS.assignFile(st, sokolova, a, "p-kozlova")).toThrow();
    COMMANDS.assignFile(st, sokolova, a, "p-volkov");
    expect([handlerOf(st, file(a), "gorizont"), ownFile(st, file(a), st.people["p-sokolova"]), sees("p-volkov"), sees("p-sokolova")]).toEqual(["p-volkov", false, true, true]);
    expect(st.notices[0]).toMatchObject({ person: "p-volkov", shipment: a });
    // the file's e-mails go to the one who answers for it
    news("gorizont", a, "On the file");
    expect(morning().map((m) => m.person)).not.toContain("p-sokolova");
    // they leave: the file is the first worker's again
    st.people["p-volkov"].left = AT;
    expect(handlerOf(st, file(a), "gorizont")).toBe("p-sokolova");
  });

  it("a company of one: its one person hears of all of its files", () => {
    const one = Object.values(st.people).filter((p) => p.org === "gorizont" && p.id !== "p-sokolova");
    for (const p of one) p.left = AT;
    const a = as(sokolova, () => COMMANDS.createShipment(st, sokolova, withProducts(FILE)) as string);
    news("gorizont", a, "On the file");
    expect(of(morning(), "p-sokolova")!.lines!.map((l) => l.en)).toContain(`On the file: ${a}`);
  });

  it("leads with what is the person's to do today, then what is new", () => {
    const a = as(sokolova, () => COMMANDS.createShipment(st, sokolova, withProducts(FILE)) as string);
    // a document the importer owes, overdue, and the goods arriving today
    // (one the importer was sent back to correct: something it can do now)
    const it = file(a).checklist.find((i) => i.owner === "gorizont" && isOpen(i) && i.type !== "MANDATE")!;
    it.state = "needs_correction";
    it.dueAt = "2026-09-29T09:00:00.000Z";
    expect(isActionable(it, file(a), Date.parse(AT) + 3_600_000)).toBe(true);
    file(a).eta = "2026-10-01T12:00:00.000Z";
    news("gorizont", a, "Something new");
    const m = of(morning(), "p-sokolova")!;
    expect(m.lines![0].en).toMatch(new RegExp(`^Overdue since 29 Sept? 2026: ${it.label.en} · ${a}$`));
    expect(m.lines!.some((l) => l.en === `Arriving today: ${a} · ${file(a).goods.en}`)).toBe(true);
    expect(m.lines!.at(-1)!.en).toBe(`Something new: ${a}`);
    expect(m.subject.en).toBe("For you today on Sila: 2 due, 1 new");
    // a colleague who never worked the file is told nothing of it, and a second round the same day says nothing again
    const again = morning();
    expect(of(again, "p-volkov")).toBeUndefined();
    expect(of(again, "p-sokolova")).toBeUndefined();
  });
});
