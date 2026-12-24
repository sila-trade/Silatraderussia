"use client";
import { emptyWorld, OWN_WORLD, withAccounts } from "./demo-accounts";
import { useSyncExternalStore } from "react";
import { applyTariff, COMMANDS, type CommandName, Missing, type NewShipment, Refused, type Registration } from "./actions";
import { clearProblem, reportProblem } from "../problems";
import { openedSinceAsked, recheck } from "./engine";
import { seed, VERSION } from "./seed";
import { loadTariff, setRates, setRatesByDay } from "./tariff";
import { setCountryRisk } from "./diligence";
import type { Notice, State, Ws } from "./types";
import type { Actor } from "./policy";
import { LIVE, SHOWING } from "../mode";
import { setEnv } from "./env";
import { preview } from "../live/preview";

// The browser's side of the state. In the demo it is the whole world, kept in this browser. In live mode it is the
// viewer's slice from the server (live.ts installs the transport): each action runs here first for instant feedback,
// then on the server, whose answer replaces this copy. The actions themselves are in actions.ts.

export type { Actor } from "./policy";
export type { Confirmed, Correction, NewMember, NewShipment, OrgDetails, Registration } from "./actions";
export { AGENT, byLink, eblReady, messagesBetween, onBoardYet, noticesFor, unreadFor, untouched } from "./actions";

// the live product never makes anything up (docs/adr/0007): the same rule the server runs with
if (LIVE) setEnv({ fabricate: false, partial: true });

const BASE_KEY = "sila_state";
// an account that works in a demo of its own keeps it under its own key (demo-accounts.ts OWN_WORLD); the rest share one
const ownWorld = (): string | undefined => {
  try { const u = (JSON.parse(localStorage.getItem("sila_session") ?? "null") as { user?: string } | null)?.user; return u && OWN_WORLD.has(u) ? u : undefined; } catch { return undefined; }
};
const keyFor = (own?: string) => (own ? `${BASE_KEY}:${own}` : BASE_KEY);
let KEY = BASE_KEY;
/** A new demo for this browser's account: its own, empty of examples, or the shared one with them and the account sets. */
const freshWorld = (own?: string): State => { const st = { ...seed(), print: SEED_PRINT }; return own ? emptyWorld(st) : withAccounts(st); };
// what this build seeds the demo from (next.config.ts): a browser holding a demo seeded from anything else reseeds
const SEED_PRINT = process.env.NEXT_PUBLIC_SEED_PRINT ?? "";
const EVT = "sila-state";

let state: State | null = null;
/** Live mode, before the server's slice arrives: nothing (never the demo's scenario). */
const EMPTY: State = { v: VERSION, seededAt: "", orgs: {}, people: {}, docs: {}, shipments: [], papers: [], mandates: [], requests: [], verifications: [], reviews: [], rules: [], notices: [], messages: [], mails: [], audit: [], measures: [], bankSets: [] };
const listeners = new Set<() => void>();

/**
 * Live mode: where the state comes from and where commands go. `send` returns the server's answer for the command (a
 * new file's number, a document set's reference) once the server has applied it.
 */
export type Transport = { send: (name: CommandName, args: unknown[]) => Promise<unknown>; initial: () => State; watch?: (cb: () => void) => () => void };
let transport: Transport | null = null;
export function setTransport(t: Transport) { transport = t; state = null; tariffApplied = true; }
export const isLive = () => !!transport;

function load(): State {
  // (the demo: held until another account's own demo is due on this browser, signed in or out)
  if (state && (transport || LIVE || SHOWING || KEY === keyFor(ownWorld()))) return state;
  // a product view on the site: the example scenario, in this frame only (showScene sets it before anything renders)
  if (SHOWING) return (state = seed());
  if (transport) return (state = transport.initial());
  if (LIVE) return EMPTY;
  const own = ownWorld();
  KEY = keyFor(own);
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as State;
      if (s.v === VERSION && (s.print ?? "") === SEED_PRINT) return (state = own ? s : withAccounts(s));
    }
  } catch { /* storage blocked or corrupt: reseed */ }
  state = freshWorld(own);
  persist();
  return state;
}

function persist() {
  if (transport || SHOWING) return;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
}

function emit() { listeners.forEach((l) => l()); }

function subscribe(cb: () => void) {
  listeners.add(cb);
  loadTariff().then(() => { if (!LIVE) applyTariffEverywhere(); });
  const onStorage = (e: StorageEvent) => { if ((e.key === KEY || e.key === "sila_session") && !transport) { state = null; emit(); } };
  // another account signed in on this browser: its own demo, or the shared one
  const onSession = () => { if (!transport && !LIVE && keyFor(ownWorld()) !== KEY) { state = null; emit(); } };
  window.addEventListener("storage", onStorage);
  window.addEventListener("sila-session", onSession);
  const unwatch = transport?.watch?.(() => { state = null; emit(); });
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); window.removeEventListener("sila-session", onSession); unwatch?.(); };
}

const SERVER: State | null = null;
export function useSila(): State {
  const st = useSyncExternalStore(subscribe, load, () => (LIVE ? EMPTY : SERVER ?? (seedCache ??= seed("2026-10-01T09:00:00.000Z"))));
  return st;
}
let seedCache: State | null = null;

/** Live mode: the server sent a fresh slice. */
export function replaceState(next: State) {
  // the rates the server converts with, so estimates here match its own
  if (next.fx) setRates(next.fx.rub, { date: next.fx.date, source: next.fx.source });
  if (next.fxDays) setRatesByDay(next.fxDays);
  // and FATF's lists as the server last read them
  if (next.countryRisk) setCountryRisk(next.countryRisk);
  state = next;
  window.dispatchEvent(new Event(EVT));
  emit();
}

/**
 * Apply a change to a deep copy, then save and notify every view. A change that names a missing file does nothing; one
 * the rules refuse does nothing either, and the screen shows why.
 */
function update<R>(fn: (s: State) => R): { out?: R; refused?: true } {
  const next = JSON.parse(JSON.stringify(load())) as State;
  let out: R;
  try { out = fn(next); } catch (e) {
    if (e instanceof Missing) return {};
    if (e instanceof Refused) { reportProblem(e.reason); return { refused: true }; }
    throw e;
  }
  state = next;
  persist();
  window.dispatchEvent(new Event(EVT));
  emit();
  return { out };
}

/** The same on a copy that is then dropped: whether this browser's copy would refuse it, without applying it here. */
function probe<R>(fn: (s: State) => R): { refused?: true } {
  try { fn(JSON.parse(JSON.stringify(load())) as State); } catch (e) {
    if (e instanceof Missing) return {};
    if (e instanceof Refused) { reportProblem(e.reason); return { refused: true }; }
    throw e;
  }
  return {};
}
/**
 * Commands that make something new, which the next act names by its id (a company in the directory, a person at it): in
 * live mode they wait for the server's copy, which carries the id the server gave it, instead of showing this browser's
 * own, under an id the server never had.
 */
const CREATES = new Set<string>(["addOrg", "addPersonAt"]);

type Fn<N extends CommandName> = (typeof COMMANDS)[N];
type Args<N extends CommandName> = Fn<N> extends (st: State, a: never, ...args: infer P) => unknown ? P : never;
type Out<N extends CommandName> = ReturnType<Fn<N>>;
/** A signed act as its screen makes it: the command and its arguments, which the signing binds (SEC-06) and the act then
 * sends, unchanged (runSigned). */
export type SignedAct<N extends CommandName = CommandName> = { name: N; args: Args<N> };
export const signedAct = <N extends CommandName>(name: N, ...args: Args<N>): SignedAct<N> => ({ name, args });
export const runSigned = <N extends CommandName>(a: Actor, act: SignedAct<N>) => command(act.name, a, ...act.args);

/**
 * Run an action on this browser's copy. In live mode it also goes to the server, and the promise resolves with the
 * server's answer; in the demo it resolves with the local one.
 */
/** Commands that only record a view or a read. */
const QUIET = new Set<string>(["openedLink", "viewPack", "viewAgencyFile", "readMessages", "markRead", "openAsked"]);

function command<N extends CommandName>(name: N, a: Actor | null, ...args: Args<N>): Promise<Out<N> | undefined> {
  if (LIVE && !transport) return Promise.resolve(undefined);
  // Sila's admin viewing a customs or agency desk: nothing is done from it (what only marks a read is let go quietly)
  if (LIVE && preview()) {
    if (!QUIET.has(name)) reportProblem({ en: "You're viewing this desk as its officer: acting stays with them.", ru: "Вы просматриваете это рабочее место как его должностное лицо: действовать остается за ним." });
    return Promise.resolve(undefined);
  }
  const run = (st: State) => (COMMANDS[name] as (st: State, a: Actor | null, ...args: unknown[]) => Out<N>)(st, a, ...args);
  if (LIVE && transport && CREATES.has(name)) {
    if (probe(run).refused) return Promise.resolve(undefined);
    if (!QUIET.has(name)) clearProblem();
    return transport.send(name, args as unknown[]) as Promise<Out<N> | undefined>;
  }
  const local = update(run);
  // refused here: the server would refuse it too, so it isn't sent
  if (local.refused) return Promise.resolve(undefined);
  // (let through: an earlier refusal no longer stands; the server's own refusal, if any, says itself again)
  if (!QUIET.has(name)) clearProblem();
  if (transport) return transport.send(name, args as unknown[]) as Promise<Out<N> | undefined>;
  return Promise.resolve(local.out);
}

/** the ТН ВЭД decides which agencies release the goods: applied to every file once the full tariff has loaded. */
let tariffApplied = false;
function applyTariffEverywhere() {
  if (tariffApplied || typeof window === "undefined") return;
  tariffApplied = true;
  update((st) => { for (const s of st.shipments) { applyTariff(st, s); recheck(st, s); } });
}

/** A product view on the site: the example scenario as the view needs it (docs/build/FILMS_AND_SITE.md). */
export async function showScene(prep?: (st: State) => void) {
  if (!SHOWING) return;
  await loadTariff();
  const st = seed();
  for (const s of st.shipments) { applyTariff(st, s); recheck(st, s); }
  prep?.(st);
  state = st;
  tariffApplied = true;
  emit();
}

export function resetDemo() {
  if (transport) return;
  state = freshWorld(ownWorld());
  persist();
  emit();
}

/**
 * Put one file back as it was at the start, so its walk-through can be shown again: the file and its history, its
 * documents, the requests, reviews and messages on it, and the notices about it. Everything else stays as it is.
 */
export function restoreFile(id: string) {
  if (transport) return;
  update((st) => {
    const fresh = seed(st.seededAt);
    const s = fresh.shipments.find((x) => x.id === id);
    const i = st.shipments.findIndex((x) => x.id === id);
    if (!s || i < 0) return;
    st.shipments[i] = s;
    for (const k of Object.keys(st.docs)) if (st.docs[k].shipment === id) delete st.docs[k];
    for (const [k, d] of Object.entries(fresh.docs)) if (d.shipment === id) st.docs[k] = d;
    st.requests = [...st.requests.filter((r) => r.shipment !== id), ...fresh.requests.filter((r) => r.shipment === id)];
    st.reviews = [...st.reviews.filter((r) => r.shipment !== id), ...fresh.reviews.filter((r) => r.shipment === id)];
    st.messages = [...st.messages.filter((m) => m.shipment !== id), ...fresh.messages.filter((m) => m.shipment === id)];
    const about = (n: Notice) => n.href.includes(`id=${id}`);
    st.notices = [...st.notices.filter((n) => !about(n)), ...fresh.notices.filter(about)].sort((a, b) => b.at.localeCompare(a.at));
  });
}

// ------------------------------------------------------------------ the actions, as the screens call them

/** A new file: resolves with its number once it is opened (by the server, in live mode). */
export const createShipment = async (a: Actor, d: NewShipment): Promise<string> => (await command("createShipment", a, d)) ?? "";
/** A supplier not on Sila yet: resolves with its company record. */
export const inviteOrg = async (a: Actor, ...args: Args<"inviteOrg">): Promise<string> => (await command("inviteOrg", a, ...args)) ?? "";
/** A document set for a bank: resolves with its reference. */
export const makeBankSet = (a: Actor, ...args: Args<"makeBankSet">) => command("makeBankSet", a, ...args);
export const nameBank = (a: Actor, ...args: Args<"nameBank">) => { command("nameBank", a, ...args); };
export const replyQuestion = (a: Actor, ...args: Args<"replyQuestion">) => { command("replyQuestion", a, ...args); };
export const presentBankSet = (a: Actor, ...args: Args<"presentBankSet">) => { command("presentBankSet", a, ...args); };
export const presentAsTheyAre = (a: Actor, ...args: Args<"presentAsTheyAre">) => { command("presentAsTheyAre", a, ...args); };
export const recordBankAct = (a: Actor, ...args: Args<"recordBankAct">) => { command("recordBankAct", a, ...args); };
export const answerAmendment = (a: Actor, ...args: Args<"answerAmendment">) => { command("answerAmendment", a, ...args); };
export const answerWaiver = (a: Actor, ...args: Args<"answerWaiver">) => { command("answerWaiver", a, ...args); };
export const honourCollection = (a: Actor, ...args: Args<"honourCollection">) => { command("honourCollection", a, ...args); };
export const recordBankRelease = (a: Actor, ...args: Args<"recordBankRelease">) => { command("recordBankRelease", a, ...args); };
export const reviewRegAnalysis = (a: Actor, ...args: Args<"reviewRegAnalysis">) => command("reviewRegAnalysis", a, ...args);
export const assignFile = (a: Actor, ...args: Args<"assignFile">) => command("assignFile", a, ...args);
export const recordCollectionAnswer = (a: Actor, ...args: Args<"recordCollectionAnswer">) => command("recordCollectionAnswer", a, ...args);
export const recordGuarantee = (a: Actor, ...args: Args<"recordGuarantee">) => { command("recordGuarantee", a, ...args); };
export const returnGuarantee = (a: Actor, ...args: Args<"returnGuarantee">) => { command("returnGuarantee", a, ...args); };
export const returnGuaranteeToBank = (a: Actor, ...args: Args<"returnGuaranteeToBank">) => { command("returnGuaranteeToBank", a, ...args); };
export const cancelGuarantee = (a: Actor, ...args: Args<"cancelGuarantee">) => { command("cancelGuarantee", a, ...args); };
export const askAnotherBank = (a: Actor, ...args: Args<"askAnotherBank">) => { command("askAnotherBank", a, ...args); };
export const chooseValuationMethod = (a: Actor, ...args: Args<"chooseValuationMethod">) => { command("chooseValuationMethod", a, ...args); };
export const stateDeclarationBoxes = (a: Actor, ...args: Args<"stateDeclarationBoxes">) => { command("stateDeclarationBoxes", a, ...args); };
export const recordDutyExempt = (a: Actor, ...args: Args<"recordDutyExempt">) => { command("recordDutyExempt", a, ...args); };
export const confirmPayment = (a: Actor, ...args: Args<"confirmPayment">) => { command("confirmPayment", a, ...args); };
export const markPaid = (a: Actor, ...args: Args<"markPaid">) => { command("markPaid", a, ...args); };
export const confirmPriceChange = (a: Actor, ...args: Args<"confirmPriceChange">) => { command("confirmPriceChange", a, ...args); };
export const recordRelease = (a: Actor, ...args: Args<"recordRelease">) => { command("recordRelease", a, ...args); };
export const recordEarlyRelease = (a: Actor, ...args: Args<"recordEarlyRelease">) => { command("recordEarlyRelease", a, ...args); };
export const openAsked = (a: Actor, ...args: Args<"openAsked">) => { command("openAsked", a, ...args); };
export const receiveBills = (a: Actor, ...args: Args<"receiveBills">) => { command("receiveBills", a, ...args); };
export const sendAdvice = (a: Actor, ...args: Args<"sendAdvice">) => { command("sendAdvice", a, ...args); };
export const sendSetOriginals = (a: Actor, ...args: Args<"sendSetOriginals">) => { command("sendSetOriginals", a, ...args); };
export const receiveOriginals = (a: Actor, ...args: Args<"receiveOriginals">) => { command("receiveOriginals", a, ...args); };
export const sendOriginals = (a: Actor, ...args: Args<"sendOriginals">) => { command("sendOriginals", a, ...args); };
export const returnOriginals = (a: Actor, ...args: Args<"returnOriginals">) => { command("returnOriginals", a, ...args); };
export const setCollectionTerms = (a: Actor, ...args: Args<"setCollectionTerms">) => { command("setCollectionTerms", a, ...args); };
export const instructCollection = (a: Actor, ...args: Args<"instructCollection">) => { command("instructCollection", a, ...args); };
export const refuseCollection = (a: Actor, ...args: Args<"refuseCollection">) => { command("refuseCollection", a, ...args); };
export const declineCredit = (a: Actor, ...args: Args<"declineCredit">) => { command("declineCredit", a, ...args); };
export const declineAmendment = (a: Actor, ...args: Args<"declineAmendment">) => { command("declineAmendment", a, ...args); };
export const answerCollection = (a: Actor, ...args: Args<"answerCollection">) => command("answerCollection", a, ...args);
export const answerOrder = (a: Actor, ...args: Args<"answerOrder">) => { command("answerOrder", a, ...args); };
export const answerOrderChange = (a: Actor, ...args: Args<"answerOrderChange">) => { command("answerOrderChange", a, ...args); };
export const withdrawOrderChange = (a: Actor, ...args: Args<"withdrawOrderChange">) => { command("withdrawOrderChange", a, ...args); };
export const declineRequest = (a: Actor, ...args: Args<"declineRequest">) => command("declineRequest", a, ...args);
export const releaseGoods = (a: Actor, ...args: Args<"releaseGoods">) => { command("releaseGoods", a, ...args); };
export const instructBankOnGoods = (a: Actor, ...args: Args<"instructBankOnGoods">) => { command("instructBankOnGoods", a, ...args); };
/** A company registering itself (the demo's sign-up; live mode registers through the server's accounts). */
export const registerCompany = async (r: Registration, invite?: string) => await command("registerCompany", null, r, invite);

/** A request link opened for the first time, or for the first time since another document was asked on it (the core's
 * own rule, engine.ts openedSinceAsked): the link acts as the party it was sent to. */
export function openedLink(token: string) {
  const r = load().requests.find((x) => x.token === token);
  if (!r || openedSinceAsked(r)) return;
  command("openedLink", { org: r.to, person: "" }, token);
}
/** A supplier who answered a request link finishes the pre-filled sign-up. */
export const claimAccount = (orgId: string, contactName: string) => { command("claimAccount", { org: orgId, person: "" }, orgId, contactName); };
/** An invited colleague signing in for the first time. */
export function joined(personId: string) {
  const p = load().people[personId];
  if (p?.invited) command("joined", { org: p.org, person: personId });
}
/** Mark what `other` sent to this person's company as read (only on one file when `shipment` is given; only what
 * `person` there wrote, when named). */
export function readMessages(a: Actor, other: string, shipment?: string, person?: string) {
  if (!load().messages.some((m) => m.to === a.org && m.from === other && !m.read && (!shipment || m.shipment === shipment) && (!person || !m.toPerson || m.by === person))) return;
  command("readMessages", a, other, shipment, person);
}
export const markRead = (ws: Ws, org: string, person?: string) => { command("markRead", { org, person: person ?? "" }, ws); };

export const surrenderEbl = (a: Actor, ...args: Args<"surrenderEbl">) => { command("surrenderEbl", a, ...args); };
export const eblToPaper = (a: Actor, ...args: Args<"eblToPaper">) => { command("eblToPaper", a, ...args); };
export const answerSurrender = (a: Actor, ...args: Args<"answerSurrender">) => { command("answerSurrender", a, ...args); };
export const askLine = (a: Actor, ...args: Args<"askLine">) => { command("askLine", a, ...args); };
export const askForOrder = (a: Actor, ...args: Args<"askForOrder">) => { command("askForOrder", a, ...args); };
export const nameForwarder = (a: Actor, ...args: Args<"nameForwarder">) => { command("nameForwarder", a, ...args); };
export const handOver = (a: Actor, ...args: Args<"handOver">) => { command("handOver", a, ...args); };
export const setCarriage = (a: Actor, ...args: Args<"setCarriage">) => { command("setCarriage", a, ...args); };
export const askDocument = (a: Actor, ...args: Args<"askDocument">) => { command("askDocument", a, ...args); };
export const withdrawAsk = (a: Actor, ...args: Args<"withdrawAsk">) => { command("withdrawAsk", a, ...args); };
export const shareAsk = (a: Actor, ...args: Args<"shareAsk">) => { command("shareAsk", a, ...args); };
export const sendDoc = (a: Actor, ...args: Args<"sendDoc">) => { command("sendDoc", a, ...args); };
export const releaseByTelex = (a: Actor, ...args: Args<"releaseByTelex">) => { command("releaseByTelex", a, ...args); };
export const arrangeClearance = (a: Actor, ...args: Args<"arrangeClearance">) => { command("arrangeClearance", a, ...args); };
export const takeBack = (a: Actor, ...args: Args<"takeBack">) => { command("takeBack", a, ...args); };
export const nameBroker = (a: Actor, ...args: Args<"nameBroker">) => { command("nameBroker", a, ...args); };
export const nameSupplier = (a: Actor, ...args: Args<"nameSupplier">) => { command("nameSupplier", a, ...args); };
export const startBl = (a: Actor, ...args: Args<"startBl">) => { command("startBl", a, ...args); };
export const saveBl = (a: Actor, ...args: Args<"saveBl">) => { command("saveBl", a, ...args); };
export const sendBlForCheck = (a: Actor, ...args: Args<"sendBlForCheck">) => { command("sendBlForCheck", a, ...args); };
export const answerBl = (a: Actor, ...args: Args<"answerBl">) => { command("answerBl", a, ...args); };
export const issueBl = (a: Actor, ...args: Args<"issueBl">) => { command("issueBl", a, ...args); };
export const endorseEbl = (a: Actor, ...args: Args<"endorseEbl">) => { command("endorseEbl", a, ...args); };
export const transferEbl = (a: Actor, ...args: Args<"transferEbl">) => { command("transferEbl", a, ...args); };
export const nameSellerBank = (a: Actor, ...args: Args<"nameSellerBank">) => { command("nameSellerBank", a, ...args); };
export const askAmendment = (a: Actor, ...args: Args<"askAmendment">) => { command("askAmendment", a, ...args); };
export const endBlAmendment = (a: Actor, ...args: Args<"endBlAmendment">) => { command("endBlAmendment", a, ...args); };
export const addDocument = (a: Actor, ...args: Args<"addDocument">) => { command("addDocument", a, ...args); };
export const reuseContract = (a: Actor, ...args: Args<"reuseContract">) => { command("reuseContract", a, ...args); };
export const takeTripDoc = (a: Actor, ...args: Args<"takeTripDoc">) => { command("takeTripDoc", a, ...args); };
export const confirmCodes = (a: Actor, ...args: Args<"confirmCodes">) => { command("confirmCodes", a, ...args); };
export const requestItems = (a: Actor, ...args: Args<"requestItems">) => { command("requestItems", a, ...args); };
export const updateDates = (a: Actor, ...args: Args<"updateDates">) => { command("updateDates", a, ...args); };
export const addInvoice = (a: Actor, ...args: Args<"addInvoice">) => { command("addInvoice", a, ...args); };
export const dropInvoice = (a: Actor, ...args: Args<"dropInvoice">) => { command("dropInvoice", a, ...args); };
export const chooseSender = (a: Actor, ...args: Args<"chooseSender">) => { command("chooseSender", a, ...args); };
export const askFinancing = (a: Actor, ...args: Args<"askFinancing">) => { command("askFinancing", a, ...args); };
export const answerFinancing = (a: Actor, ...args: Args<"answerFinancing">) => { command("answerFinancing", a, ...args); };
export const cancelShipment = (a: Actor, ...args: Args<"cancelShipment">) => { command("cancelShipment", a, ...args); };
export const sendCreditCancel = (a: Actor, ...args: Args<"sendCreditCancel">) => { command("sendCreditCancel", a, ...args); };
export const answerCreditCancel = (a: Actor, ...args: Args<"answerCreditCancel">) => { command("answerCreditCancel", a, ...args); };
export const recordCreditCancel = (a: Actor, ...args: Args<"recordCreditCancel">) => { command("recordCreditCancel", a, ...args); };
export const deleteShipment = (a: Actor, ...args: Args<"deleteShipment">) => command("deleteShipment", a, ...args);
export const clearFiles = (a: Actor, ...args: Args<"clearFiles">) => command("clearFiles", a, ...args);
export const recordExemption = (a: Actor, ...args: Args<"recordExemption">) => { command("recordExemption", a, ...args); };
export const notListed = (a: Actor, ...args: Args<"notListed">) => { command("notListed", a, ...args); };
export const isListed = (a: Actor, ...args: Args<"isListed">) => { command("isListed", a, ...args); };
export const listedAgain = (a: Actor, ...args: Args<"listedAgain">) => { command("listedAgain", a, ...args); };
export const setDevice = (a: Actor, ...args: Args<"setDevice">) => { command("setDevice", a, ...args); };
export const chooseProducts = (a: Actor, ...args: Args<"chooseProducts">) => { command("chooseProducts", a, ...args); };
export const setProformaServes = (a: Actor, ...args: Args<"setProformaServes">) => { command("setProformaServes", a, ...args); };
export const setPurpose = (a: Actor, ...args: Args<"setPurpose">) => { command("setPurpose", a, ...args); };
export const declareWithoutPreference = (a: Actor, ...args: Args<"declareWithoutPreference">) => { command("declareWithoutPreference", a, ...args); };
export const correctDetails = (a: Actor, ...args: Args<"correctDetails">) => { command("correctDetails", a, ...args); };
export const setShared = (a: Actor, ...args: Args<"setShared">) => { command("setShared", a, ...args); };
export const releaseDocuments = (a: Actor, ...args: Args<"releaseDocuments">) => { command("releaseDocuments", a, ...args); };
export const setDistribution = (a: Actor, ...args: Args<"setDistribution">) => { command("setDistribution", a, ...args); };
export const shareWithBank = (a: Actor, ...args: Args<"shareWithBank">) => { command("shareWithBank", a, ...args); };
export const closeBankSpace = (a: Actor, ...args: Args<"closeBankSpace">) => { command("closeBankSpace", a, ...args); };
export const appointBroker = (a: Actor, ...args: Args<"appointBroker">) => command("appointBroker", a, ...args);
export const appointBrokerByEmail = (a: Actor, ...args: Args<"appointBrokerByEmail">) => command("appointBrokerByEmail", a, ...args);
export const chooseBroker = (a: Actor, ...args: Args<"chooseBroker">) => command("chooseBroker", a, ...args);
export const acceptAppointment = (a: Actor, ...args: Args<"acceptAppointment">) => command("acceptAppointment", a, ...args);
export const declineAppointment = (a: Actor, ...args: Args<"declineAppointment">) => command("declineAppointment", a, ...args);
export const acceptShipment = (a: Actor, ...args: Args<"acceptShipment">) => command("acceptShipment", a, ...args);
export const declineShipment = (a: Actor, ...args: Args<"declineShipment">) => command("declineShipment", a, ...args);
export const setMandateSharing = (a: Actor, ...args: Args<"setMandateSharing">) => { command("setMandateSharing", a, ...args); };
export const renewPaper = (a: Actor, ...args: Args<"renewPaper">) => { command("renewPaper", a, ...args); };
export const addPaper = (a: Actor, ...args: Args<"addPaper">) => { command("addPaper", a, ...args); };
export const giveKyb = (a: Actor, ...args: Args<"giveKyb">) => { command("giveKyb", a, ...args); };
export const sendEblAway = (a: Actor, ...args: Args<"sendEblAway">) => { command("sendEblAway", a, ...args); };
export const attachEbl = (a: Actor, ...args: Args<"attachEbl">) => { command("attachEbl", a, ...args); };
export const surrenderElsewhere = (a: Actor, ...args: Args<"surrenderElsewhere">) => { command("surrenderElsewhere", a, ...args); };
export const askSurrender = (a: Actor, ...args: Args<"askSurrender">) => { command("askSurrender", a, ...args); };
export const addOrg = (a: Actor, ...args: Args<"addOrg">) => { command("addOrg", a, ...args); };
export const addPersonAt = (a: Actor, ...args: Args<"addPersonAt">) => { command("addPersonAt", a, ...args); };
export const endMandate = (a: Actor, ...args: Args<"endMandate">) => { command("endMandate", a, ...args); };
export const recordBrokerContract = (a: Actor, ...args: Args<"recordBrokerContract">) => command("recordBrokerContract", a, ...args);
export const inviteClient = (a: Actor, ...args: Args<"inviteClient">) => command("inviteClient", a, ...args);
export const recordClient = (a: Actor, ...args: Args<"recordClient">) => command("recordClient", a, ...args);
export const inviteBroker = (a: Actor, ...args: Args<"inviteBroker">) => command("inviteBroker", a, ...args);
export const changeEmail = (a: Actor, ...args: Args<"changeEmail">) => command("changeEmail", a, ...args);
export const reissueLink = (a: Actor, ...args: Args<"reissueLink">) => command("reissueLink", a, ...args);
export const setContact = (a: Actor, ...args: Args<"setContact">) => command("setContact", a, ...args);
export const dropPartner = (a: Actor, ...args: Args<"dropPartner">) => command("dropPartner", a, ...args);
// Sila's fee (decision В-41): the importer's invoice for a top-up; Sila's «Финансы»
export const requestInvoice = (a: Actor, ...args: Args<"requestInvoice">) => command("requestInvoice", a, ...args);
export const recordTopUp = (a: Actor, ...args: Args<"recordTopUp">) => { command("recordTopUp", a, ...args); };
export const recordRefund = (a: Actor, ...args: Args<"recordRefund">) => { command("recordRefund", a, ...args); };
export const saveSeller = (a: Actor, ...args: Args<"saveSeller">) => { command("saveSeller", a, ...args); };
export const setBilling = (a: Actor, ...args: Args<"setBilling">) => { command("setBilling", a, ...args); };
export const setCustomsCode = (a: Actor, ...args: Args<"setCustomsCode">) => command("setCustomsCode", a, ...args);
export const addMember = (a: Actor, ...args: Args<"addMember">) => { command("addMember", a, ...args); };
export const openJoinLink = (a: Actor, ...args: Args<"openJoinLink">) => command("openJoinLink", a, ...args);
export const closeJoinLink = (a: Actor, ...args: Args<"closeJoinLink">) => { command("closeJoinLink", a, ...args); };
export const decideJoin = (a: Actor, ...args: Args<"decideJoin">) => { command("decideJoin", a, ...args); };
export const setAccess = (a: Actor, ...args: Args<"setAccess">) => { command("setAccess", a, ...args); };
export const removeMember = (a: Actor, ...args: Args<"removeMember">) => { command("removeMember", a, ...args); };
export const closeCompany = (a: Actor) => command("closeCompany", a);
export const returnItem = (a: Actor, ...args: Args<"returnItem">) => { command("returnItem", a, ...args); };
export const askImporter = (a: Actor, ...args: Args<"askImporter">) => { command("askImporter", a, ...args); };
export const answerBrokerAsk = (a: Actor, ...args: Args<"answerBrokerAsk">) => { command("answerBrokerAsk", a, ...args); };
export const prepareDeclaration = (a: Actor, ...args: Args<"prepareDeclaration">) => command("prepareDeclaration", a, ...args);
export const approveDeclaration = (a: Actor, ...args: Args<"approveDeclaration">) => command("approveDeclaration", a, ...args);
export const recordFiled = (a: Actor, ...args: Args<"recordFiled">) => { command("recordFiled", a, ...args); };
export const recordFilingUndone = (a: Actor, ...args: Args<"recordFilingUndone">) => { command("recordFilingUndone", a, ...args); };
export const recordAfterFiling = (a: Actor, ...args: Args<"recordAfterFiling">) => { command("recordAfterFiling", a, ...args); };
export const answerQuestion = (a: Actor, ...args: Args<"answerQuestion">) => { command("answerQuestion", a, ...args); };
export const viewPack = (a: Actor, ...args: Args<"viewPack">) => { command("viewPack", a, ...args); };
export const setDigest = (a: Actor, ...args: Args<"setDigest">) => { command("setDigest", a, ...args); };
export const setBackstop = (a: Actor, ...args: Args<"setBackstop">) => { command("setBackstop", a, ...args); };
export const recordStep = (a: Actor, ...args: Args<"recordStep">) => { command("recordStep", a, ...args); };
export const markReviewed = (a: Actor, ...args: Args<"markReviewed">) => { command("markReviewed", a, ...args); };
export const undoReview = (a: Actor, ...args: Args<"undoReview">) => { command("undoReview", a, ...args); };
export const askQuestion = (a: Actor, ...args: Args<"askQuestion">) => { command("askQuestion", a, ...args); };
export const askDocuments = (a: Actor, ...args: Args<"askDocuments">) => { command("askDocuments", a, ...args); };
export const passOn = (a: Actor, ...args: Args<"passOn">) => { command("passOn", a, ...args); };
export const askOptional = (a: Actor, ...args: Args<"askOptional">) => { command("askOptional", a, ...args); };
export const viewAgencyFile = (a: Actor, ...args: Args<"viewAgencyFile">) => { command("viewAgencyFile", a, ...args); };
export const markAgencyChecked = (a: Actor, ...args: Args<"markAgencyChecked">) => { command("markAgencyChecked", a, ...args); };
export const planAgency = (a: Actor, ...args: Args<"planAgency">) => { command("planAgency", a, ...args); };
export const recordOutcome = (a: Actor, ...args: Args<"recordOutcome">) => { command("recordOutcome", a, ...args); };
export const decideAlert = (a: Actor, ...args: Args<"decideAlert">) => { command("decideAlert", a, ...args); };
export const reviewFinding = (a: Actor, ...args: Args<"reviewFinding">) => { command("reviewFinding", a, ...args); };
export const addAccount = (a: Actor, ...args: Args<"addAccount">) => { command("addAccount", a, ...args); };
export const pickAccount = (a: Actor, ...args: Args<"pickAccount">) => { command("pickAccount", a, ...args); };
export const decideVerification = (a: Actor, ...args: Args<"decideVerification">) => { command("decideVerification", a, ...args); };
export const checkByHand = (a: Actor, ...args: Args<"checkByHand">) => { command("checkByHand", a, ...args); };
export const resolveReview = (a: Actor, ...args: Args<"resolveReview">) => { command("resolveReview", a, ...args); };
export const suspendOrg = (a: Actor, ...args: Args<"suspendOrg">) => { command("suspendOrg", a, ...args); };
export const removeOrg = (a: Actor, ...args: Args<"removeOrg">) => { command("removeOrg", a, ...args); };
export const removePersonAt = (a: Actor, ...args: Args<"removePersonAt">) => { command("removePersonAt", a, ...args); };
export const renamePersonAt = (a: Actor, ...args: Args<"renamePersonAt">) => { command("renamePersonAt", a, ...args); };
export const editOrg = (a: Actor, ...args: Args<"editOrg">) => { command("editOrg", a, ...args); };
export const addRule = (a: Actor, ...args: Args<"addRule">) => { command("addRule", a, ...args); };
export const toggleRule = (a: Actor, ...args: Args<"toggleRule">) => { command("toggleRule", a, ...args); };
export const decideRegChange = (a: Actor, ...args: Args<"decideRegChange">) => { command("decideRegChange", a, ...args); };
export const publishBan = (a: Actor, ...args: Args<"publishBan">) => command("publishBan", a, ...args);
export const liftBan = (a: Actor, ...args: Args<"liftBan">) => { command("liftBan", a, ...args); };
export const sendMessage = (a: Actor, ...args: Args<"sendMessage">) => { command("sendMessage", a, ...args); };
export const submitDocument = (a: Actor, ...args: Args<"submitDocument">) => { command("submitDocument", a, ...args); };
