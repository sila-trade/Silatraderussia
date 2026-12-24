import fs from "node:fs";
import path from "node:path";

// Every fact about a file is one function, and every reader calls it (the owner, 9 November: "everything should be part
// of functions so it adjusts automatically and doesn't grow stale or wrong"). The audit of 9 November found the facts
// the screens and the core read most written out again and again by hand: the transport document in 32 places and 11
// versions (the multimodal bill missing from the journey's "Shipped", the desks and a bank's release), "shipped" worked
// out in six ways, the arrival from the expected date in places that skip hasArrived, and the file's checks picked by
// name (the car-age bar never reached the importer's lead). A copy grows stale the day the rule moves on without it.
//
// This ratchet holds what is left of each, per file: it may only fall, as each copy gives way to the function.
//   doc-lists    a condition or a list naming two or more transport documents, outside the catalogue (types.ts defines
//                every document type; catalog.ts:
//                TRANSPORT_ITEMS, BILLS, TITLE_BILLS, SEA_BILLS, LADING_DOCS, ORIGINALS_BILLS, CARRIAGE_TYPES and the
//                functions on them)
//   check-picks  a check of the file picked by a name written out, or a list of names, outside the engine that makes
//                it (engine.ts): what a kind of check means is the check's to say (types.ts Check), and a reader of one
//                check's own panel names it from engine.ts CHECK, so a check renamed or gone fails to compile
//   arrival      the goods' arrival or sailing compared from the expected dates outside arrival.ts (hasArrived,
//                arrivalCome, arrivalAhead, daysToArrival, arrivesWithin, departureCome, departureAhead,
//                departurePassed, datesInOrder)
//   local-facts  "shipped", "arrived" or "landed" worked out on the spot rather than by the engine's function
//   who-inline   in the actions (actions.ts), a refusal of who may act written on the spot ("not_yours", "not_party"...)
//                rather than by a rule of the policy (policy.ts can*, the one its button reads too)
//   no-policy    an action of the commands that reads no rule of the policy at all (the system's own aside)
//   screen-decides  a function a screen file exports that works something out from the file's state (takes Me, a
//                Shipment, the State, a checklist row, a bank set or a company): it belongs in the rules core, where the
//                walks and the tests read it; what is left are thin wrappers over a core function, held to their count
//   button-rule  a screen calling an action (store.ts) while reading none of the rules that action checks: its button
//                shows to whoever the rule refuses, and only the refusal tells them (the rules reached through the core's
//                own functions count; the workspace's guard stands for isSila on Sila's own pages, app/admin)
//   hand-lists   a list joined by hand (", "), outside the shared list builders (i18n.ts listBi for both
//                languages, listIn for one), which lower-case the things after the first and put "and" (or "or")
//                before the last, in both languages (run K3's e-mails, 10 November: "Commercial invoice, Bill of
//                lading"); a value's parts (container numbers, codes) are listed by them too, with and: false
//   file-titles  a notice's title or line naming its file by hand ("eBL issued · SF-26-0417", "SF-26-0417 · Lamps"),
//                outside the two builders every message and title uses (titles.ts fileTitle, fileLine): what happened,
//                then the file; the file, then its goods
//   confirms     a "Confirm" button: each says above it what it confirms and what follows, from the words function
//                (run K3, 10 November: "Mark it paid" opened a bare "Confirm"; the advance payment's did too, D420,
//                D427); a new one is added to the baseline by hand, once its question is there
//   display-surgery  the localizer's output (L(…), say(…)) cut, split or indexed as if it were plain text: it may hold
//                direction marks, so its first letter, its length or a slice of it is not the name's (manual run 1 of
//                round 2, D897: an avatar read "E" for "Ningbo Everbright"); initials come from i18n.ts initialsOf, any
//                other cut from plainText of the text
//   first-picked a choice that starts on the first of its list (useState(list[0]…)): the screen chooses for the person,
//                and one click acts on whatever came first (manual run E5: "Name your bank" opened on the first bank the
//                importer had worked with); a choice starts unset, the person picks
//   hand-selects a select built by hand in a screen, outside the one every choice from a list uses (components/ui.tsx
//                Select: a value that is none of its options reads unset, never as the first option; manual run E2,
//                "Correct the details" showed the brokerage that had just declined as the shipment's broker)
//   new-company  a company named by its name and e-mail started by hand ({ name: "", email: "", country: … }), outside
//                the one set of fields every such form uses (components/sila/new-company.tsx: name, e-mail and country,
//                none assumed; manual run 10, M140: the supplier's "Name the line" form made the line a Thai company with
//                no field to say where it is)
//   upload-why   an upload whose failure a screen words itself, outside the one function that says why an upload
//                failed (lib/live/state.ts uploadTrouble: the server's reason, a session that ended, a connection that
//                dropped; manual run E7, file D: a supplier signed out read "Use one PDF, or photos of its pages, under
//                25 MB" over a 200 KB PDF)
//   through-banks  whether a file is paid through the banks (a credit or a collection), or financeable by its bank,
//                tested by hand outside the one function each (types.ts throughBanks, financeable): 65 copies, and
//                the bill form's "Endorsed by the shipper through the banks" on an open-account eBL to the shipper's
//                order (manual run E7, file D)
//   hand-money   money written out by hand: decimals set on the spot, or a currency's code beside a figure formatted
//                as a plain number, outside the formatters every amount and price uses (format.ts fmtMoney, fmtAmount,
//                fmtPrice: whole, or the currency's own decimals; manual runs 11 and 13, M145, M148: "USD 9.6",
//                "EUR 3,166.4")
//   node server/scripts/check-facts.mjs            fail if a file holds more than it did
//   node server/scripts/check-facts.mjs --update   record the counts once they fell (never raises one)
//   BUTTONS=1 node server/scripts/check-facts.mjs  list each screen and action button-rule counts
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const BASELINE = path.join(root, "docs/build/facts-baseline.json");
// the files the facts work leaves aside (docs/build/facts-fields.json: the actions, the views, the agencies' side)
const EXEMPT = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(root, "docs/build/facts-fields.json"), "utf8")).exempt));
const DIRS = ["web/src/lib", "web/src/components", "web/src/app"];
const CATALOG = "web/src/lib/sila/catalog.ts", TYPES = "web/src/lib/sila/types.ts", ENGINE = "web/src/lib/sila/engine.ts", ARRIVAL = "web/src/lib/sila/arrival.ts", ACTIONS = "web/src/lib/sila/actions.ts";

const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []);
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const TRANSPORT = /"(BL|EBL|SWB|AWB|HAWB|HBL|CMR|CIM|FBL|BIMCO)"/g;
// the check keys the engine makes (lower-case, as `key: "vehicle-age"`; a checklist row's key is a document type), less
// the keys a step of the file's process has too (process.ts: the guide's "credit" step is not the credit check)
const STEP_KEYS = new Set([...read("web/src/lib/sila/process.ts").matchAll(/\bkey: "([a-z][a-z0-9-]*)" as const/g)].map((m) => m[1]));
const CHECK_KEYS = new Set([...read(ENGINE).matchAll(/\bkey: "([a-z][a-z0-9-]*)"/g)].map((m) => m[1]).filter((k) => !STEP_KEYS.has(k)));

// the policy's rules (policy.ts), and the refusals that say who may act
// (the procedure's blockers, procedure.ts, are its rules for the declaration's steps)
const POLICY = ["web/src/lib/sila/policy.ts", "web/src/lib/sila/procedure.ts"].flatMap((f) => [...read(f).matchAll(/^export (?:const|function) ([a-zA-Z0-9_]+)/gm)].map((m) => m[1]));
const callsPolicy = (x) => POLICY.some((p) => new RegExp(`\\b${p}\\(`).test(x));
const WHO = /^(not_yours|not_party|not_sila|not_visible|not_member|not_owner|not_allowed|not_carrier|not_bank|not_importer|not_broker|not_seller|not_holder|not_issuer|not_shipper|not_the_broker|not_admin|not_colleague|own_access|not_head|not_sender|not_monitored|not_handed|importer_chooses|importer_arranges|client_names_supplier|only_[a-z_]+)$/;
// the commands the system runs, or anyone signed in runs on their own account, with no party to weigh
const SYSTEM = new Set(["publishRules", "regulationChanged", "recordRegAnalysis", "markRead", "joined", "openedLink", "setDigest", "noteWork"]);
const actionBodies = (src) => [...src.matchAll(/^export function ([a-zA-Z0-9_]+)\(st: State, a: Actor[^\n]*\n([\s\S]*?)^\}$/gm)].map((m) => ({ name: m[1], body: m[2] }));
// an action handing over to another function of the actions that reads a rule (endorseEbl to transferEbl) reads it too
const covered = (src) => {
  const fns = new Map([...src.matchAll(/^(?:export )?function ([a-zA-Z0-9_]+)\([^\n]*\n([\s\S]*?)^\}$/gm)].map((m) => [m[1], m[2]]));
  const direct = new Set([...fns].filter(([, b]) => callsPolicy(b)).map(([n]) => n));
  return (body) => callsPolicy(body) || [...direct].some((n) => new RegExp(`\\b${n}\\(st\\b`).test(body));
};

// the rules each action checks, through whatever core function it calls; those that say only which branch a party
// takes, or what may be picked, aren't who may act
const GENERIC = new Set(["byLink", "inChain", "bankJoined", "sendsFor", "releaseTargets", "remindable", "papersMissing", "amends", "onBanksSide", "isParty", "customsSees", "agencySees", "eblActive", "saleBeforeRelease", "atCustoms", "seatEndBlock", "addsFor", "senderChoosable", "shareTargets", "sendRecipients", "submitBlockers", "leftFile", "messageable", "agencyDecides"]);
let reach;
const reachOf = () => {
  if (reach) return reach;
  const bodies = new Map();
  // (the core's own files, not its subfolders: a helper there of the same name would join rules that never meet; nor the
  // message catalogue, words with no rules, whose ids name the action that says them: "notice.sendMessage.1")
  for (const f of fs.readdirSync(path.join(root, "web/src/lib/sila")).filter((x) => x.endsWith(".ts") && x !== "msg-catalogue.ts")) {
    const s = read(`web/src/lib/sila/${f}`);
    for (const m of s.matchAll(/^export const ([a-zA-Z0-9_]+) = [^\n]*(?:\n(?!export |\/\*\*|\/\/ )[^\n]*)*/gm)) bodies.set(m[1], (bodies.get(m[1]) ?? "") + m[0]);
    for (const m of s.matchAll(/^(?:export )?function ([a-zA-Z0-9_]+)\([^\n]*\n([\s\S]*?)^\}$/gm)) bodies.set(m[1], (bodies.get(m[1]) ?? "") + m[2]);
  }
  const names = [...bodies.keys()], re = new Map(names.map((n) => [n, new RegExp(`\\b${n}\\b`)]));
  // (a name inside a quoted string is no call: a message's id names the action that says it, "notice.handOver.1", read
  // by the function that asks for documents handed over, which never takes that action)
  const code = new Map(names.map((n) => [n, bodies.get(n).replace(/"(?:[^"\\\n]|\\.)*"/g, '""')]));
  const calls = new Map(names.map((n) => [n, names.filter((m) => m !== n && re.get(m).test(code.get(n)))]));
  // every rule a function reaches, however deep (walked in full each time: a cut at a cycle would remember too little)
  const policy = new Set(POLICY), memo = new Map();
  const go = (n) => {
    if (memo.has(n)) return memo.get(n);
    const seen = new Set([n]), todo = [n];
    while (todo.length) for (const m of calls.get(todo.pop()) ?? []) if (!seen.has(m)) { seen.add(m); todo.push(m); }
    const r = new Set([...seen].filter((x) => policy.has(x)));
    memo.set(n, r);
    return r;
  };
  const acts = new Set([...read(ACTIONS).matchAll(/^(?:export )?function ([a-zA-Z0-9_]+)\(/gm)].map((m) => m[1]));
  const storeActs = [...read("web/src/lib/sila/store.ts").matchAll(/^export (?:const|function) ([a-zA-Z0-9_]+)/gm)].map((m) => m[1]).filter((n) => acts.has(n));
  reach = { names: names.filter((n) => !acts.has(n)), re, of: go, actions: storeActs.map((a) => ({ a, call: new RegExp(`\\b${a}\\(`), rules: [...go(a)].filter((r) => !GENERIC.has(r)) })).filter((x) => x.rules.length) };
  return reach;
};
const buttonRule = (src, f) => {
  if (!/\.tsx$/.test(f) || !/from "@\/lib\/sila\/store"/.test(src)) return 0;
  const r = reachOf();
  const reads = new Set(r.names.filter((n) => r.re.get(n).test(src)).flatMap((n) => [...r.of(n)]));
  if (f.startsWith("web/src/app/admin/")) reads.add("isSila");
  const miss = r.actions.filter((x) => x.call.test(src) && !x.rules.some((y) => reads.has(y)));
  if (process.env.BUTTONS) for (const x of miss) console.log(`${f}\t${x.a}\t${x.rules.join(",")}`);
  return miss.length;
};

// A list call (listBi, or listIn in English) whose items are documents' names, from the catalogue's namers or a checklist
// row's label, without the common-noun case (`things`, or the names lowered by hand).
const LIST_CALL = /\blist(Bi|In)\(((?:[^()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*)\)/g;
const DOC_NAMES = /\b(docOn|docAs|docNamed|orderedAs|itemsNamed)\(|\.label\.en\)|\bDOC\[[^\]]+\]\.name\b/;
const docCase = (l) => [...l.matchAll(LIST_CALL)].filter((m) => (m[1] === "Bi" || /(^|,)\s*"en"\s*(,|$)/.test(m[2])) && DOC_NAMES.test(m[2]) && !/things: true|lower(First)?\(|toLowerCase\(/.test(m[2])).length;

const rules = {
  // who stands for the importer worked out by hand: the importer named where its broker running a client's file off Sila
  // acts for it (view.ts importerSide, ТК ЕАЭС ст. 405), in a rule of who acts or a notice it is sent; a new one reads
  // importerSide, or says by its rule why the step stays the client's own (its bank, its money, its broker's choice:
  // docs/build/CONSOLIDATION.md, RC-C)
  "importer-hand": (src, f) => f !== ACTIONS && f !== "web/src/lib/sila/policy.ts" ? 0 : src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
    .map((l) => [...l.matchAll(/\ba\.org [!=]== s\.importer\b|\bnotify\(st, [^,\n]+, s\.importer\b/g)].length).reduce((a, b) => a + b, 0),
  // a company's desk worked out from its kind by hand: policy.ts deskOfKind is the one, and COMMAND_DESKS the one table of
  // which desks send each command, read by the rules and the server's registry alike (docs/build/CONSOLIDATION.md, RC-A)
  // a command's own request for documents: the act table alone says whether, and for what, a company is asked now
  // (actions.ts tellActs); what a command still words is only its words for the same ask (docs/build/CONSOLIDATION.md, C2)
  "hand-asks": (src, f) => f !== ACTIONS ? 0 : src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
    .map((l) => [...l.matchAll(/mail: "documents_asked", asks: (?!n\.asks)/g)].length).reduce((a, b) => a + b, 0),
  "hand-desks": (src, f) => f === "web/src/lib/sila/policy.ts" ? 0 : src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
    .map((l) => [...l.matchAll(/\? "broker" : "trade"\b|=== "operator" \? "admin"|=== "customs" \? "customs"/g)].length).reduce((a, b) => a + b, 0),
  "doc-lists": (src, f) => f === CATALOG || f === TYPES ? 0 : src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l) && new Set([...l.matchAll(TRANSPORT)].map((m) => m[1])).size >= 2).length,
  "check-picks": (src, f) => f === ENGINE ? 0 : [...src.matchAll(/\.key [!=]== "([a-z][a-z0-9-]*)"/g)].filter((m) => CHECK_KEYS.has(m[1])).length
    + [...src.matchAll(/\[("[a-z][a-z0-9-]*"(?:, "[a-z][a-z0-9-]*")+)\]/g)].filter((m) => m[1].split(", ").every((k) => CHECK_KEYS.has(k.slice(1, -1)))).length,
  // (and the planned sailing date the same way, a number of days to either worked out by hand, or either compared
  // with the clock: "Due to ship" from the moment, "Due to have shipped" from the next day, run E1)
  arrival: (src, f) => f === ENGINE || f === ARRIVAL || EXEMPT.has(f) ? 0 : src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
    .map((l) => [...l.matchAll(/homeDays?\((?:[^()\n]|\((?:[^()\n]|\([^()\n]*\))*\))*\)\s*(<=|>=|<|>)\s*homeDays?\([^()\n]*\bet[ad]\b[^()\n]*\)|homeDays?\([^()\n]*\bet[ad]\b[^()\n]*\)\s*(<=|>=|<|>)\s*homeDays?\(|\bkwDays\([^()\n]*\bet[ad]\b|\bpast\([\w.?!]*\bet[ad]\)|Date\.parse\([\w.?!]*\bet[ad]\)\s*(<=|>=|<|>)/g)].length).reduce((a, b) => a + b, 0),
  "who-inline": (src, f) => f !== ACTIONS ? 0 : [...src.matchAll(/need\(([^\n]*?), "([a-z_]+)"/g)].filter((m) => WHO.test(m[2]) && !callsPolicy(m[1])).length,
  "no-policy": (src, f) => { if (f !== ACTIONS) return 0; const ok = covered(src); return actionBodies(src).filter((x) => !SYSTEM.has(x.name) && !ok(x.body)).length; },
  "button-rule": buttonRule,
  "screen-decides": (src, f) => !/^web\/src\/(components|app)\/.*\.tsx$/.test(f) ? 0
    : [...src.matchAll(/^export (?:const ([a-z]\w*) = \(|function ([a-z]\w*)\()[^)\n]*\b(Me|Shipment|State|ChecklistItem|BankSet|Org)\b/gm)].filter((m) => !/^use[A-Z]/.test(m[1] ?? m[2])).length,
  "local-facts": (src, f) => f === ENGINE ? 0 : [...src.matchAll(/\bconst (shipped|arrived|landed) = (?![^;\n]*\b(shippedBy|shippedOn|hasArrived|shipped|transportIn)\()/g)].length,
  confirms: (src, f) => !/^web\/src\/(components|app)\//.test(f) ? 0 : [...src.matchAll(/tx\("Confirm", /g)].length,
  "display-surgery": (src, f) => !/^web\/src\/(components|app)\/.*\.tsx$/.test(f) ? 0 : src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
    .map((l) => [...l.matchAll(/\b(?:L|say)\((?:[^()\n]|\([^()\n]*\))*\)(?:\.(?:split|slice|substring|substr|charAt|charCodeAt|at)\(|\[\d+\])/g)].length).reduce((a, b) => a + b, 0),
  "first-picked": (src, f) => !/^web\/src\/(components|app)\/.*\.tsx$/.test(f) ? 0 : [...src.matchAll(/useState(?:<[^>]*>)?\([^)]*\[0\]/g)].length,
  "hand-selects": (src, f) => !/^web\/src\/(components|app)\/.*\.tsx$/.test(f) || f === "web/src/components/ui.tsx" ? 0 : [...src.matchAll(/<select\b/g)].length,
  "new-company": (src, f) => f === "web/src/components/sila/new-company.tsx" ? 0 : [...src.matchAll(/\bname:\s*""\s*,\s*email:\s*""\s*,\s*country\b/g)].length,
  "upload-why": (src, f) => !/^web\/src\/(components|app)\/.*\.tsx$/.test(f) ? 0 : [...src.matchAll(/uploadChosen\(/g)]
    .filter((m) => { const c = src.slice(m.index, m.index + 1200).match(/catch\s*(?:\(\w+\))?\s*\{([^}]*)\}/); return !c || !/uploadTrouble\(/.test(c[1]); }).length,
  "through-banks": (src, f) => f === TYPES ? 0 : src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
    .map((l) => [...l.matchAll(/payment [!=]== "(?:lc|cad)" (?:\|\||&&) [\w.()?]*payment [!=]== "(?:cad|lc)"|\["(?:lc|cad)", "(?:cad|lc)"\]/g)].length).reduce((a, b) => a + b, 0),
  "hand-money": (src, f) => f === "web/src/lib/format.ts" ? 0 : src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
    .map((l) => [...l.matchAll(/\b(?:minimum|maximum)FractionDigits\b/g)].length
      + [...l.matchAll(/\b(?:currency|cur)\s*\??\)?\s*\}\s*\$?\{\s*(?:fmtNum\(|[\w.!?()]+\.toLocaleString\()/g)].length).reduce((a, b) => a + b, 0),
  "file-titles": (src) => src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l) && !/\bconst (fileTitle|fileLine) = /.test(l))
    .map((l) => [...l.matchAll(/ · \$\{s\.id\}`|`\$\{s\.id\} · \$\{s\.goods\.(?:en|ru)\}`/g)].length).reduce((a, b) => a + b, 0),
  // (and documents' names joined with a word from a screen's catalogue, ".join(say(UI.text))": "Commercial invoice,
  // Packing list, certificate of origin" on the new-file form, manual run 6, M80)
  "hand-lists": (src, f) => f === "web/src/lib/i18n.ts" ? 0 : src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).map((l) => [...l.matchAll(/\.join\((", ")\)/g)].length
    + (/\bdoc(On|As|Named)\(/.test(l) ? [...l.matchAll(/\.join\((say|L|tx)\(/g)].length : 0)
    // (a list joined by "and" or "or" by hand: "The import permit and The type approval isn't in yet", run 6, M80)
    + [...l.matchAll(/\.join\((" and "|" or ")\)/g)].length
    // (and documents' names listed without their common-noun case: each after the first in lower case, `things`;
    // weighed call by call, as a line holds the English and the Russian together: "…: Commercial invoice, Packing list"
    // in the broker's request and a bank's notice, manual run 6, M94)
    + docCase(l)).reduce((a, b) => a + b, 0),
};

const now = Object.fromEntries(Object.keys(rules).map((k) => [k, {}]));
for (const d of DIRS) for (const abs of files(path.join(root, d))) {
  const f = path.relative(root, abs), src = fs.readFileSync(abs, "utf8");
  for (const [k, count] of Object.entries(rules)) { const n = count(src, f); if (n) now[k][f] = n; }
}
const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const was = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, "utf8")) : undefined;
// (a kind the baseline doesn't hold yet is recorded as it stands by --update, and counts from then on)
const fresh = (k) => process.argv.includes("--update") && !was?.kinds?.[k];
const over = Object.entries(now).flatMap(([k, o]) => Object.entries(o).filter(([f, n]) => was && !fresh(k) && n > (was.kinds?.[k]?.files?.[f] ?? 0)).map(([f, n]) => ({ k, f, n, allowed: was.kinds?.[k]?.files?.[f] ?? 0 })));
const say = { "hand-asks": "requests for documents worded in a command: let the act table ask (actions.ts tellActs), and word it there", "hand-desks": "desks worked out from a company's kind by hand: use policy.ts deskOfKind", "first-picked": "choices that start on the first of their list: start them unset (\"\"), and let the person pick", "hand-selects": "selects built by hand: use components/ui.tsx Select, which shows a value none of its options carries as unset", "who-inline": "refusals of who may act written in the action: put the rule in policy.ts and have the action and its button read it", "no-policy": "actions reading no rule of the policy: say who may take it in policy.ts", "doc-lists": "lists of transport documents written by hand: use the catalogue's (catalog.ts)", "check-picks": "checks picked by name: read what the check says it means", arrival: "arrival compared from the expected date: use hasArrived", "local-facts": "shipped or arrived worked out on the spot: use shippedBy, shipped or hasArrived", "button-rule": "actions called by a screen that reads none of their rules: show the button by the rule its action checks (policy.ts)", "screen-decides": "functions a screen exports that work something out from the file's state: put them in the rules core (web/src/lib/sila) and have the screen call them", "hand-lists": "lists joined by hand, or documents listed without things: true: build them with listBi (i18n.ts)", "file-titles": "notice titles or lines naming the file by hand: build them with fileTitle or fileLine (titles.ts)", confirms: "Confirm buttons: say above each what it confirms (a question from its words function), then add it to the baseline by hand", "new-company": "companies named by name and e-mail with fields written by hand: use NewCompanyFields and newCompany (components/sila/new-company.tsx)", "hand-money": "money formatted by hand: write amounts with fmtMoney or fmtAmount, unit prices with fmtPrice (format.ts)", "through-banks": "files paid through the banks tested by hand: call types.ts throughBanks(s), or financeable(s)", "upload-why": "uploads whose failure the screen words itself: say it with lib/live/state.ts uploadTrouble(files, tx, error)", "display-surgery": "text from the localizer cut, split or indexed: take initials with initialsOf, cut plainText(...) (i18n.ts)" };

const sort = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
if (process.argv.includes("--update")) {
  if (over.length) { for (const x of over) console.error(`${x.f}: ${x.n} ${say[x.k]}, ${x.allowed} before`); process.exit(1); }
  const kinds = Object.fromEntries(Object.entries(now).map(([k, o]) => [k, { total: total(o), files: sort(o) }]));
  fs.writeFileSync(BASELINE, `${JSON.stringify({ note: "Facts about a file still worked out by hand outside the function that holds them (server/scripts/check-facts.mjs): each count may only fall.", kinds }, null, 1)}\n`);
  console.log(`facts baseline recorded: ${Object.entries(kinds).map(([k, v]) => `${v.total} ${k}`).join(", ")}`);
  process.exit(0);
}
if (!was) { console.error("no facts baseline: run node server/scripts/check-facts.mjs --update"); process.exit(1); }
if (over.length) { for (const x of over) console.error(`${x.f}: ${x.n} ${say[x.k]} (${x.allowed} allowed)`); process.exit(1); }
const fell = Object.entries(now).filter(([k, o]) => total(o) < (was.kinds?.[k]?.total ?? 0));
console.log(`facts ok: ${Object.entries(now).map(([k, o]) => `${total(o)} ${k}`).join(", ")}${fell.length ? " (fewer than recorded: run with --update to hold the gain)" : ""}`);
