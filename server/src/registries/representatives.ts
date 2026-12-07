import type { Getter } from "../lib/get";

// The register of customs representatives the Federal Customs Service keeps (ТК ЕАЭС ст. 400-404; ФЗ № 289-ФЗ ст. 60),
// as it publishes it in open data every working day: the passport names each day's file, data-<day>-structure-<…>.csv,
// one row per representative or branch, with its number in the register, its name, INN and KPP, and the days it began
// and ended. The site answers only from Russia: Sila reads it from a server there, or through its gateway (QA RF-07).

export const FTS_REPRESENTATIVES = "https://customs.gov.ru/opendata/7730176610-reesrtampredst";

export type Representative = { entry: string; name: string; inn?: string; kpp?: string; since?: string; ended?: string };

/** A CSV's rows: quoted cells (with doubled quotes and line breaks inside), the delimiter the header uses (";" or ","). */
export function csvRows(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const head = src.slice(0, src.search(/\r?\n/) >>> 0 || src.length);
  const sep = (head.match(/;/g)?.length ?? 0) >= (head.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === "\"" && src[i + 1] === "\"") { cell += "\""; i++; } else if (ch === "\"") quoted = false; else cell += ch;
    } else if (ch === "\"") quoted = true;
    else if (ch === sep) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && src[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

/** A day as the register writes it (dd.mm.yyyy, or ISO) as an ISO day. */
const day = (x?: string) => {
  const s = (x ?? "").trim();
  const ru = /^(\d{2})\.(\d{2})\.(\d{4})/.exec(s);
  return ru ? `${ru[3]}-${ru[2]}-${ru[1]}` : /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : undefined;
};

/**
 * The register's rows from its file, by its header's words (the structure file names them; its order may change): the
 * number in the register, the name, the INN and KPP (in their own columns, or after the address and contacts, as the
 * register's page shows them), and the days it began and ended.
 */
export function representativesIn(text: string): Representative[] {
  const [header, ...rows] = csvRows(text);
  if (!header) return [];
  const h = header.map((c) => c.trim().toLowerCase());
  const col = (...res: RegExp[]) => h.findIndex((c) => res.every((re) => re.test(c)));
  const at = {
    entry: ((i) => (i >= 0 ? i : col(/номер/)))(col(/номер/, /(регистрац|реестр|свидетельств)/)),
    name: col(/наименование/),
    inn: h.findIndex((c) => /(^|[^а-я])инн($|[^а-я])/.test(c) && !/адрес/.test(c)),
    kpp: h.findIndex((c) => /(^|[^а-я])кпп($|[^а-я])/.test(c) && !/адрес/.test(c)),
    since: col(/дата/, /(начал|включ|выдач)/),
    ended: col(/дата/, /(оконч|исключ|прекращ|отзыв|аннулир)/),
  };
  if (at.entry < 0 || at.name < 0) throw new Error(`the register's file has no number or name column: ${header.join(" | ").slice(0, 300)}`);
  return rows.map((r) => {
    const cell = (i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");
    // (an INN and a KPP side by side among the contacts, where the file has no column of their own)
    const pair = /(?<!\d)(\d{10})(?!\d)\s*[,;]\s*(\d{9})(?!\d)/.exec(r.join(", "));
    const inn = cell(at.inn).replace(/\D/g, "") || pair?.[1], kpp = cell(at.kpp).replace(/\D/g, "") || pair?.[2];
    const since = day(cell(at.since)), ended = day(cell(at.ended));
    return { entry: cell(at.entry), name: cell(at.name), ...(inn ? { inn } : {}), ...(kpp ? { kpp } : {}), ...(since ? { since } : {}), ...(ended ? { ended } : {}) };
  }).filter((r) => r.entry && r.name);
}

/** The passport's newest data file, by the day in its name, as an address next to the passport. */
export function newestFile(passport: string, base = FTS_REPRESENTATIVES): { url: string; asOf: string } | undefined {
  const names = [...passport.matchAll(/(?:https?:\/\/[^\s"'<>,;]*\/)?(data-(\d{8})(?:T\d{4})?-structure-\d{8}(?:T\d{4})?\.csv)/g)];
  const newest = names.sort((x, y) => y[2].localeCompare(x[2]))[0];
  if (!newest) return undefined;
  const d = newest[2];
  return { url: newest[0].startsWith("http") ? newest[0] : `${base}/${newest[1]}`, asOf: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` };
}

/** Text as the file holds it: UTF-8 as open data must be, else the windows-1251 older files used. */
const textOf = (bytes: Buffer) => { const u = bytes.toString("utf8"); return u.includes("�") ? new TextDecoder("windows-1251").decode(bytes) : u; };

let kept: { base: string; at: number; read: { asOf: string; rows: Representative[] } } | null = null;

/**
 * The register as the newest file has it, and the day it is as of: the passport (meta.csv; its page, where that fails)
 * names the file. Read at most every twelve hours.
 */
export async function readRepresentatives(get: Getter, opts: { base?: string; proxy?: string; fresh?: boolean } = {}): Promise<{ asOf: string; rows: Representative[] }> {
  const base = (opts.base ?? FTS_REPRESENTATIVES).replace(/\/+$/, ""), via = opts.proxy ? { proxy: opts.proxy } : {};
  if (!opts.fresh && kept?.base === base && Date.now() - kept.at < 12 * 3_600_000) return kept.read;
  let passport = await get(`${base}/meta.csv`, { ...via, timeoutMs: 60_000, maxBytes: 1024 * 1024 });
  if (passport.status !== 200) passport = await get(base, { ...via, timeoutMs: 60_000, maxBytes: 4 * 1024 * 1024 });
  if (passport.status !== 200) throw new Error(`customs.gov.ru answered ${passport.status}`);
  const file = newestFile(textOf(passport.body), base);
  if (!file) throw new Error("the register's passport names no data file");
  const data = await get(file.url, { ...via, timeoutMs: 120_000, maxBytes: 64 * 1024 * 1024 });
  if (data.status !== 200) throw new Error(`customs.gov.ru answered ${data.status} for ${file.url}`);
  const rows = representativesIn(textOf(data.body));
  if (!rows.length) throw new Error("the register's file holds no row");
  kept = { base, at: Date.now(), read: { asOf: file.asOf, rows } };
  return kept.read;
}
