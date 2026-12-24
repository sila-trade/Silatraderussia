/**
 * A product view on the public site (`/show/`, components/site/product-shot.tsx): a real screen of Sila, drawn from the
 * platform's example scenario inside this frame only (nothing read from or written to the visitor's own session or
 * data, nothing sent to a server). Known in the browser only; the page renders nothing before it is.
 */
export const SHOWING = typeof window !== "undefined" && window.location.pathname.replace(/\/$/, "") === "/show";

/**
 * Which build this is: the demo (the whole scenario in this browser, no server) or live (accounts, data and every change
 * on Sila's server). Set at build time with NEXT_PUBLIC_SILA_MODE=live (docs/adr/0005). A product view is the example
 * scenario in either build.
 */
export const LIVE = process.env.NEXT_PUBLIC_SILA_MODE === "live" && !SHOWING;

/**
 * Whether this build carries the sandbox's own screens («Начать сначала»): the demo, and a live build made for a sandbox
 * deployment (NEXT_PUBLIC_SILA_SANDBOX=on, the Dockerfile's SANDBOX build argument). The release build has none of them,
 * neither the route nor its words (the owner, c12; next.config.ts builds `page.sandbox.tsx` only here).
 */
export const SANDBOX_BUILD = process.env.NEXT_PUBLIC_SILA_MODE !== "live" || process.env.NEXT_PUBLIC_SILA_SANDBOX === "on";
