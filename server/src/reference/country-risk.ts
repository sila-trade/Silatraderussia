import type { Pool } from "pg";
import type { Q } from "../db/q";
import type { Bi } from "../../../web/src/lib/i18n";
import { ISO_COUNTRIES } from "@core/countries";
import { setCountryRisk, type FatfLists } from "@core/diligence";
import { get as httpGet, type Getter } from "../lib/get";

// FATF's two public lists (high-risk jurisdictions subject to a call for action, jurisdictions under increased
// monitoring), which the due diligence weighs every party's country by. FATF updates them on the last day of each
// plenary (February, June, October) and its site turns automated readers away; HM Treasury republishes both in full a
// few days later, in its advisory notice on GOV.UK, which GOV.UK's content API serves as JSON. Read once a day, kept by
// the day FATF published them in ref_country_risk, and put into the rules on the server and, through each viewer's
// state, in the browser. A notice Sila can't read whole (a list missing, a name it doesn't know) changes nothing.
// The lists are FATF's; HM Treasury is only where a program can read them now. Russia's Financial Intelligence Unit
// publishes FATF's statements too but answers only from Russia: once Sila is hosted there (gate G1), it becomes the
// source, and HM Treasury's copy a cross-check whose disagreement is put to Sila's admin.

export const COUNTRY_RISK_URL = "https://www.gov.uk/api/content/government/publications/money-laundering-advisory-notice-high-risk-third-countries--2/money-laundering-advisory-notice-high-risk-third-countries--2";
export type RiskFeed = { url: string; get: Getter };
export const riskFrom = (url = COUNTRY_RISK_URL, get: Getter = httpGet): RiskFeed => ({ url, get });

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
// a name as written, to compare: no accents, no case, "&" as "and", letters only
const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/^the\s+/, "").replace(/[^a-z]/g, "");
// the formal names the notice uses where the country list has the short one
const ALIASES: Record<string, string> = {
  laopdr: "LA", laopeoplesdemocraticrepublic: "LA", democraticpeoplesrepublicofkorea: "KP", dprk: "KP",
  democraticrepublicofthecongo: "CD", democraticrepublicofcongo: "CD", drc: "CD", republicofthecongo: "CG",
  virginislandsuk: "VG", islamicrepublicofiran: "IR", syrianarabrepublic: "SY", vietnam: "VN", turkey: "TR", burma: "MM",
};
const BY_NAME: Record<string, string> = { ...Object.fromEntries(Object.entries(ISO_COUNTRIES).map(([code, c]) => [plain(c[2]), code])), ...ALIASES };
/** A country's ISO code from the name the notice gives it. */
export const codeOf = (name: string) => BY_NAME[plain(name)];

const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
/** The names in the first list after a heading that reads `title`. */
function listAfter(html: string, title: RegExp) {
  const h = [...html.matchAll(/<h[2-6][^>]*>([\s\S]*?)<\/h[2-6]>/g)].find((m) => title.test(text(m[1])));
  if (!h) return undefined;
  const ul = html.slice(h.index! + h[0].length).match(/^\s*<ul>([\s\S]*?)<\/ul>/);
  return ul ? [...ul[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => text(m[1])).filter(Boolean) : undefined;
}

export type Read = FatfLists & { published?: string };
/** The lists in HM Treasury's notice, with the day FATF published them; throws on anything it can't read whole. */
export function readNotice(json: { details?: { body?: string }; public_updated_at?: string }): Read {
  const html = json.details?.body ?? "";
  const call = listAfter(html, /^high-risk jurisdictions subject to a call for action$/i), watched = listAfter(html, /^jurisdictions under increased monitoring$/i);
  if (!call?.length || !watched?.length) throw new Error("country risk: the notice doesn't hold both of FATF's lists");
  const unknown = [...call, ...watched].filter((n) => !codeOf(n));
  if (unknown.length) throw new Error(`country risk: names not known: ${unknown.join(", ")}`);
  // (a list of implausible length is a page that changed shape, not FATF's lists)
  if (call.length > 15 || watched.length < 5 || watched.length > 60) throw new Error(`country risk: ${call.length} and ${watched.length} jurisdictions listed`);
  const d = text(html).match(/On (\d{1,2}) ([A-Za-z]+) (\d{4}), the FATF published/);
  const month = d ? MONTHS.indexOf(d[2].toLowerCase()) : -1;
  if (!d || month < 0) throw new Error("country risk: the day FATF published the lists isn't in the notice");
  const asOf = `${d[3]}-${String(month + 1).padStart(2, "0")}-${d[1].padStart(2, "0")}`;
  return { asOf, source: sourceOf(asOf), callForAction: [...new Set(call.map(codeOf))].sort(), monitored: [...new Set(watched.map(codeOf))].sort(), published: json.public_updated_at };
}

const sourceOf = (asOf: string): Bi => {
  const [y, m, d] = asOf.split("-").map(Number), en = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const ar = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("ar-KW-u-nu-latn", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return { en: `FATF's lists of ${en}, as HM Treasury republishes them`, ar: `قوائم مجموعة العمل المالي في ${ar}، كما تعيد وزارة الخزانة البريطانية نشرها`, ru: `Списки ФАТФ: ${en}, в публикации Казначейства Великобритании` };
};

/** Read the notice and keep its lists under the day FATF published them; the lists, and whether they are new. */
export async function refreshCountryRisk(pool: Pool, feed: RiskFeed): Promise<Read & { changed: boolean }> {
  const r = await feed.get(feed.url, { accept: "application/json", timeoutMs: 30_000, maxBytes: 2 * 1024 * 1024 });
  if (r.status !== 200) throw new Error(`country risk: HTTP ${r.status}`);
  const read = readNotice(JSON.parse(r.body.toString("utf8")));
  const before = await latestCountryRisk(pool);
  await pool.query(`insert into ref_country_risk (as_of, call_for_action, monitored, url, published, fetched_at) values ($1, $2, $3, $4, $5, now())
    on conflict (as_of) do update set call_for_action = excluded.call_for_action, monitored = excluded.monitored, url = excluded.url, published = excluded.published, fetched_at = excluded.fetched_at`,
  [read.asOf, JSON.stringify(read.callForAction), JSON.stringify(read.monitored), feed.url, read.published ?? null]);
  await installCountryRisk(pool);
  const same = (x: readonly string[], y: readonly string[]) => x.join() === y.join();
  return { ...read, changed: !before || !same(before.callForAction, read.callForAction) || !same(before.monitored, read.monitored) };
}

/** The latest lists read, as the viewer's state carries them; none before the first read. */
export async function latestCountryRisk(q: Q | Pool): Promise<{ asOf: string; source: Bi; callForAction: string[]; monitored: string[]; fetchedAt: string } | undefined> {
  const { rows } = await (q as Q).query<{ as_of: string; call_for_action: string[]; monitored: string[]; fetched_at: string }>(
    "select as_of, call_for_action, monitored, fetched_at from ref_country_risk order by as_of desc limit 1");
  const x = rows[0];
  return x ? { asOf: x.as_of, source: sourceOf(x.as_of), callForAction: x.call_for_action, monitored: x.monitored, fetchedAt: new Date(x.fetched_at).toISOString() } : undefined;
}

/** Put the latest lists into the rules this server runs (none read yet: the lists this release carries). */
export async function installCountryRisk(pool: Pool) {
  const x = await latestCountryRisk(pool);
  setCountryRisk(x ? { asOf: x.asOf, source: x.source, callForAction: x.callForAction, monitored: x.monitored } : undefined);
  return x;
}
