const newKey = () => `${Date.now().toString(36)}-${crypto.getRandomValues(new Uint32Array(2)).join("")}`;

/**
 * The key a command goes with. The same act twice running within seconds (a second click while the first is on its way,
 * a double tap on a phone) goes with the first one's key: Sila does it once and answers the second with the first's
 * result, as it answers a retry (core/execute.ts). The test platform, 10 November: "Open the file and ask your supplier"
 * pressed again while the first was on its way opened two files and invited the supplier twice.
 * A screen holding a key of its own for the act (a draft's, the same in every tab: pinKey) sends that one.
 */
const AGAIN_MS = 5000;
let lastSent: { what: string; key: string; at: number } | null = null;
let pinned: { name: string; key: string } | null = null;
export function keyFor(name: string, args: unknown[], now = Date.now()): string {
  const what = `${name}:${JSON.stringify(args)}`;
  const own = pinned?.name === name ? pinned.key : undefined;
  if (own) pinned = null;
  const key = own ?? (lastSent && lastSent.what === what && now - lastSent.at < AGAIN_MS ? lastSent.key : newKey());
  lastSent = { what, key, at: now };
  return key;
}

/** The key the next command of this name goes with: one the screen holds (a new shipment's draft, LB-18). */
export function pinKey(name: string, key: string) {
  pinned = { name, key };
}
