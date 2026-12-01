"use client";
import { useSyncExternalStore } from "react";
import type { Ws } from "./sila/types";
import { LIVE, SHOWING } from "./mode";
import { chooseSeat, currentMe, ensureMe, seatOf, signInWithPassword, signOut, subscribeMe, type Me } from "./live/session";
import { preview } from "./live/preview";
import { resetLiveState } from "./live/state";
import { clearAllDrafts } from "./drafts";
import { DESK_SEATS } from "./sila/demo-seats";

export type Workspace = Ws;
/**
 * Who is signed in: the workspace, the organisation and the person (in production an account opens one of these).
 * `scope`: an account that opens one workspace only (the customs demo account).
 */
export type Session = { user: string; ws?: Ws; org?: string; person?: string; scope?: Ws; exp: number };

const KEY = "sila_session";
const EVT = "sila-session";
const MAX_AGE_MS = 8 * 60 * 60 * 1000;

// SHA-256 of "username:password" for the demo account, set at build time.
const DEMO_HASH = (process.env.NEXT_PUBLIC_DEMO_HASH ?? "").toLowerCase();

// SHA-256 of "username:password" for the customs-only demo account: it sees the customs workspace and nothing else.
const CUSTOMS_HASH = "3c0ab23f0772732d9ff95cc108156187ddeeda799b403dae7509134a483980e8";

// The accounts that open every workspace and every party, as the owner asked for them (23 November): each its password
// run through PBKDF2-SHA-256, salted with its lower-case username, 600,000 rounds (the OWASP figure), so the site holds
// neither the password nor the username, and a guess costs what it should. The admin account, the owner's own, and the
// brokers' demo account (the owner, 1 December: every seat, for the brokers' first demo tests), and a second one like it
// (the owner, 1 December: "user").
const ACCOUNTS = [
  "a6c22a083625adab9f59f3805aee643da239b36a38637dfe9fba33d8e006a3da",
  "77ef6102b0bb9a177287d5e073f1fb0b741e35a1bb2f6de34ace6165dded0f3a",
  "97a1cb521996abb38b3f0254ae26a22e8f8c069b489287266c6b951c7ef08f40",
  "c0b1e5e08f639a1849f519eec32d3b018342030f90c9225df01688bcf5afc750",
];

/** An account that opens one party in each workspace, as one company the demo imagines would (the owner, 1 December: the
 * brokers' account, "one seat per place"): its importer, its brokerage, its customs post and Sila's own desk, by person. */
export const ONE_SEAT: Record<string, Partial<Record<Ws, string>>> = { broker: DESK_SEATS, user: DESK_SEATS };

export const loginConfigured = true;

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
async function sha256(text: string) {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}
async function pbkdf2(user: string, pass: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(`sila:${user}`), iterations: 600_000 }, key, 256));
}

function read(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    return s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}

let cache: { raw: string | null; value: Session | null } = { raw: null, value: null };
function snapshot(): Session | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* storage blocked */ }
  if (raw !== cache.raw) cache = { raw, value: read() };
  return cache.value;
}

function write(s: Session | null) {
  if (SHOWING) return;
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch { /* storage blocked */ }
  window.dispatchEvent(new Event(EVT));
}

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVT, cb);
  };
}

/** undefined while not yet known (server render / first paint), then Session | null */
export function useSession(): Session | null | undefined {
  return useSyncExternalStore(SHOWING ? showSubscribe : LIVE ? liveSubscribe : subscribe, SHOWING ? () => shown : LIVE ? liveSnapshot : snapshot, () => undefined);
}

// a product view on the site: the person the view belongs to, in this frame only (never the visitor's own session)
let shown: Session | null = null;
const showing = new Set<() => void>();
function showSubscribe(cb: () => void) { showing.add(cb); return () => { showing.delete(cb); }; }
export function showAs(s: Omit<Session, "exp" | "user">) {
  if (!SHOWING) return;
  shown = { ...s, user: "example", exp: Date.now() + MAX_AGE_MS };
  showing.forEach((cb) => cb());
}

// Live mode: the session is the server's (/api/auth/me): the signed-in user and the seat in use.
let liveCache: { me: Me | null | undefined; value: Session | null | undefined } = { me: undefined, value: undefined };
function liveSnapshot(): Session | null | undefined {
  const me = currentMe();
  if (me === liveCache.me) return liveCache.value;
  const seat = seatOf(me);
  // Sila's admin viewing a customs or agency desk (live/preview.ts): the app is that officer's, read-only
  const as = seat?.ws === "admin" ? preview() : null;
  const value = me === undefined ? undefined : me === null || !me.mfa.done ? null
    : as ? { user: me.user.email, ws: as.ws, org: as.org, person: as.person, exp: Date.parse(me.expiresAt) }
    : { user: me.user.email, ws: seat?.ws, org: seat?.org, person: seat?.person, exp: Date.parse(me.expiresAt) };
  liveCache = { me, value };
  return value;
}
function liveSubscribe(cb: () => void) {
  ensureMe();
  return subscribeMe(cb);
}

export async function login(name: string, pass: string): Promise<boolean> {
  // usernames ignore case (phones capitalise the first letter); passwords don't
  const user = name.trim().toLowerCase();
  // the platform: the server checks the account (its password sign-in, while Keycloak isn't set up)
  if (LIVE) return signInWithPassword(user, pass);
  const h = await sha256(`${user}:${pass}`);
  if (DEMO_HASH.length === 64 && h === DEMO_HASH) { write({ user, exp: Date.now() + MAX_AGE_MS }); return true; }
  if (h === CUSTOMS_HASH) { write({ user, scope: "customs", exp: Date.now() + MAX_AGE_MS }); return true; }
  if (ACCOUNTS.includes(await pbkdf2(user, pass))) { write({ user, exp: Date.now() + MAX_AGE_MS }); return true; }
  return false;
}

/** Who you enter each workspace as. Inside, the account menu switches between the people of the team. */
export const PERSONAS: Record<Ws, { org: string; person: string }[]> = {
  trade: [{ org: "gorizont", person: "p-sokolova" }],
  broker: [{ org: "tpartner", person: "p-orlov" }, { org: "tpartner", person: "p-kozlova" }],
  // customs works post by post: the head of each post, and the pre-arrival desk that covers every post
  customs: [{ org: "fts", person: "p-petrov" }, { org: "fts", person: "p-novorossiysk" }, { org: "fts", person: "p-airport" }, { org: "fts", person: "p-pogranichny" }, { org: "fts", person: "p-ivanova" }],
  // the agencies that approve goods besides customs, each opened as its head
  agency: [{ org: "rsn", person: "p-belova" }, { org: "rpn", person: "p-smirnova" }],
  admin: [{ org: "sila", person: "p-grigorieva" }],
};

export function chooseWorkspace(ws: Ws, org?: string, person?: string) {
  if (LIVE) { if (person) void chooseSeat(person); return; }
  const s = read();
  if (s?.scope && s.scope !== ws) return;
  const p = PERSONAS[ws].find((x) => (!org || x.org === org) && (!person || x.person === person)) ?? PERSONAS[ws][0];
  if (s) write({ ...s, ws, org: p.org, person: p.person });
}

/** Sign in as a company that just registered (it isn't one of the demo's workspaces). */
export function enterAs(ws: Ws, org: string, person: string) {
  if (LIVE) { void chooseSeat(person).then(() => resetLiveState()); return; }
  const s = read();
  if (s?.scope && s.scope !== ws) return;
  if (s) write({ ...s, ws, org, person });
}

/** Sign out; in the live product, here and at Keycloak, before the page moves on (else Keycloak would sign them back in). */
export async function logout() {
  clearAllDrafts();
  if (LIVE) { resetLiveState(); await signOut(); return; }
  write(null);
}

export const HOME: Record<Ws, string> = { trade: "/trade/", broker: "/broker/", customs: "/customs/", agency: "/agency/", admin: "/admin/" };

export function homeFor(s: Session | null | undefined) {
  if (!s) return "/login/";
  return s.ws && s.org ? HOME[s.ws] : "/workspaces/";
}
