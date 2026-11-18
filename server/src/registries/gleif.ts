import { get as httpGet, type Getter } from "../lib/get";

// The registry check, against the Global LEI register (GLEIF): a company's legal name, where and under what number it
// is registered, by which registration authority, and whether its LEI is kept up to date. Sila's reviewer looks the
// company up and records the record they matched as where the check was made; nothing is decided from it here.

export const GLEIF = "https://api.gleif.org/api/v1";

export type LeiRecord = {
  lei: string;
  legalName: string;
  otherNames: string[];
  country: string;
  city: string;
  address: string;
  /** the registration authority (its GLEIF code and name) and the company's number there */
  registeredAt?: { code: string; name?: string };
  registeredAs?: string;
  legalForm?: string;
  /** the entity's status (ACTIVE, INACTIVE) and its LEI's (ISSUED, LAPSED, …), with the last update */
  status: string;
  registration: { status: string; updated?: string; renewal?: string };
};

const LEI = /^[A-Z0-9]{18}[0-9]{2}$/;
const names = new Map<string, string | undefined>();

async function authority(get: Getter, code: string, base = GLEIF): Promise<string | undefined> {
  if (names.has(code)) return names.get(code);
  try {
    const r = await get(`${base}/registration-authorities/${encodeURIComponent(code)}`, { maxBytes: 256 * 1024, timeoutMs: 15_000, accept: "application/vnd.api+json" });
    const a = r.status === 200 ? JSON.parse(r.body.toString("utf8")).data?.attributes : undefined;
    const name = a ? [a.internationalOrganizationName ?? a.localOrganizationName, a.internationalName ?? a.localName].filter(Boolean).join(": ") || undefined : undefined;
    names.set(code, name);
    return name;
  } catch { return undefined; }
}

export function leiRecord(x: any): LeiRecord {
  const e = x.attributes.entity, g = x.attributes.registration, a = e.legalAddress ?? {};
  return {
    lei: x.id, legalName: e.legalName?.name ?? "", otherNames: (e.otherNames ?? []).map((n: { name: string }) => n.name),
    country: a.country ?? "", city: a.city ?? "", address: [...(a.addressLines ?? []), a.city, a.postalCode, a.country].filter(Boolean).join(", "),
    ...(e.registeredAt?.id && e.registeredAt.id !== "RA999999" ? { registeredAt: { code: e.registeredAt.id } } : {}),
    ...(e.registeredAs ? { registeredAs: e.registeredAs } : {}),
    ...(e.legalForm?.other || e.legalForm?.id ? { legalForm: e.legalForm.other ?? e.legalForm.id } : {}),
    status: e.status ?? "", registration: { status: g?.status ?? "", updated: g?.lastUpdateDate ?? undefined, renewal: g?.nextRenewalDate ?? undefined },
  };
}

/** What narrows a look-up: the country of the legal address (ISO code), the number the company is registered under. */
export type LeiFilter = { country?: string; registeredAs?: string };

/**
 * Records for a company's name (best first), its LEI, or the number it is registered under, at most ten, each with its
 * registration authority named. With a country, only records whose legal address is there: a common name abroad
 * otherwise fills the ten before the company's own record.
 */
export async function lookUpLei(q: string, get: Getter = httpGet, base = GLEIF, by: LeiFilter = {}): Promise<LeiRecord[]> {
  const term = q.trim();
  if (term.length < 3 && !by.registeredAs) return [];
  const country = by.country && /^[A-Z]{2}$/.test(by.country) ? `&filter%5Bentity.legalAddress.country%5D=${by.country}` : "";
  const url = by.registeredAs ? `${base}/lei-records?filter%5Bentity.registeredAs%5D=${encodeURIComponent(by.registeredAs.trim())}${country}&page%5Bsize%5D=10`
    : LEI.test(term.toUpperCase()) ? `${base}/lei-records/${term.toUpperCase()}` : `${base}/lei-records?filter%5Bfulltext%5D=${encodeURIComponent(term)}${country}&page%5Bsize%5D=10`;
  const r = await get(url, { maxBytes: 4 * 1024 * 1024, timeoutMs: 20_000, accept: "application/vnd.api+json" });
  if (r.status === 404) return [];
  if (r.status !== 200) throw new Error(`GLEIF answered ${r.status}`);
  const data = JSON.parse(r.body.toString("utf8")).data;
  const out = (Array.isArray(data) ? data : data ? [data] : []).map(leiRecord);
  for (const x of out) if (x.registeredAt) x.registeredAt.name = await authority(get, x.registeredAt.code, base);
  return out;
}
