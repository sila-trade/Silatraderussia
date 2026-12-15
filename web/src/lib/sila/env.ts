/**
 * Where the rules get the time, new identifiers and hashes (docs/adr/0001). The browser keeps the defaults, which the
 * demo's scenario was built with; the server installs its clock, identifiers from a CSPRNG and SHA-256, so history
 * hashes, fingerprints and request links are real there.
 */
export type Env = {
  /** milliseconds since the epoch */
  now: () => number;
  /** a new identifier with a prefix ("DOC", "REQ", ...) */
  id: (prefix: string) => string;
  /** a request link's secret */
  token: () => string;
  /** a hex digest of a string (history hashes, fingerprints of documents Sila makes) */
  digest: (s: string) => string;
  /** the next file number, when the server numbers files from its sequence (the demo counts its own) */
  fileRef: () => string | undefined;
  /** a command starts running (tests reset their identifiers here) */
  begin?: () => void;
  /**
   * The demo makes up what it has no data for (a document's contents, goods lines, container numbers) so its scenario
   * plays through. The real product never does: a document holds only what its sender stated (docs/adr/0007).
   */
  fabricate: boolean;
  /**
   * The state an action runs on holds only what its viewer sees (a signed-in browser), not every company the action
   * names: a company it doesn't hold is the server's to judge. The server loads each one an action names, and the demo
   * holds them all.
   */
  partial?: boolean;
  /**
   * A sandbox deployment, for trying Sila out: it also lists Sila's test bank, whose link reaches any
   * mailbox, so a bank's part can be played through. A production deployment never does.
   */
  sandbox?: boolean;
  /**
   * eBLs issued, received and passed on in Sila. On unless the deployment turns them off: the Russian deployment does
   * (server config EBL, off by default) until Russian law gives an eBL kept in Sila a basis (КТМ РФ ст. 117), and a bill
   * is then on paper or a sea waybill (QA CF-06).
   */
  ebl?: boolean;
  /**
   * Agencies act on Sila: check, plan, ask, record their decisions. Off: each agency sees its files on its desk as the
   * product shows them, and acts in its own system only, so nothing in the trade's or the broker's path can wait on one
   * (docs/build/MVP-PLAN.md §1). The agencies' acts stay built and tested for when they are turned on.
   */
  agenciesAct?: boolean;
  /**
   * Agencies on Sila at all. Off in the MVP (decided 27 October, docs/build/MVP-PLAN.md §1): no file reaches an agency,
   * and the trade's, the broker's and customs' screens name none beyond the documents the law asks of the trader on the
   * checklist and the bans its checks look for. Their desks and acts stay built and tested for a later stage.
   */
  agencies?: boolean;
  /**
   * What follows the filing (ending.ts): each body's decision, customs' release, the port, the holds after release. On
   * (the owner, 8 December): records by choice of what the customs system shows, never steps, reminders or terms; the
   * file closes when the goods are released. `false` turns them off.
   */
  afterFiling?: boolean;
  /**
   * Help inside the product (help.tsx): a company or a brokerage asks Sila's team from the header, and Sila's team answers
   * under Help. Off until the owner decides to deploy it (27 October); built and tested meanwhile.
   */
  help?: boolean;
};

/**
 * The demo's hash: deterministic and fast, not cryptographic. 64 hex digits from eight rounds of FNV-1a over the whole
 * input, each from its own starting value, each mixed with MurmurHash3's finaliser. (It used to keep four bits of state,
 * so ids cut from its tail collided one time in sixteen.)
 */
export function demoHash(seed: string) {
  let out = "";
  for (let r = 0; r < 8; r++) {
    let x = (2166136261 ^ Math.imul(r + 1, 0x9e3779b9)) >>> 0;
    for (let i = 0; i < seed.length; i++) { x ^= seed.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; }
    x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b) >>> 0; x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35) >>> 0; x ^= x >>> 16;
    out += (x >>> 0).toString(16).padStart(8, "0");
  }
  return out;
}

let n = 0;
const demoId = (p: string) => `${p}-${Date.now().toString(36).slice(-5)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 5)}`.toUpperCase();

const DEFAULTS: Env = { now: () => Date.now(), id: demoId, token: () => demoId("t").toLowerCase(), digest: demoHash, fileRef: () => undefined, fabricate: true };
let env: Env = DEFAULTS;

/** Install the server's clock, identifiers and hash (or a test's). */
export function setEnv(e: Partial<Env>) { env = { ...env, ...e }; }
export const inSandbox = () => !!env.sandbox;
export const eblOn = () => env.ebl !== false;
export const agenciesAct = () => !!env.agenciesAct;
export const agenciesOn = () => !!env.agencies;
export const afterFilingOn = () => env.afterFiling !== false;
export const helpOn = () => !!env.help;
/** Every deployment switch the rules read, as it stands: what a recorded command ran under (server/test/record-setup.ts),
 * so a replay runs under the same, never a list kept by hand beside this one. */
export const switches = () => ({ sandbox: inSandbox(), ebl: eblOn(), agenciesAct: agenciesAct(), agencies: agenciesOn(), afterFiling: afterFilingOn(), help: helpOn() });
export function resetEnv() { env = DEFAULTS; }
/** Run with some settings changed, then put them back (the demo's scenario is built with the demo's own). */
export function withEnv<T>(e: Partial<Env>, fn: () => T): T {
  const saved = env;
  env = { ...env, ...e };
  try { return fn(); } finally { env = saved; }
}

export const clock = () => env.now();
export const nowIso = () => new Date(env.now()).toISOString();
export const newId = (prefix: string) => env.id(prefix);
export const newToken = () => env.token();
export const digest = (s: string) => env.digest(s);
export const fileRef = () => env.fileRef();
export const beginRun = () => env.begin?.();
/** The demo's made-up data is allowed (false on the server and in the live app). */
export const fabricating = () => env.fabricate;
export const partialState = () => !!env.partial;
