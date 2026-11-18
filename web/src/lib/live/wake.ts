"use client";

// Sign-in (Keycloak) runs on a host that sleeps when idle, and only a request from outside the host starts it: the
// app server's own requests get a 502 and start nothing (server/src/auth/oidc.ts, wakeUrlOf). So the browser asks
// Keycloak itself, as soon as a page of Sila opens and every ten minutes while one stays open, and Keycloak is up by
// the time someone presses "Sign in" or signs a document.

const EVERY = 10 * 60_000;
let url: string | null | undefined;
let last = 0;
let started = false;

async function ping() {
  if (document.visibilityState !== "visible" || Date.now() - last < EVERY / 2) return;
  last = Date.now();
  try {
    if (url === undefined) url = ((await (await fetch("/api/auth/oidc/wake", { cache: "no-store" })).json()) as { url: string | null }).url;
    if (url) await fetch(url, { mode: "no-cors", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
  } catch {
    // asleep and still starting, or offline: the next ask, or the sign-in page, tries again
    url = url === null ? null : undefined;
  }
}

export function keepSignInAwake() {
  if (started || typeof window === "undefined") return;
  started = true;
  void ping();
  setInterval(() => void ping(), EVERY);
  document.addEventListener("visibilitychange", () => void ping());
}
