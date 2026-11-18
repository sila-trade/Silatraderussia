import type { Getter } from "../lib/get";

// The EU's VAT register (VIES), the European Commission's free public service: whether a VAT number is valid, and the
// name the member state holds for it (Germany and Spain don't give names). A supplier in the EU gives Sila its
// registration number; where that number is its VAT number, or the VAT number follows from it by the member state's
// own rule (France's key on the SIREN, Sweden's 01 after the organisation number), Sila asks VIES.

export const VIES = "https://ec.europa.eu/taxation_customs/vies/rest-api";

/** The VIES code of each member state (Greece is EL), and the form of its VAT numbers without the code. */
const FORM: Record<string, { code: string; vat: RegExp }> = {
  AT: { code: "AT", vat: /^U\d{8}$/ }, BE: { code: "BE", vat: /^[01]\d{9}$/ }, BG: { code: "BG", vat: /^\d{9,10}$/ }, CY: { code: "CY", vat: /^\d{8}[A-Z]$/ },
  CZ: { code: "CZ", vat: /^\d{8,10}$/ }, DE: { code: "DE", vat: /^\d{9}$/ }, DK: { code: "DK", vat: /^\d{8}$/ }, EE: { code: "EE", vat: /^10\d{7}$/ },
  GR: { code: "EL", vat: /^\d{9}$/ }, ES: { code: "ES", vat: /^[A-Z0-9]\d{7}[A-Z0-9]$/ }, FI: { code: "FI", vat: /^\d{8}$/ }, FR: { code: "FR", vat: /^[0-9A-HJ-NP-Z]{2}\d{9}$/ },
  HR: { code: "HR", vat: /^\d{11}$/ }, HU: { code: "HU", vat: /^\d{8}$/ }, IE: { code: "IE", vat: /^\d{7}[A-W][A-I]?$|^\d[A-Z+*]\d{5}[A-W]$/ }, IT: { code: "IT", vat: /^\d{11}$/ },
  LT: { code: "LT", vat: /^(\d{9}|\d{12})$/ }, LU: { code: "LU", vat: /^\d{8}$/ }, LV: { code: "LV", vat: /^\d{11}$/ }, MT: { code: "MT", vat: /^\d{8}$/ },
  NL: { code: "NL", vat: /^\d{9}B\d{2}$/ }, PL: { code: "PL", vat: /^\d{10}$/ }, PT: { code: "PT", vat: /^\d{9}$/ }, RO: { code: "RO", vat: /^\d{2,10}$/ },
  SE: { code: "SE", vat: /^\d{10}01$/ }, SI: { code: "SI", vat: /^\d{8}$/ }, SK: { code: "SK", vat: /^\d{10}$/ },
};

/**
 * The VAT number to ask VIES for, from the registration number a supplier in `country` gave: the number as a VAT number
 * (with or without its country code), or the one the member state's rule makes from the registration number. Undefined
 * outside the EU, or when neither applies.
 */
export function vatOf(given: string, country: string): { code: string; number: string } | undefined {
  const f = FORM[country];
  if (!f) return undefined;
  let s = given.replace(/[\s\-–./]/g, "").toUpperCase();
  if (s.startsWith(f.code) && f.vat.test(s.slice(2))) return { code: f.code, number: s.slice(2) };
  if (country === "GR" && s.startsWith("GR")) s = s.slice(2);
  // the member state's own rule from the registration number to the VAT number
  if (country === "FR" && /^\d{9}$/.test(s)) return { code: "FR", number: `${String((12 + 3 * Number(BigInt(s) % 97n)) % 97).padStart(2, "0")}${s}` };
  if (country === "SE" && /^\d{10}$/.test(s)) return { code: "SE", number: `${s}01` };
  if (country === "BE" && /^\d{9}$/.test(s)) s = `0${s}`;
  // a number in the VAT form: where it is another register's number (Lithuania's company code), VIES finds it invalid
  // or under another name, and nothing follows from it
  return f.vat.test(s) ? { code: f.code, number: s } : undefined;
}

export type VatAnswer = { valid: boolean; name?: string; address?: string };

/**
 * VIES's answer for a VAT number: valid or not, with the name and address the member state holds (when it gives them).
 * Throws when VIES or the member state's register can't answer (it says so: MS_UNAVAILABLE, TIMEOUT…).
 */
export async function checkVat(get: Getter, code: string, number: string, base = VIES): Promise<VatAnswer> {
  const r = await get(`${base}/ms/${encodeURIComponent(code)}/vat/${encodeURIComponent(number)}`, { accept: "application/json", maxBytes: 256 * 1024, timeoutMs: 20_000 });
  if (r.status !== 200) throw new Error(`VIES answered ${r.status}`);
  const x = JSON.parse(r.body.toString("utf8")) as { isValid?: boolean; userError?: string; name?: string; address?: string };
  if (x.userError && !["VALID", "INVALID"].includes(x.userError)) throw new Error(`VIES: ${x.userError}`);
  const said = (v?: string) => (v && v.trim() && v.trim() !== "---" ? v.trim().replace(/\s*\n\s*/g, ", ") : undefined);
  return { valid: x.isValid === true, ...(said(x.name) ? { name: said(x.name) } : {}), ...(said(x.address) ? { address: said(x.address) } : {}) };
}
