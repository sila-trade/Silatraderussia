"use client";
import { SPELLED } from "@/lib/sila/spell";
import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { DICT, inLangOf, isolateNames, tidy, type Bi, type DictKey, type Lang, type SiteLang } from "@/lib/i18n";
import { applyZone } from "@/lib/time-zone";

// clock times read in the viewer's own time zone (the owner, 3 November): its choice, else its device's
applyZone();

const KEY = "lang";
const EVT = "sanad-lang";
// the language chosen: English, Arabic or Russian, on the site and on the platform alike
const readSite = (): SiteLang => {
  try { const v = localStorage.getItem(KEY); return v === "ar" || v === "ru" ? v : "en"; } catch { return "en"; }
};
const read = (): Lang => readSite();
const subscribe = (cb: () => void) => {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", cb); };
};

const Ctx = createContext<{ lang: Lang; site: SiteLang; setLang: (l: SiteLang) => void }>({ lang: "en", site: "en", setLang: () => {} });

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribe, read, () => "en" as Lang);
  const site = useSyncExternalStore(subscribe, readSite, () => "en" as SiteLang);
  const setLang = useCallback((l: SiteLang) => {
    try { localStorage.setItem(KEY, l); } catch { /* storage blocked */ }
    window.dispatchEvent(new Event(EVT));
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  return <Ctx.Provider value={{ lang, site, setLang }}>{children}</Ctx.Provider>;
}

/** t("key") for UI strings, L({en, ar}) for bilingual data. */
export function useT() {
  const { lang, site, setLang } = useContext(Ctx);
  // (each the same function while the language stays, so a screen's effect that uses one, or a helper made from one,
  // runs once and not on every render: the account page asked the server for its lists dozens of times a second)
  const t = useCallback((k: DictKey) => inLangOf(DICT[k], lang), [lang]);
  // a body named by its initials alone (an agency's short name, "PAFN") reads in full, its initials after (spell.ts)
  // a name ending in a full stop ("Trading Est.") at the end of a sentence built elsewhere doesn't get a second one
  // in Arabic, a Latin company name keeps its full stop at its end (isolateNames)
  // (Russian: the text's own, else its English while it has none)
  const L = useCallback((b: Bi) => (lang === "en" && SPELLED[b.en] ? `${SPELLED[b.en]} (${b.en})` : lang === "ar" ? isolateNames(tidy(b.ar ?? "")) : lang === "ru" ? tidy(b.ru ?? b.en ?? "") : tidy(b.en ?? "")), [lang]);
  // (`site`: the language the public site's own pages show, Russian among them)
  return useMemo(() => ({ t, L, lang, site, setLang }), [t, L, lang, site, setLang]);
}
