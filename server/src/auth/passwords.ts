import { hash } from "@node-rs/argon2";

// Passwords are Keycloak's to check (docs/adr/0015). Sila checks one it is given against the same rules before it
// goes to Keycloak, and hashes one (argon2id, OWASP's second profile: 19 MiB, 2 passes) only where Keycloak is handed
// the hash instead: the fixture accounts, and a staging staff account made with ALLOW_ANY_PASSWORD.

const PARAMS = { algorithm: 2 /* Argon2id */, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export const hashPassword = (pw: string) => hash(pw, PARAMS);

/** A password Sila accepts (as the realm's policy does, infra/keycloak): 12 to 200 characters, not one character
 * repeated, not the e-mail, not a common one. */
export function passwordProblem(pw: string, email?: string): string | null {
  if (pw.length < 12) return "at least 12 characters";
  if (pw.length > 200) return "at most 200 characters";
  if (/^(.)\1+$/.test(pw)) return "not one character repeated";
  if (email && pw.toLowerCase().includes(email.split("@")[0].toLowerCase()) && email.split("@")[0].length >= 4) return "not your e-mail name";
  if (COMMON.has(pw.toLowerCase())) return "not a common password";
  return null;
}
const COMMON = new Set(["password1234", "123456789012", "qwertyuiop12", "letmein12345", "iloveyou1234", "kuwait123456", "password123!", "welcome12345", "admin1234567"]);
