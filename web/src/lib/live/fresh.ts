"use client";

// A page opened before a deploy keeps the old screens until it loads again (a phone keeps a tab for days, and may bring
// it back from its own cache after a deploy). The server names the web build it serves (/api/health); the page knows
// its own from the build id in its HTML. Once they differ, the page loads again as soon as nothing is open on it (no
// form, no dialog), and a link opens as a full load, so no one works on screens Sila no longer serves.

const EVERY = 2 * 60_000;
/** the build id this page came with: Next.js writes it ("b") in the data scripts of the page's HTML, which stay in it */
function ownBuild(): string | undefined {
  for (const x of Array.from(document.scripts)) {
    const m = x.src ? null : x.textContent?.match(/\\"b\\":\\"([\w-]+)\\"/);
    if (m) return m[1];
  }
  return undefined;
}
let mine: string | undefined;
let newer = false;
/** the build the server named when this page found itself old */
let served: string | undefined;
let started = false;

const busy = () => {
  const a = document.activeElement;
  return !!document.querySelector('[role="dialog"]') || (a instanceof HTMLElement && (a.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)));
};

async function check() {
  if (document.visibilityState !== "visible") return;
  if (!newer) {
    try {
      const web = ((await (await fetch("/api/health", { cache: "no-store" })).json()) as { web?: string }).web;
      if (!web) return;
      if (mine === undefined) mine = web;
      else if (web !== mine) { newer = true; served = web; }
    } catch {
      // asleep or offline: the next check asks again
      return;
    }
  }
  if (!newer || busy()) return;
  // once for each build the server names: a page still older after loading again (two builds served side by side while a
  // deploy rolls, or a server that hasn't read its new build yet) doesn't load again and again
  try {
    if (sessionStorage.getItem("sila-loaded-for") === served) return;
    sessionStorage.setItem("sila-loaded-for", served ?? "");
  } catch {
    // no storage to remember it by (a private window): the page stays as it is, its links open as full loads
    return;
  }
  location.reload();
}

export function reloadOnNewBuild() {
  if (started || typeof window === "undefined") return;
  started = true;
  mine = ownBuild();
  void check();
  setInterval(() => void check(), EVERY);
  document.addEventListener("visibilitychange", () => void check());
  document.addEventListener("click", (e) => {
    if (!newer || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!a || a.target || a.hasAttribute("download") || a.origin !== location.origin) return;
    e.preventDefault();
    location.assign(a.href);
  }, true);
}
