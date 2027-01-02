// Law changes reaching files at volume: a brokerage of 500 files (scale.ts's grow, the demo grown), a body's ban published
// on the codes of many of its files and lifted, a document rule added and turned off: each timed, and every file it
// should reach checked for it.
import type { State } from "@core/types";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { runChecks } from "@core/engine";
import { isGov } from "@core/gov";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../app/server/src/core/env";
import { scenarioState } from "../../../app/server/src/core/fixtures";
installServerEnv(); loadTariffFile(tariffPath());
const ORG = "tpartner";
/** a copy of `x` with every id in `ids` (as a whole JSON string) renamed */
function renamed<T>(x: T, ids: Map<string, string>): T {
  return JSON.parse(JSON.stringify(x).replace(/"([^"\\]{3,80})"/g, (m, s: string) => (ids.has(s) ? `"${ids.get(s)}"` : m)));
}
function grow(st: State, files: number, people: number): State {
  const own = st.shipments.filter((s) => s.broker === ORG);
  const lists = ["requests", "reviews", "verifications", "notices", "messages", "mails", "audit", "bankSets", "asked"] as const;
  for (let n = 1; st.shipments.filter((s) => s.broker === ORG).length < files; n++) {
    for (const s of own) {
      if (st.shipments.filter((x) => x.broker === ORG).length >= files) break;
      const ids = new Map<string, string>([[s.id, `SF-26-${String(10000 + n * 100 + own.indexOf(s)).padStart(5, "0")}`]]);
      const docs = Object.values(st.docs).filter((d) => d.shipment === s.id);
      for (const d of docs) ids.set(d.id, `${d.id}-L${n}`);
      const linked = Object.fromEntries(lists.map((k) => [k, ((st[k] ?? []) as { id: string }[]).filter((x) => JSON.stringify(x).includes(`"${s.id}"`))]));
      for (const k of lists) for (const x of linked[k]) ids.set(x.id, `${x.id}-L${n}`);
      st.shipments.push(renamed(s, ids));
      for (const d of docs) { const c = renamed(d, ids); st.docs[c.id] = c; }
      for (const k of lists) {
        const copies = linked[k].map((x) => renamed(x, ids));
        // a request link's token is its own
        if (k === "requests") for (const r of copies as State["requests"]) r.token = `${r.token}L${n}`;
        (st[k] as { id: string }[] | undefined)?.push(...copies);
      }
    }
  }
  // its people: copies of its first person
  const first = Object.values(st.people).find((p) => p.org === ORG && !p.left)!;
  for (let n = Object.values(st.people).filter((p) => p.org === ORG).length; n < people; n++) {
    const id = `${first.id}-L${n}`;
    st.people[id] = { ...first, id, email: `broker${n}@tpartner.load.test`, admin: false, name: { en: `Broker ${n}` } };
  }
  // what a state carries at most of the company's notices, messages, e-mails and history (projection.ts, RECENT)
  const pad = <K extends "notices" | "messages" | "mails" | "audit">(k: K, mine: (x: State[K][number]) => boolean, to: number) => {
    const have = (st[k] as { id: string }[]).filter((x) => mine(x as never));
    for (let i = 0; have.length && (st[k] as unknown[]).filter((x) => mine(x as never)).length < to; i++) {
      const x = have[i % have.length];
      (st[k] as unknown[]).push({ ...x, id: `${x.id}-P${i}` });
    }
  };
  pad("notices", (x) => x.org === ORG && x.ws === "broker", 300);
  pad("messages", (x) => x.from === ORG || x.to === ORG, 1000);
  pad("mails", (x) => x.to === ORG, 500);
  pad("audit", (x) => x.org === ORG, 300);
  return st;
}
const ms = (t: number) => Math.round(performance.now() - t);
resetEnv(); setEnv({ fabricate: false });
let t = performance.now();
const st = grow(scenarioState("demo"), 500, 50);
const out: Record<string, unknown> = { files: st.shipments.length, growMs: ms(t) };
const staff = Object.values(st.people).find((p) => st.orgs[p.org]?.kind === "operator" && !p.left)!;
const a = { org: staff.org, person: staff.id };
// the code and origin most of the brokerage's open files carry
const open = st.shipments.filter((s) => !s.cancelled);
const count = new Map<string, number>();
for (const s of open) for (const l of (s.lines ?? []) as { hs?: string }[]) if (l.hs) { const k = `${l.hs.slice(0, 4)}|${s.origin.country}`; count.set(k, (count.get(k) ?? 0) + 1); }
const [top] = [...count.entries()].sort((x, y) => y[1] - x[1]);
const [hs4, country] = top[0].split("|");
const body = Object.keys(st.orgs).find((id) => isGov(st, id) && /rsn|rosselkhoz|fcs|customs|rpn/i.test(id)) ?? Object.keys(st.orgs).find((id) => isGov(st, id))!;
out.ban = { hs4, country, lines: top[1], body, distinctFiles: open.filter((s) => s.origin.country === country && ((s.lines ?? []) as { hs?: string }[]).some((l) => l.hs?.startsWith(hs4))).length, declared: open.filter((s) => s.origin.country === country && ((s.lines ?? []) as { hs?: string }[]).some((l) => l.hs?.startsWith(hs4)) && (s.declaration as { filedAt?: string })?.filedAt).length };
const reached = () => open.filter((s) => (s.history ?? s.events ?? []).some((e: { text?: { en?: string } }) => /AUDIT-BAN-1/.test(JSON.stringify(e)))).length;
t = performance.now();
try {
  COMMANDS.publishBan(st, a, { body, ref: "AUDIT-BAN-1", issued: "2027-01-02", product: { en: "Audit test goods", ru: "Товары проверки" }, hazard: { en: "audit", ru: "проверка" }, hs: [hs4], countries: [country] });
  out.publishMs = ms(t); out.filesTold = reached();
  out.filesShowing = open.filter((s) => JSON.stringify(runChecks(st, s)).includes("AUDIT-BAN-1")).length;
} catch (e) { out.publish = String(e).slice(0, 200); }
t = performance.now();
try { COMMANDS.liftBan(st, a, { body, lifts: ["AUDIT-BAN-1"], ref: "AUDIT-LIFT-1", issued: "2027-01-03" }); out.liftMs = ms(t);
  out.filesShowingAfterLift = open.filter((s) => JSON.stringify(runChecks(st, s)).includes("AUDIT-BAN-1")).length; } catch (e) { out.lift = String(e).slice(0, 200); }
t = performance.now();
const before = open.map((s) => s.checklist.length);
try {
  COMMANDS.addRule(st, a, { layer: "goods", type: "COO", owner: "exporter", due: "before_arrival", when: { hs: [hs4] }, required: true, label: { en: "Audit rule", ru: "Правило проверки" } } as never);
  out.addRuleMs = ms(t);
  const rule = st.rules.find((r) => r.id.startsWith("R-"))!;
  out.filesGainedItem = open.filter((s, i) => s.checklist.length !== before[i]).length;
  t = performance.now(); COMMANDS.toggleRule(st, a, rule.id); out.toggleMs = ms(t);
  out.filesBackAfterOff = open.filter((s, i) => s.checklist.length === before[i]).length;
} catch (e) { out.rule = String(e).slice(0, 300); }
console.log(JSON.stringify(out));
