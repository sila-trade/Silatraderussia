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
