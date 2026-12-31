import { setViewZone } from "./format";

/**
 * The time zone this viewer reads clock times in (the owner, 3 November): the one it chose on its account page, kept in
 * this browser, else its device's. A display choice only: dates and deadlines stay Moscow's days (format.ts).
 */
const KEY = "sila.timeZone";
export function chosenZone(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}
export function deviceZone(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; }
}
export function applyZone() {
  if ("window" in globalThis) setViewZone(chosenZone() || deviceZone());
}
export function chooseZone(z: string | null) {
  try { if (z) localStorage.setItem(KEY, z); else localStorage.removeItem(KEY); } catch { /* the device's zone stays */ }
  applyZone();
}
/** Every zone the browser knows (empty where it lists none). */
export function allZones(): string[] {
  try { return (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? []; } catch { return []; }
}

/** Russia's eleven time zones, west to east, by the city each is named after (Федеральный закон № 107-ФЗ «Об исчислении времени», ст. 5). */
const RUSSIA: [string, string, string][] = [
  ["Europe/Kaliningrad", "Kaliningrad", "Калининград"], ["Europe/Moscow", "Moscow", "Москва"], ["Europe/Samara", "Samara", "Самара"],
  ["Asia/Yekaterinburg", "Yekaterinburg", "Екатеринбург"], ["Asia/Omsk", "Omsk", "Омск"], ["Asia/Krasnoyarsk", "Krasnoyarsk", "Красноярск"],
  ["Asia/Irkutsk", "Irkutsk", "Иркутск"], ["Asia/Yakutsk", "Yakutsk", "Якутск"], ["Asia/Vladivostok", "Vladivostok", "Владивосток"],
  ["Asia/Magadan", "Magadan", "Магадан"], ["Asia/Kamchatka", "Petropavlovsk-Kamchatsky", "Петропавловск-Камчатский"],
];
/** One of Russia's eleven zones: the list shows these; any other is found by search (the owner, c58). */
export const russianZone = (z: string) => RUSSIA.some((r) => r[0] === z);
const zonePart = (z: string, lang: "en" | "ru", part: "longGeneric" | "shortOffset", at: Date) => {
  try { return new Intl.DateTimeFormat(lang, { timeZone: z, timeZoneName: part }).formatToParts(at).find((x) => x.type === "timeZoneName")?.value ?? ""; } catch { return ""; }
};
/** A zone's offset from UTC as people write it: "UTC+3", "UTC+5:30", "UTC". */
const offsetOf = (z: string, at: Date) => zonePart(z, "en", "shortOffset", at).replace(/^GMT/, "UTC").replace(/^UTC[+-]0+(:00)?$/, "UTC");
/** A zone as the choice names it, in the viewer's language with its offset: "Москва (UTC+3)", "Центральная Европа (UTC+1)". */
export function zoneLabel(z: string, lang: "en" | "ru", at = new Date()): string {
  const r = RUSSIA.find((x) => x[0] === z);
  // (a zone with no name of its own in the language reads by its city, never "GMT+…" twice)
  const generic = zonePart(z, lang, "longGeneric", at);
  const name = r ? (lang === "ru" ? r[2] : r[1]) : generic && !/^(GMT|UTC)/.test(generic) ? generic : z.split("/").at(-1)!.replace(/_/g, " ");
  return `${name} (${offsetOf(z, at)})`;
}
/**
 * The zones to choose from: Russia's eleven first, west to east, then every other the browser knows, one per name and
 * offset (a clock reads the same in each of them), by offset (the owner, 21 December 2026, RA-167).
 */
export function zoneChoices(lang: "en" | "ru", zones = allZones(), at = new Date()): { id: string; label: string }[] {
  const ours = RUSSIA.map(([z]) => ({ id: z, label: zoneLabel(z, lang, at) }));
  const seen = new Set(ours.map((x) => x.label));
  const mins = (z: string) => { const m = offsetOf(z, at).match(/^UTC([+-])(\d+)(?::(\d+))?$/); return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0)) : 0; };
  // (the Etc/ zones are offsets with no place: the places that keep them are listed)
  const rest = zones.filter((z) => !RUSSIA.some((r) => r[0] === z) && z.includes("/") && !z.startsWith("Etc/")).map((z) => ({ id: z, label: zoneLabel(z, lang, at), m: mins(z) }))
    .filter((x) => !seen.has(x.label) && (seen.add(x.label), true)).sort((a, b) => a.m - b.m || a.label.localeCompare(b.label, lang));
  return [...ours, ...rest.map(({ id, label }) => ({ id, label }))];
}
