import type { Getter, Sender } from "../lib/get";

// The Unified State Register of Legal Entities and of Individual Entrepreneurs (ЕГРЮЛ/ЕГРИП), as the Federal Tax Service
// publishes it at egrul.nalog.ru: a search by INN or OGRN, answered with the company's or entrepreneur's record (its full
// and short name, INN, OGRN, KPP, address, the person acting for it without a power of attorney, the day it was
// registered and, where it was struck off, that day). The service answers only from Russia: Sila reads it from a server
// there, or through its gateway there (RU_PROXY; QA RF-07).

export const EGRUL = "https://egrul.nalog.ru";

export type EgrulRecord = {
  /** "ul" a legal entity, "fl" an individual entrepreneur */
  kind: "ul" | "fl";
  name: string; short?: string; inn?: string; ogrn?: string; kpp?: string; address?: string;
  /** the person acting for it without a power of attorney, as the register states it ("ГЕНЕРАЛЬНЫЙ ДИРЕКТОР: Иванов Иван Иванович") */
  head?: string;
  /** the day it was registered, and the day it was struck off (ISO) */
  registered?: string; struckOff?: string;
};

/** dd.mm.yyyy as an ISO day */
const iso = (d?: string) => { const x = (d ?? "").trim(); return /^\d{2}\.\d{2}\.\d{4}$/.test(x) ? `${x.slice(6)}-${x.slice(3, 5)}-${x.slice(0, 2)}` : undefined; };
const kept = (x?: string) => (x?.trim() ? x.trim() : undefined);

/** The register's rows for a search, as its service answers them. */
export function egrulRows(body: string): EgrulRecord[] {
  const rows = (JSON.parse(body) as { rows?: Record<string, string | undefined>[] }).rows ?? [];
  return rows.map((r): EgrulRecord => {
    const out: EgrulRecord = { kind: r.k === "fl" ? "fl" : "ul", name: (r.n ?? "").trim() };
    const set = <K extends keyof EgrulRecord>(k: K, v: EgrulRecord[K] | undefined) => { if (v !== undefined) out[k] = v; };
    set("short", kept(r.c)); set("inn", kept(r.i)); set("ogrn", kept(r.o)); set("kpp", kept(r.p)); set("address", kept(r.a)); set("head", kept(r.g));
    set("registered", iso(r.r)); set("struckOff", iso(r.e));
    return out;
  }).filter((r) => r.name);
}

/** An INN (10 digits a company, 12 an individual) or an OGRN (13) or OGRNIP (15) as written: its digits, else undefined. */
export const egrulKey = (x?: string) => { const d = (x ?? "").replace(/\D/g, ""); return [10, 12, 13, 15].includes(d.length) ? d : undefined; };

/**
 * The register's records for an INN or OGRN: the search is posted, the service names a token for it, and the token's
 * result is read (asked again while it is being made). Throws when the service can't answer, or asks for a captcha (it
 * does when one address searches too often: the next round tries again).
 */
export async function egrulLookup(get: Getter, post: Sender, key: string, opts: { base?: string; proxy?: string; pause?: (ms: number) => Promise<void> } = {}): Promise<EgrulRecord[]> {
  const base = opts.base ?? EGRUL, pause = opts.pause ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const via = opts.proxy ? { proxy: opts.proxy } : {};
  const form = new URLSearchParams({ vyp3CaptchaToken: "", page: "", query: key, region: "", PreventChromeAutocomplete: "" }).toString();
  const asked = await post(`${base}/`, form, { "content-type": "application/x-www-form-urlencoded; charset=UTF-8" }, { ...via, accept: "application/json", timeoutMs: 30_000, maxBytes: 256 * 1024 });
  if (asked.status !== 200) throw new Error(`egrul.nalog.ru answered ${asked.status}`);
  const t = JSON.parse(asked.body.toString("utf8")) as { t?: string; captchaRequired?: boolean };
  if (t.captchaRequired || !t.t) throw new Error("egrul.nalog.ru asked for a captcha");
  for (let i = 0; i < 4; i++) {
    const r = await get(`${base}/search-result/${encodeURIComponent(t.t)}`, { ...via, accept: "application/json", timeoutMs: 30_000, maxBytes: 512 * 1024 });
    const body = r.body.toString("utf8");
    if (r.status === 200 && !/"status"\s*:\s*"wait"/.test(body)) return egrulRows(body);
    if (r.status !== 200 && r.status !== 404) throw new Error(`egrul.nalog.ru answered ${r.status}`);
    await pause(1500);
  }
  throw new Error("egrul.nalog.ru didn't give the search's result");
}
