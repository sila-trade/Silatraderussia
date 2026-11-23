"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ChevronDown, MapPin, Search } from "lucide-react";
import { useT } from "../i18n-provider";
import { cx, field, label as labelCls, Select } from "../ui";
import { useSay, useTx } from "./bits";
import { COUNTRY, countriesBy } from "@/lib/sila/catalog";
import { loadPlaces, placeGroups, placesOf, placesVersion, searchPlaces, subscribePlaces, type Place } from "@/lib/sila/places";
import type { Mode } from "@/lib/sila/types";
import { countryOfWords, noPlaceWords, placeInWords, placesInWords } from "@/lib/sila/place-words";
import { T_PLACE_PICKER_UI } from "@/lib/sila/trade-ui";
import { PLACE_KINDS } from "@/lib/sila/mode-words";

export type PickedPlace = { code: string; name: string };

/** What a place serves, in words. */
function useServes() {
  const say = useSay();
  return (fn: string) => [fn.includes("s") && say(PLACE_KINDS.seaport), fn.includes("a") && say(PLACE_KINDS.airport), fn.includes("r") && say(PLACE_KINDS.roadTerminal)].filter(Boolean).join(say(T_PLACE_PICKER_UI.text));
}

/**
 * A place goods leave from, picked from UN/LOCODE for the country they leave: found by name, code or a spelling in
 * common use, the places that serve the mode of transport first; or picked from the country's whole list for the mode,
 * by road its border crossings first, then by region (the owner, 6 November). What is kept is its UN/LOCODE and name.
 */
export function PlacePicker({ id, country, mode, value, onChange, label, seed, onType }: { id: string; country: string; mode: Mode; value: PickedPlace | null; onChange: (p: PickedPlace | null) => void; label: string; seed?: string; onType?: (q: string) => void }) {
  const { L } = useT();
  const say = useSay();
  const serves = useServes();
  // a name already read off the document starts the search, for the sender to pick its place
  const [q, setQ] = useState(seed ?? "");
  // and one Autofill reads after the form opened starts it too
  const [seeded, setSeeded] = useState(seed);
  if (seed !== seeded) { setSeeded(seed); if (seed) setQ(seed); }
  useEffect(() => { loadPlaces(country); }, [country]);
  useSyncExternalStore(subscribePlaces, placesVersion, () => 0);
  const list = placesOf(country);
  // focused with nothing typed: the country's places that serve the mode, all of them, grouped, to pick from without
  // knowing a name; a country with many has its regions closed until one is opened
  const [focused, setFocused] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  const searching = q.trim().length > 1;
  const found: Place[] = list && searching ? searchPlaces(list, q, mode, 20) : [];
  const groups = list && !searching && focused ? placeGroups(list, mode) : [];
  const many = groups.reduce((n, g) => n + g.places.length, 0) > 60;
  const where = L(COUNTRY[country] ?? { en: country, ar: country });
  const inWhere = say(placesInWords(where));
  // a place to pick: its name and code, the other names it goes by, its region where the list isn't grouped by it
  const row = (p: Place, region: boolean) => (
    <button type="button" onClick={() => { onChange({ code: p.code, name: p.name }); setQ(""); }} className="flex w-full items-baseline gap-2 px-3 py-2 text-start hover:bg-ice-100/60">
      <span className="min-w-0 flex-1">{p.name} <span className="ltr font-mono text-[12px] text-muted">{p.code}</span>
        {(p.aliases?.length || (region && p.region)) ? <span className="block text-[12px] text-faint">{[...(region && p.region ? [p.region] : []), ...(p.aliases ?? [])].join(" · ")}</span> : null}</span>
      <span className="shrink-0 text-[12px] text-muted">{serves(p.fn)}</span>
    </button>
  );
  if (value) return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex items-center gap-2 rounded-lg border border-line-strong bg-surface-solid px-3 py-2 text-[13.5px]">
        <MapPin className="size-4 shrink-0 text-sea-600" />
        <span className="min-w-0 flex-1 truncate">{value.name} <span className="ltr font-mono text-[12px] text-muted">{value.code}</span></span>
        <button type="button" onClick={() => { onChange(null); setQ(""); }} className="text-[12.5px] font-medium text-accent-text">{say(T_PLACE_PICKER_UI.change)}</button>
      </div>
    </div>
  );
  return (
    <div className="min-w-0">
      <label className={labelCls} htmlFor={id}>{label}</label>
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
        <input id={id} value={q} onChange={(e) => { setQ(e.target.value); onType?.(e.target.value); }} disabled={!list} autoComplete="off" className={cx(field, "ps-9")}
          onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 200)}
          placeholder={list ? say(placeInWords(where)) : say(T_PLACE_PICKER_UI.loadingPlaces)} />
      </div>
      {found.length > 0 && (
        <ul className="mt-1 max-h-64 divide-y divide-line overflow-y-auto rounded-xl border border-line bg-white text-[13px]" aria-label={inWhere}>
          {found.map((p) => <li key={p.code || p.name}>{row(p, true)}</li>)}
        </ul>
      )}
      {/* (pressing in the list keeps the field focused: the list stays open while a region opens or it scrolls) */}
      {groups.length > 0 && (
        <div onMouseDown={(e) => e.preventDefault()} className="mt-1 max-h-80 overflow-y-auto rounded-xl border border-line bg-white text-[13px]" aria-label={inWhere}>
          {groups.map((g) => {
            const key = g.border ? "#border" : g.region || "#other", open = !many || opened === key;
            const title = g.border ? say(T_PLACE_PICKER_UI.borderCrossings) : g.region || say(T_PLACE_PICKER_UI.otherPlaces);
            return (
              <section key={key} className="border-b border-line last:border-b-0">
                <button type="button" aria-expanded={open} onClick={() => setOpened(open && many ? null : key)} disabled={!many}
                  className="sticky top-0 flex w-full items-center gap-2 bg-surface-2 px-3 py-1.5 text-start text-[12px] font-semibold text-fg">
                  <span className="min-w-0 flex-1 truncate" dir="auto">{title}</span>
                  <span className="shrink-0 font-normal text-muted">{g.places.length}</span>
                  {many && <ChevronDown className={cx("size-3.5 shrink-0 text-faint transition-transform", open && "rotate-180")} />}
                </button>
                {open && <ul className="divide-y divide-line">{g.places.map((p) => <li key={p.code || p.name}>{row(p, false)}</li>)}</ul>}
              </section>
            );
          })}
        </div>
      )}
      {list && q.trim().length > 1 && !found.length && <p className="mt-1 text-[12px] text-faint">{say(noPlaceWords(where))}</p>}
    </div>
  );
}

/**
 * A port or place a transport document names: a place of UN/LOCODE's, in the country picked (the one given, to start).
 * A name already read off the document starts the search.
 */
/** `onType`: what is typed before a place is picked, so a form can ask for the pick instead of losing it. */
export function PortPicker({ id, label, mode, from, also, code, name, onChange, onType }: { id: string; label: string; mode: Mode; from: string; also?: string; code?: string; name?: string; onChange: (p: PickedPlace | null) => void; onType?: (q: string) => void }) {
  const tx = useTx(), say = useSay();
  const [country, setCountry] = useState(code?.slice(0, 2) ?? from);
  // `also`: the country the goods are made in, where they may leave from instead (flown straight from the factory): a
  // place read off the document that isn't in the first country but is there is looked for there
  useEffect(() => {
    if (code || !name?.trim() || !also || also === country) return;
    let on = true;
    void Promise.all([loadPlaces(country), loadPlaces(also)]).then(([here, there]) => {
      if (on && !searchPlaces(here, name, mode).length && searchPlaces(there, name, mode).length) setCountry(also);
    });
    return () => { on = false; };
  }, [code, name, also, country, mode]);
  return (
    <div className="min-w-0">
      <PlacePicker id={id} country={country} mode={mode} label={label} seed={code ? undefined : name} value={code ? { code, name: name || code } : null} onChange={onChange} onType={onType} />
      {!code && (
        <Select aria-label={say(countryOfWords(label))} value={country} onChange={(e) => setCountry(e.target.value)} className={cx(field, "mt-1.5")}>
          {countriesBy((n) => tx(n.en, n.ar, n.ru)).map(([c, n]) => <option key={c} value={c}>{tx(n.en, n.ar, n.ru)}</option>)}
        </Select>
      )}
    </div>
  );
}
