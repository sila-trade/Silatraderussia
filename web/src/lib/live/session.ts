"use client";
import type { Bi } from "../i18n";
import type { PartyRole } from "../sila/parties";
import type { Ws } from "../sila/types";
import { api, ApiError, setCsrf } from "./api";
import { keepSignInAwake } from "./wake";
import { clearPreview } from "./preview";

// Who is signed in, from the server (/api/auth/me): the user, the seats they have (a person at a company), the seat in
// use, and whether they have a second factor. People sign in at Keycloak (docs/adr/0015); the rest of the app reads
// this through useSession() in lib/auth.ts.

/** `role`: what the company is, for the companies that share the trade workspace (an importer, a supplier, a forwarder, a line, a ship agent, a bank). */
export type Seat = { person: string; name: Bi; org: string; orgName: Bi; ws: Ws; role?: PartyRole | null; admin: boolean; post: string | null; invited: boolean };
export type Me = {
  user: { id: string; email: string; name: string; lang: string };
  mfa: { enabled: boolean; done: boolean };
  /** the day's e-mail of what is new for them */
  mail?: { daily: boolean };
  seats: Seat[]; seat: string | null; csrf: string; expiresAt: string;
  /** seats waiting for this address: an invitation taken here, as from its e-mail */
  invitations?: Seat[];
};

let me: Me | null | undefined = undefined;
let loading: Promise<void> | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const subscribeMe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const currentMe = () => me;

/** The language the account reads, on a device that has chosen none: a party that registered on its English link reads
 *  its account and the app in English from its first sign-in (audit R2-61; i18n-provider.tsx keeps the device's choice). */
function adoptAccountLang(lang?: string) {
  if (typeof window === "undefined" || (lang !== "en" && lang !== "ru")) return;
  try {
    if (localStorage.getItem("lang")) return;
    localStorage.setItem("lang", lang);
    window.dispatchEvent(new Event("sila-lang"));
  } catch { /* storage blocked */ }
}

export function refreshMe(): Promise<void> {
  loading = api<Me>("GET", "/api/auth/me")
    .then((m) => { me = m; setCsrf(m.csrf); adoptAccountLang(m.user?.lang); })
    .catch((e) => { if (e instanceof ApiError && e.status === 401) me = null; else throw e; })
    .finally(() => { loading = null; emit(); });
  return loading;
}
/** Whether this platform's accounts sign in with a password here (server PASSWORD_SIGNIN, while Keycloak isn't set up). */
let byPassword: Promise<boolean> | null = null;
export const passwordSignIn = () => (byPassword ??= api<{ password: boolean }>("GET", "/api/auth/signin").then((r) => r.password, () => false));
/** Sign in with an account's name and password; true once signed in. */
export async function signInWithPassword(name: string, password: string): Promise<boolean> {
  try { await api("POST", "/api/auth/signin", { name, password }); } catch (e) { if (e instanceof ApiError && (e.status === 401 || e.status === 429)) return false; throw e; }
  await refreshMe();
  return true;
}
/** Load once (the first screen that asks), and wake sign-in while Sila is open (wake.ts). */
export function ensureMe() { keepSignInAwake(); if (me === undefined && !loading) void refreshMe(); }

/**
 * Where the browser goes to sign in: Keycloak's sign-in page, through the server (docs/adr/0015), and back to `to`.
 * `hint` fills in the address.
 */
export const signInUrl = (o: { to?: string; hint?: string; lang?: string } = {}) => {
  const q = new URLSearchParams();
  if (o.to) q.set("return", o.to);
  if (o.hint) q.set("hint", o.hint);
  if (o.lang) q.set("lang", o.lang);
  const s = q.toString();
  return `/api/auth/oidc/start${s ? `?${s}` : ""}`;
};
/** A sign-in link the server handed back (after an e-mail confirmed, an invitation accepted, a new password; signing in again before a change to the account), in the language the person is reading in. */
export const withLang = (url: string, lang: string) =>
  /^\/api\/auth\/oidc\/(start|reauth)\b/.test(url) && !/[?&]lang=/.test(url) ? `${url}${url.includes("?") ? "&" : "?"}lang=${lang}` : url;
/** One of Keycloak's own steps for the signed-in person: a new password, the authenticator, recovery codes, a passkey. */
export const accountStepUrl = (step: "password" | "code" | "recovery" | "passkey" | "remove", lang?: string, credential?: string) =>
  `/api/auth/oidc/action?do=${step}${lang ? `&lang=${lang}` : ""}${credential ? `&credential=${encodeURIComponent(credential)}` : ""}`;
export async function chooseSeat(person: string) {
  await api("POST", "/api/auth/seat", { person });
  await refreshMe();
}
/** Take an invitation waiting for this address: the seat joins the account, and is the one in use. */
export async function acceptInvitation(person: string) {
  await api("POST", "/api/auth/invitations/accept", { person });
  await chooseSeat(person);
}
export async function signOut() {
  clearPreview();
  await api("POST", "/api/auth/logout").catch(() => {});
  me = null;
  emit();
}
export const seatOf = (m: Me | null | undefined) => (m?.seat ? m.seats.find((s) => s.person === m.seat) : undefined);
