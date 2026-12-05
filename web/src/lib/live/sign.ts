"use client";
import { isSigned } from "../sila/actions";
import { api, ApiError } from "./api";

// Signing in the live product (server: auth/signing.ts, routes/oidc.ts). The screen's statement is fixed and hashed on
// the server when signing starts; a person in a seat proves it is them by signing in again at Keycloak, in a window of
// its own, for that statement; someone on a request link types their name, and on a bank's link also the code Sila
// e-mailed to the bank. The signature then goes with the next command this page sends, and with nothing else.

export type Method = "idp" | "name" | "code";
/** `to`: the mailbox a code went to, masked */
/** `confirmed`: the person signed in again a little while ago in this session (or, on a link, typed the e-mailed code in
 * this browser), so this statement signs without it; `name`: on a link, who signed with that code */
/** `signatories`: on a link, the people the company's papers name as signing for it; the signer is one of them */
export type Begun = { id: string; digest: string; methods: Method[]; idp?: string; to?: string; confirmed?: { at: string; until: string }; name?: string; signatories?: string[] };
/** `act`: the signed command it is for, with the arguments it will be sent with: the server takes the signature for that
 * command with those arguments only */
export type Statement = { title: string; fields: { label: string; value: string }[]; act: { name: string; args: readonly unknown[] } };

export const beginSigning = (s: Statement) => api<Begun>("POST", "/api/sign/begin", s);

/**
 * Keycloak's sign-in, in a window of its own: it tells this page when the person has signed, or why not. A window that
 * closes without a word is "closed": its message can arrive after the page sees it closed, so the server says whether
 * the signing went through.
 */
function signInAgain(url: string): Promise<"signed" | "closed"> {
  // opened before anything is awaited, so the browser counts it as the person's own click
  const w = window.open(url, "sila-sign", "popup,width=480,height=720");
  if (!w) return Promise.reject(new ApiError(0, "popup_blocked", "allow pop-ups for Sila"));
  return new Promise((resolve, reject) => {
    const done = (f: () => void) => { window.removeEventListener("message", on); clearInterval(poll); f(); };
    const on = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== w || (e.data as { sila?: string })?.sila !== "signature") return;
      const d = e.data as { id?: string; error?: string };
      done(() => (d.id ? resolve("signed") : reject(new ApiError(0, d.error ?? "cancelled", d.error ?? "cancelled"))));
    };
    const poll = setInterval(() => { if (w.closed) done(() => resolve("closed")); }, 600);
    window.addEventListener("message", on);
  });
}

/** Sign with the chosen method: signing in again at Keycloak, or the typed name on a request link (and the code). */
export async function finishSigning(b: Begun, method: Method, name: string, lang?: string, code = "") {
  if (b.confirmed && method === "code") return api<{ signature: string; method: Method }>("POST", "/api/sign/finish", { id: b.id, proof: { method, name: b.name ?? "", code: "" } });
  if (method === "idp" && b.confirmed) return api<{ signature: string; method: Method }>("POST", "/api/sign/finish", { id: b.id, proof: { method } });
  if (method === "idp") {
    const how = await signInAgain(`${b.idp ?? `/api/sign/idp/start?id=${b.id}`}${lang ? `&lang=${lang}` : ""}`);
    try {
      return await api<{ signature: string; method: Method }>("POST", "/api/sign/finish", { id: b.id, proof: { method } });
    } catch (e) {
      // the window closed and nothing was signed in it
      if (how === "closed" && e instanceof ApiError && e.code === "not_signed_yet") throw new ApiError(0, "cancelled", "cancelled");
      throw e;
    }
  }
  return api<{ signature: string; method: Method }>("POST", "/api/sign/finish", { id: b.id, proof: method === "code" ? { method, name: name.trim(), code: code.trim() } : { method, name: name.trim() } });
}

let pending: string | null = null;
/** Hold a signature for the act the signer just confirmed: it goes with the next signed act this page sends, once. */
export const holdSignature = (id: string) => { pending = id; };
export const takeSignature = (name: string) => { if (!isSigned(name)) return null; const s = pending; pending = null; return s; };
