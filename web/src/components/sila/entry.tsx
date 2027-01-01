"use client";
import { createContext, useContext, useState } from "react";
import { CircleCheck, CircleDashed, Plus, Trash2 } from "lucide-react";
import type { Entered } from "@/lib/sila/actions";
import { BANK_TYPES, creditCallsUsual } from "@/lib/sila/bank";
import { countriesBy, DOC, INCOTERMS, incotermOf, onList, PACKAGE_KINDS, POSTS, TRANSPORT_ITEMS, VEHICLES } from "@/lib/sila/catalog";
import { codesAt, fileCodeAt, inParts } from "@/lib/sila/engine";
import { currencies, lineName, lineOf, tariffReady, isTariffCode, TARIFF_DIGITS } from "@/lib/sila/tariff";
import { type Bi, listIn, unitIn } from "@/lib/i18n";
import { type DocType, type Line, type Mode, type Shipment, type State } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { btn, cx, DayInput, field, label, Select } from "../ui";
import { useSay, useTx } from "./bits";
import { callsForWords, fileDeclaresWords, formSeller, standsInBlock, lineNoWords, removeLineWords, toShipperOrderWords } from "@/lib/sila/entry-words";
import { PortPicker } from "./place-picker";
import { HOME } from "@/lib/sila/home";
import { fmtMoney } from "@/lib/format";
import { TermHelp } from "./explain";
import { batchedBy } from "@/lib/sila/law";

// Live mode: the sender states what the document says (docs/adr/0007). Each document's form starts empty: nothing is
// taken from the file or from another document, so a check comparing two documents never compares one with a copy of
// the other. Sila's reader fills the form from the document's own file when the sender asks (Autofill), and the sender
// confirms every field.

import { kindOf, asksLineCode, bareLine, blank, r2, entryMissing, SEA, AIR, COVERS_GOODS, weighsOnly, toOrderOffered, type Kind } from "@/lib/sila/entry-rules";
import { ENTRY_UI } from "@/lib/sila/entry-ui";
import { EXCISE_CHOICES, exciseRule, type ExciseChoice } from "@/lib/sila/regulation/excise";
import { fieldId, postIn, shownRows, valueAt, type FieldCtx, type Row } from "@/lib/sila/doc-fields";
export { startEntry, fromPrevious, uploadStartsFrom, entryProblem, fileCodes, entryMissing, entryOut } from "@/lib/sila/entry-rules";

/**
 * A list typed as one line, its entries split at commas or semicolons (the models a type approval lists, the batches a
 * certificate names): what is typed stays as typed, a trailing comma included, so a second entry can follow; a list set
 * from outside (the reader's) replaces it.
 */
function ListInput({ id, value, onChange, placeholder, className }: { id: string; value?: string[]; onChange: (v: string[]) => void; placeholder?: string; className?: string }) {
  const parse = (t: string) => t.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
  const key = (value ?? []).join("\u0000");
  const [text, setText] = useState(listIn(value ?? [], "en", { and: false }));
  const [seen, setSeen] = useState(key);
  if (key !== seen) { setSeen(key); if (key !== parse(text).join("\u0000")) setText(listIn(value ?? [], "en", { and: false })); }
  return <input id={id} value={text} onChange={(e) => { setText(e.target.value); onChange(parse(e.target.value)); }} placeholder={placeholder} className={className} />;
}

/** The fields Sila's reader read with low confidence: marked for the sender to check against the document. */
const Doubt = createContext<string[]>([]);
const doubtful = "border-warn ring-2 ring-warn/20";
/** The fields Autofill filled from the document and the sender hasn't changed: tinted until they do. */
const Filled = createContext<string[]>([]);
const autofilled = "bg-info-soft! border-info/40";
/** The fields still to fill before the sender can sign: red, with a word under each, until they're filled. */
const Missing = createContext<string[]>([]);
export const required = "border-bad! ring-2 ring-bad/15";
/** The fields the law asks of this document on this file (agency.ts `lawRequires`), each with why: starred, and the
 * reason said under it while it's empty. */
export type LawField = { key: string; why: Bi };
const Law = createContext<LawField[]>([]);
/** The law's fields the sender hasn't filled yet. */
export const lawMissing = (e: Entered, law: LawField[]) => law.filter(({ key }) => {
  const v = key.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown> | undefined)?.[p], e);
  return v === undefined || v === null || String(v).trim() === "";
}).map((f) => f.key);
export function RequiredNote({ why }: { why?: Bi }) {
  const tx = useTx(), say = useSay();
  return <p className="mt-1 text-[12px] text-bad">{why ? tx(why.en, why.ru) : say(ENTRY_UI.required)}</p>;
}
/**
 * A field's marks: required, or read with low confidence. Every field the reader can fill carries one, naming its key
 * (`data-field`): Autofill counts and tints the fields the form shows by it, and keeps a value read with low confidence
 * only where its mark shows (autofill.tsx). `noted`: the field's group says once why it is required (a goods line's
 * batch and dates), so the field doesn't.
 */
/** A widget the form has no case for: none, as the compiler holds it (doc-fields.ts Widget). */
const drawn = (w: never): null => { void w; return null; };

function Check({ k, noted }: { k: string; noted?: true }) {
  const say = useSay();
  const missing = useContext(Missing), doubt = useContext(Doubt), law = useContext(Law);
  return <>
    <span hidden data-field={k} />
    {missing.includes(k) ? !noted && <RequiredNote why={law.find((f) => f.key === k)?.why} />
      : doubt.includes(k) && <p data-doubt={k} className="mt-1 text-[12px] text-warn">{say(ENTRY_UI.readWithLowConfidenceCheck)}</p>}
  </>;
}

export function EntryFields({ type, value, onChange, s, st, doubt = [], filled = [], law = [], by, part }: { type: DocType; value: Entered; onChange: (e: Entered) => void; s?: Shipment; st: Pick<State, "orgs" | "docs">; doubt?: string[]; filled?: string[]; law?: LawField[]; by?: string;
  /** a further invoice's document: its lines take the file's codes after the earlier invoices' (engine.ts codesAt) */ part?: number }) {
  return <Doubt.Provider value={doubt}><Filled.Provider value={filled}><Law.Provider value={law}><Missing.Provider value={[...entryMissing(type, value, codesAt(st, s, type, part), s?.payment), ...lawMissing(value, law)]}>
    <Fields type={type} value={value} onChange={onChange} s={s} st={st} doubt={doubt} filled={filled} by={by} part={part} />
  </Missing.Provider></Law.Provider></Filled.Provider></Doubt.Provider>;
}

function Fields({ type, value, onChange, s, st, doubt, filled, by, part }: { type: DocType; value: Entered; onChange: (e: Entered) => void; s?: Shipment; st: Pick<State, "orgs" | "docs">; doubt: string[]; filled: string[]; by?: string; part?: number }) {
  const tx = useTx(), say = useSay();
  const law = useContext(Law), missing = useContext(Missing);
  const d = (k: string) => (missing.includes(k) ? required : doubt.includes(k) ? doubtful : filled.includes(k) && autofilled);
  const set = (p: Partial<Entered>) => onChange({ ...value, ...p });
  // how a transport document carries the goods: the file's mode, else the document's own kind
  const carriedBy: Mode = s?.mode ?? (SEA.includes(type) ? "sea" : AIR.includes(type) ? "air" : type === "CIM" ? "rail" : "land");
  const parties = (s ? [s.importer, s.broker, s.exporter, s.forwarder, s.bank] : []).filter((x, i, a): x is string => !!x && a.indexOf(x) === i);
  // every field the document states, as its table lays it out (doc-fields.ts): the form draws its rows and nothing else
  const ctx: FieldCtx = { type, value, s, st, by, payment: s?.payment };
  const rows = shownRows(ctx);
  const k = kindOf(type);
  /** a row's value, and the change it makes: a part of a field (`ter.number`, `covers.models`) through its parent */
  const get = (r: Row) => (r.get ? r.get(value) : valueAt(value, r.key));
  const put = (r: Row, v: unknown) => {
    if (r.put) return set(r.put(String(v ?? ""), value));
    const [top, part] = r.key.split(".");
    if (!part) return set({ [top]: v } as Partial<Entered>);
    if (top === "ter") return set({ ter: { number: value.ter?.number ?? "", tested: value.ter?.tested ?? "", [part]: v } });
    return set({ covers: { ...(value.covers ?? {}), [part]: v } } as Partial<Entered>);
  };
  const starred = (r: Row) => !!r.need?.(ctx) || law.some((f) => f.key === r.key);
  const head = (r: Row, id: string) => <label htmlFor={id} className={label}>{say(r.label(ctx))}{starred(r) && <span className="text-bad"> *</span>}</label>;
  const wrap = (r: Row, body: React.ReactNode) => <div key={r.key} className={cx(r.wide && "sm:col-span-2")}>{body}<Check k={r.key} /></div>;
  const draw = (r: Row): React.ReactNode => {
    const id = fieldId(r), v = get(r);
    switch (r.widget) {
      case "text": return wrap(r, <>{head(r, id)}
        <input id={id} value={String(v ?? "")} onChange={(e) => put(r, e.target.value)} placeholder={r.placeholder} className={cx(field, r.ltr && "ltr", d(r.key))} /></>);
      case "number": {
        // (an amount and its currency on one line, [amount][currency], the currency the invoice's until the document says
        // another: the owner, c102)
        const money = r.key === "total" ? rows.find((x) => x.widget === "currency") : undefined;
        if (money) {
          const cur = String(value.currency ?? "").trim().toUpperCase(), list = currencies(), shown = cur || (s?.currency ?? "");
          return <div key={r.key} className={cx(r.wide && "sm:col-span-2")}>{head(r, id)}
            <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-2">
              <input id={id} type="number" min={0} step="any" value={v === undefined || v === null ? "" : String(v)} onChange={(e) => set({ total: e.target.value === "" ? undefined : Number(e.target.value), ...(!cur && shown ? { currency: shown } : {}) } as Partial<Entered>)} className={cx(field, "ltr", d(r.key))} />
              <Select id={fieldId(money)} aria-label={say(money.label(ctx))} value={shown} onChange={(e) => set({ currency: e.target.value })} className={cx(field, "ltr", d("currency"))}>
                {!shown && <option value="" />}
                {shown && !list.includes(shown) && <option value={shown}>{shown}</option>}
                {list.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </div><Check k={r.key} /><Check k="currency" /></div>;
        }
        return wrap(r, <>{head(r, id)}
        <input id={id} type="number" min={0} step="any" value={v === undefined || v === null ? "" : String(v)} onChange={(e) => put(r, e.target.value === "" ? undefined : Number(e.target.value))} className={cx(field, "ltr", d(r.key))} /></>);
      }
      case "date": return wrap(r, <>{head(r, id)}
        <DayInput id={id} value={String(v ?? "").slice(0, 10)} onChange={(e) => put(r, e.target.value)} className={cx(field, "ltr", d(r.key))} /></>);
      case "list": return wrap(r, <>{head(r, id)}
        <ListInput id={id} value={v as string[] | undefined} onChange={(x) => put(r, x)} placeholder={r.placeholder} className={cx(field, "ltr", d(r.key))} />
        {r.hint && !(v as string[] | undefined)?.length && <p className="mt-1 text-[12px] text-muted">{say(r.hint)}</p>}</>);
      case "currency": {
        // (beside the amount, when the document states one: drawn there)
        if (rows.some((x) => x.key === "total" && x.widget === "number")) return null;
        // (the currencies with a rate, so the duty and the checks convert at a real one, and one read off the document as it is)
        const cur = String(v ?? "").trim().toUpperCase(), list = currencies();
        return wrap(r, <>{head(r, id)}
          <Select id={id} value={cur} onChange={(e) => put(r, e.target.value)} className={cx(field, "ltr", d(r.key))}>
            {!cur && <option value="" />}
            {cur && !list.includes(cur) && <option value={cur}>{cur}</option>}
            {list.map((c) => <option key={c}>{c}</option>)}
          </Select></>);
      }
      case "incoterm": {
        // (the Incoterms 2020 rule the document names, and its place as written; a rule typed in the place goes to the rule)
        const { rule, place } = incotermOf(value.incoterm);
        const to = (ru: string, p: string) => { const m = p.match(new RegExp(`^\\s*(${INCOTERMS.join("|")})\\b\\s*(.*)$`, "i")); set({ incoterm: (m ? `${m[1].toUpperCase()} ${m[2]}` : `${ru} ${p}`).trim() }); };
        return wrap(r, <><span className={label}>{say(r.label(ctx))}</span>
          <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2">
            <Select id="e-incoterm-rule" aria-label={say(ENTRY_UI.incoterm)} value={rule} onChange={(e) => to(e.target.value, place)} className={cx(field, "ltr", d("incoterm"))}>
              <option value="">—</option>
              {INCOTERMS.map((t) => <option key={t}>{t}</option>)}
            </Select>
            <input id="e-incoterm" aria-label={say(ENTRY_UI.place)} value={place} onChange={(e) => to(rule, e.target.value)} placeholder={say(ENTRY_UI.placeAsOnTheDocument)} className={cx(field, "ltr", d("incoterm"))} />
          </div></>);
      }
      case "check": return <label key={r.key} className={cx("flex gap-2 text-[13px]", r.hint ? "items-start" : "items-center self-end pb-2", r.wide && "sm:col-span-2")}>
        <input id={id} type="checkbox" checked={!!v} onChange={(e) => put(r, e.target.checked)} className={cx(r.hint && "mt-0.5 size-4 shrink-0")} />
        <span>{say(r.label(ctx))}{r.hint && <span className="block text-[12px] text-muted">{say(r.hint)}</span>}</span></label>;
      case "producer": {
        // (the producer the certificate names: the supplier sending it where it made the goods, else its name as printed)
        const seller = formSeller(s!, by);
        return <label key={r.key} className="flex items-center gap-2 self-end pb-2 text-[13px] sm:col-span-2"><input type="checkbox" checked={value.producer === seller} onChange={(e) => set({ producer: e.target.checked ? seller : undefined, ...(e.target.checked ? { producerName: "" } : {}) })} />{say(r.label(ctx))}</label>;
      }
      case "choice": case "country": {
        const opts = r.widget === "country" ? countriesBy((n) => tx(n.en, n.ru)).map(([code, n]) => ({ value: code, label: n })) : r.options!(ctx);
        return wrap(r, <>{head(r, id)}
          <Select id={id} value={String(v ?? "")} onChange={(e) => put(r, e.target.value)} className={cx(field, r.ltr && "ltr", d(r.key))}>
            {r.unpicked !== "none" && <option value="">{r.unpicked ? say(r.unpicked) : "—"}</option>}
            {opts.map((o) => <option key={o.value} value={o.value}>{say(o.label)}</option>)}
          </Select></>);
      }
      case "post": return wrap(r, <>{head(r, id)}
        {/* where the goods come in: the ports by sea, the airport by air, the border posts by land */}
        <Select id={id} value={postIn(carriedBy, value.pod, value.podCode) ?? ""}
          onChange={(e) => { const p = POSTS[e.target.value]; set({ pod: p?.name.en ?? "", podCode: p?.locode }); }} className={cx(field, d(r.key))}>
          <option value="">—</option>
          {Object.entries(POSTS).filter(([, p]) => p.mode === carriedBy).map(([pk, p]) => <option key={pk} value={pk}>{tx(p.name.en, p.name.ru)}</option>)}
        </Select></>);
      case "port": {
        const pol = r.key === "pol";
        // (a voyage ending in Russia by land ends at one of its border posts, which no UN/LOCODE lists, and by rail at a
        // crossing or a station inland: picked from the posts)
        if (r.home && (carriedBy === "land" || carriedBy === "rail")) return wrap(r, <>{head(r, id)}
          <Select id={id} value={Object.keys(POSTS).find((p) => POSTS[p].name.en === value.pod) ?? ""}
            onChange={(e) => { const p = POSTS[e.target.value]; set({ pod: p?.name.en ?? "", podCode: p?.locode }); }} className={cx(field, d(r.key))}>
            <option value="">—</option>
            {Object.entries(POSTS).filter(([, p]) => p.mode === carriedBy).map(([pk, p]) => <option key={pk} value={pk}>{tx(p.name.en, p.name.ru)}</option>)}
          </Select></>);
        return wrap(r, <PortPicker id={id} label={say(r.label(ctx))} mode={carriedBy} from={r.home ? HOME.country : s?.origin.from ?? s?.origin.country ?? ""} also={r.home ? undefined : s?.origin.country}
          code={pol ? value.polCode : value.podCode} name={pol ? value.pol : value.pod}
          onChange={(p) => set(pol ? { pol: p?.name ?? "", polCode: p?.code } : { pod: p?.name ?? "", podCode: p?.code })} onType={(q) => set(pol ? { pol: q, polCode: undefined } : { pod: q, podCode: undefined })} />);
      }
      case "consignee": return wrap(r, <>{head(r, id)}
        <Select id={id} value={value.consignee === undefined ? "" : value.consignee || "__other"} onChange={(e) => set({ consignee: e.target.value === "__other" ? "" : e.target.value || undefined })} className={cx(field, d(r.key))}>
          <option value="">—</option>
          {/* a bill made out "to order" is to the shipper's order, endorsed on (URC 522, UCP 600 Art. 20) */}
          {parties.map((p) => <option key={p} value={p}>{p === s?.exporter && toOrderOffered(type, s) ? say(toShipperOrderWords()) : tx(st.orgs[p]?.name.en ?? p, st.orgs[p]?.name.ru ?? st.orgs[p]?.name.en ?? p)}</option>)}
          <option value="__other">{say(ENTRY_UI.someoneElse)}</option>
        </Select></>);
      case "calls": {
        // (the usual ones, then the file's own certificates a credit may call for; the transport document once, as the file holds it)
        const tr = s?.checklist.find((i) => TRANSPORT_ITEMS.includes(i.type));
        const usual = s ? creditCallsUsual(st, s) : [];
        return <Calls key={r.key} value={value.calls ?? []} usual={usual} names={tr ? { [tr.type]: tr.label } : {}} seller={s ? st.orgs[s.exporter]?.short : undefined} onChange={(calls) => set({ calls })} />;
      }
      // (every widget the table has is drawn above: one without its case fails to compile here)
      default: return drawn(r.widget);
    }
  };
  const at = (p: Row["place"]) => rows.filter((r) => (r.place ?? "grid") === p);
  const covers = at("covers");
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">{at("grid").map(draw)}</div>
      {at("calls").map(draw)}
      {/* what it covers: a certificate on the consignment its packages, weight and batches; one on equipment its models */}
      {COVERS_GOODS.includes(type) ? <div>
        <div className="mb-2 text-[13px] font-semibold">{say(ENTRY_UI.whatItCovers)}</div>
        <div className="grid gap-3 sm:grid-cols-3">{covers.map(draw)}</div>
      </div> : covers.length > 1 ? <div className="grid gap-3 sm:grid-cols-2">{covers.map(draw)}</div> : covers.map(draw)}
      {k && <LinesEditor kind={k} type={type} lines={value.lines ?? []} onChange={(lines) => set({ lines })} origin={s?.origin.country ?? "CN"} currency={value.currency ?? s?.currency ?? HOME.currency.code}
        codes={codesAt(st, s, type, part)} fileCodes={s?.lines.map((l) => l.hs) ?? []} foodGoods={!!s?.lines.some((l) => batchedBy(lineOf(l.hs)?.agencies ?? []))}
        counted={k === "packing" && !!s && inParts(st, s)} />}
      {/* (the marks printed on the packages: with each line's packages and weights the invoice stands for the packing list) */}
      {at("after").map((r) => <div key={r.key} className="mt-3">{draw(r)}</div>)}
      {type === "INV" && s && <StandsIn value={value} s={s} st={st} />}
    </div>
  );
}

/** The goods lines a document lists: one card per line, each code looked up in the ТН ВЭД as it is typed. */
// (`counted`: a packing list for an invoice shipped in parts gives each line's quantity, the part this shipment carries:
// engine.ts lotOf, audit R2-111)
function LinesEditor({ kind, type, lines, onChange, origin, currency, codes, fileCodes, foodGoods, counted }: { kind: Kind; type: DocType; lines: Line[]; onChange: (l: Line[]) => void; origin: string; currency: string; codes: string[]; fileCodes: string[]; foodGoods: boolean; counted?: boolean }) {
  const tx = useTx(), say = useSay();
  const doubt = useContext(Doubt), filled = useContext(Filled), missing = useContext(Missing), law = useContext(Law);
  const mark = (k: string) => (missing.includes(k) ? required : doubt.includes(k) ? doubtful : filled.includes(k) && autofilled);
  const { L, lang } = useT();
  // packages and weights are the packing list's: an invoice line shows them only where the invoice states them (read,
  // or added by its sender); a pro-forma, an offer made before anything is packed, never
  const stated = lines.some((l) => l.packages > 0 || l.netKg > 0 || l.grossKg > 0);
  const [weighed, setWeighed] = useState(false);
  const weights = kind === "packing" || (kind === "invoice" && type !== "PROFORMA" && (stated || weighed));
  const put = (i: number, p: Partial<Line>) => onChange(lines.map((l, j) => {
    if (j !== i) return l;
    const n = { ...l, ...p };
    // the value follows quantity × price until the sender types the value itself
    if (kind === "invoice" && ("qty" in p || "unitPrice" in p) && !("value" in p)) n.value = r2(n.qty * n.unitPrice);
    return n;
  }));
  const numIn = (i: number, k: keyof Line, lab: string, step = "any") => (
    <div><label htmlFor={`l${i}-${k}`} className={label}>{lab}</label>
      <input id={`l${i}-${k}`} type="number" min={0} step={step} value={(lines[i][k] as number) || ""} onChange={(e) => put(i, { [k]: e.target.value === "" ? 0 : Number(e.target.value) } as Partial<Line>)} className={cx(field, "ltr", mark(`lines.${i}.${k}`))} /><Check k={`lines.${i}.${k}`} /></div>
  );
  // a food line asks its batch and dates: by the file's code for it, or the document's, or else by the shipment's goods
  const food = (hs: string) => (hs ? batchedBy(lineOf(hs)?.agencies ?? []) : foodGoods);
  // and a medical, health or cosmetic line its batch and dates too, on the packing list and on the invoice: the Ministry
  // of Health releases on an invoice that gives them, and matches them to the certificates of analysis and the samples
  // (Federal Law No. 61-FZ: each batch on its maker's quality certificate)
  const medical = (hs: string) => !!hs && (lineOf(hs)?.agencies ?? []).includes(29);
  const batched = (hs: string) => food(hs) || medical(hs);
  const total = lines.reduce((n, l) => n + (l.value || 0), 0);
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <div className="text-[13px] font-semibold">{say(ENTRY_UI.goodsLinesAsOnThe)}</div>
        {kind === "invoice" && <div className="ltr text-[12.5px] text-muted">{fmtMoney(total, currency, lang)}</div>}
      </div>
      {/* the lines' description is required: said once for the lines, not under each (the owner, c51); its text is never
          compared between documents, the goods are matched by code, quantity, weight and value */}
      {missing.some((k) => /^lines\.\d+\.desc$/.test(k)) && <RequiredNote />}
      <ol className="space-y-3">
        {lines.map((l, i) => {
          // the line's goods as the file has them (picked from the ТН ВЭД): its code isn't asked again, only shown
          // where the document prints a different one; and origin where a document states it (not a packing list)
          // (the file's code the line takes, as the server lays it: engine.ts fileCodeAt)
          const fc = fileCodeAt(fileCodes, codes, i, l.hs), code = fc || l.hs;
          const kw = isTariffCode(code) ? lineOf(code) : undefined;
          const askCode = asksLineCode(type, codes, lines, i), askOrigin = kind !== "packing" && !bareLine(type);
          const span = askCode && askOrigin ? "sm:col-span-2" : askCode || askOrigin ? "sm:col-span-3" : "sm:col-span-4";
          return (
            <li key={i} className="rounded-xl border border-line bg-surface-solid/80 p-3">
              <div className="mb-2 flex items-center justify-between text-[12.5px] text-muted">
                <span>{say(lineNoWords(i + 1))}</span>
                {lines.length > 1 && <button type="button" onClick={() => onChange(lines.filter((_, j) => j !== i))} aria-label={say(removeLineWords(i + 1))} className="rounded p-1 hover:bg-surface-2 hover:text-fg"><Trash2 className="size-4" /></button>}
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                <div className={span}><label htmlFor={`l${i}-desc`} className={label}>{say(ENTRY_UI.description)}</label>
                  <input id={`l${i}-desc`} value={l.desc.en} onChange={(e) => put(i, { desc: { en: e.target.value } })} className={cx(field, mark(`lines.${i}.desc`))} /><Check k={`lines.${i}.desc`} noted /></div>
                {askCode && <div><label htmlFor={`l${i}-hs`} className={cx(label, "inline-flex items-center gap-1")}>{say(ENTRY_UI.hsCode)}<TermHelp term="hs" /></label>
                  <input id={`l${i}-hs`} inputMode="numeric" value={l.hs} onChange={(e) => put(i, { hs: e.target.value.replace(/\D/g, "").slice(0, TARIFF_DIGITS) })} className={cx(field, "ltr font-mono", mark(`lines.${i}.hs`))} /><Check k={`lines.${i}.hs`} /></div>}
                {askOrigin && <div><label htmlFor={`l${i}-origin`} className={label}>{say(ENTRY_UI.origin)}</label>
                  <Select id={`l${i}-origin`} value={l.origin} onChange={(e) => put(i, { origin: e.target.value })} className={cx(field, mark(`lines.${i}.origin`))}>
                    {(!l.origin || type === "INV") && <option value="">—</option>}
                    {countriesBy((n) => tx(n.en, n.ru)).map(([code, n]) => <option key={code} value={code}>{tx(n.en, n.ru)}</option>)}
                  </Select><Check k={`lines.${i}.origin`} />
                  {type === "INV" && !l.origin && <p className="mt-1 text-[12px] text-muted">{say(ENTRY_UI.requiredUnlessYouSendA)}</p>}</div>}
              </div>
              {/* a code that differs from the file's, or none where the document prints none: the sender sees what the file
                  declares, the code the line takes on signing (engine.ts fileCodeAt) */}
              {fc && askCode && (l.hs.length >= 6 || !l.hs) && <p className="mt-1.5 text-[12px] text-muted">{(() => { const f = lineOf(fc), n = f ? lineName(f) : undefined;
                return say(fileDeclaresWords(fc, n)); })()}</p>}
              {!fc && l.hs.length >= 6 && <p className="mt-1.5 text-[12px] text-muted">{kw ? L(lineName(kw)) : isTariffCode(l.hs) && tariffReady() ? say(ENTRY_UI.notALineOfTnved) : say(ENTRY_UI.tnvedUses10Digits)}</p>}
              {kind === "invoice" && <div className="mt-3 grid gap-3 sm:grid-cols-4">
                {numIn(i, "qty", say(ENTRY_UI.quantity))}
                <div><label htmlFor={`l${i}-unit`} className={label}>{say(ENTRY_UI.unit)}</label><input id={`l${i}-unit`} value={unitIn(l.unit, lang)} onChange={(e) => put(i, { unit: e.target.value })} className={cx(field, "ltr", mark(`lines.${i}.unit`))} /><Check k={`lines.${i}.unit`} /></div>
                {numIn(i, "unitPrice", say(ENTRY_UI.unitPrice))}
                {numIn(i, "value", say(ENTRY_UI.value))}
              </div>}
              {counted && <div className="mt-3 grid gap-3 sm:grid-cols-4">{numIn(i, "qty", say(ENTRY_UI.quantity))}</div>}
              {weights && <div className={cx("mt-3 grid gap-3", weighsOnly(type) ? "grid-cols-2" : kind === "packing" ? "grid-cols-2 sm:grid-cols-4" : "sm:grid-cols-3")}>
                {!weighsOnly(type) && numIn(i, "packages", say(ENTRY_UI.packages), "1")}
                {/* what the packages are, in the codes customs declarations use */}
                {kind === "packing" && !weighsOnly(type) && <div><label htmlFor={`l${i}-kind`} className={label}>{say(ENTRY_UI.kindOfPackages)}</label>
                  <Select id={`l${i}-kind`} value={l.kind ?? ""} onChange={(e) => put(i, { kind: e.target.value || undefined })} className={cx(field, mark(`lines.${i}.kind`))}>
                    <option value="">—</option>
                    {Object.entries(PACKAGE_KINDS).map(([code, k]) => <option key={code} value={code}>{L(k.name)}</option>)}
                  </Select><Check k={`lines.${i}.kind`} /></div>}
                {numIn(i, "netKg", say(ENTRY_UI.netKg))}{numIn(i, "grossKg", say(ENTRY_UI.grossKg))}
              </div>}
              {(kind === "packing" && batched(code) || type === "INV" && medical(code)) && (() => {
                // the law's own fields on a food or medical line: starred, and why once under them while one is empty
                const star = (f: string) => law.some((x) => x.key === `lines.${i}.${f}`) && <span className="text-bad"> *</span>;
                const why = law.find((x) => missing.includes(x.key) && x.key.startsWith(`lines.${i}.`))?.why;
                return <div className="mt-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div><label htmlFor={`l${i}-batch`} className={label}>{say(ENTRY_UI.batch)}{star("batch")}</label><input id={`l${i}-batch`} value={l.batch ?? ""} onChange={(e) => put(i, { batch: e.target.value })} className={cx(field, "ltr", mark(`lines.${i}.batch`))} /><Check k={`lines.${i}.batch`} noted /></div>
                    <div><label htmlFor={`l${i}-produced`} className={label}>{say(ENTRY_UI.produced)}{star("produced")}</label><DayInput id={`l${i}-produced`} value={(l.produced ?? "").slice(0, 10)} onChange={(e) => put(i, { produced: e.target.value })} className={cx(field, "ltr", mark(`lines.${i}.produced`))} /><Check k={`lines.${i}.produced`} noted /></div>
                    <div><label htmlFor={`l${i}-expires`} className={label}>{say(ENTRY_UI.expires)}{star("expires")}</label><DayInput id={`l${i}-expires`} value={(l.expires ?? "").slice(0, 10)} onChange={(e) => put(i, { expires: e.target.value })} className={cx(field, "ltr", mark(`lines.${i}.expires`))} /><Check k={`lines.${i}.expires`} noted /></div>
                  </div>
                  {why && <RequiredNote why={why} />}
                </div>;
              })()}
              {/* what the invoice line states beside its description, for box 31 of the declaration (filing.ts box31) */}
              {type === "INV" && <div className="mt-3 grid gap-3 sm:grid-cols-4">
                {(["specs", "maker", "brand", "model"] as const).map((k) => <div key={k}><label htmlFor={`l${i}-${k}`} className={label}>{say(ENTRY_UI[k])}</label><input id={`l${i}-${k}`} value={l[k] ?? ""} onChange={(e) => put(i, { [k]: e.target.value || undefined })} className={cx(field, k !== "specs" && "ltr", mark(`lines.${i}.${k}`))} /><Check k={`lines.${i}.${k}`} /></div>)}
              </div>}
              {type !== "INV" && kind === "packing" && kw?.decree !== undefined && <div className="mt-3 max-w-xs">
                <label htmlFor={`l${i}-model`} className={label}>{say(ENTRY_UI.model)}</label><input id={`l${i}-model`} value={l.model ?? ""} onChange={(e) => put(i, { model: e.target.value })} className={cx(field, "ltr", mark(`lines.${i}.model`))} /><Check k={`lines.${i}.model`} /></div>}
              {/* a vehicle's year of manufacture: its tariff line and whether it may be imported turn on it */}
              {type === "INV" && !!code && onList(VEHICLES, code) && <div className="mt-3 max-w-xs">
                <label htmlFor={`l${i}-year`} className={label}>{say(ENTRY_UI.yearOfManufacture)}{law.some((x) => x.key === `lines.${i}.year`) && <span className="text-bad"> *</span>}</label>
                <input id={`l${i}-year`} type="number" inputMode="numeric" min={1900} max={2100} step={1} value={l.year ?? ""} onChange={(e) => put(i, { year: e.target.value === "" ? undefined : Number(e.target.value) })} className={cx(field, "ltr", mark(`lines.${i}.year`))} /><Check k={`lines.${i}.year`} /></div>}
              {/* excisable goods: what the code leaves open for the excise rate (НК ст. 193; payments.ts exciseLine) */}
              {type === "INV" && (() => {
                const rule = exciseRule(code);
                if (!rule) return null;
                const asks = "ask" in rule ? rule.ask : undefined;
                const abv = "by" in rule ? rule.by.startsWith("abv") : l.excise === "alcohol";
                const hp = "by" in rule && rule.by.startsWith("hp");
                if (!asks && !abv && !hp) return null;
                return <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {asks && <div><label htmlFor={`l${i}-excise`} className={label}>{say(ENTRY_UI.exciseKind)}</label>
                    <Select id={`l${i}-excise`} value={l.excise ?? ""} onChange={(e) => put(i, { excise: (e.target.value || undefined) as ExciseChoice | undefined })} className={cx(field, mark(`lines.${i}.excise`))}>
                      <option value="">—</option>
                      {asks.map((c) => <option key={c} value={c}>{L(EXCISE_CHOICES[c])}</option>)}
                    </Select><Check k={`lines.${i}.excise`} /></div>}
                  {abv && numIn(i, "abv", say(ENTRY_UI.abv))}
                  {hp && numIn(i, "hp", say(ENTRY_UI.enginePower))}
                </div>;
              })()}
            </li>
          );
        })}
      </ol>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => onChange([...lines, blank(lines[lines.length - 1]?.origin ?? origin)])} className={btn.ghost}><Plus className="size-4" />{say(ENTRY_UI.addALine)}</button>
        {kind === "invoice" && type !== "PROFORMA" && !weights && <button type="button" onClick={() => setWeighed(true)} className={btn.ghost}><Plus className="size-4" />{say(ENTRY_UI.addPackagesAndWeights)}</button>}
      </div>
    </div>
  );
}

/** On the commercial invoice: the certificate of origin and the packing list it can stand in for (entry-words.ts standsInBlock). */
function StandsIn({ value, s, st }: { value: Entered; s: Shipment; st: Pick<State, "docs"> }) {
  const say = useSay();
  const m = standsInBlock(st, s, value);
  if (!m) return null;
  return (
    <div className="mt-4 rounded-xl border border-line">
      <div className="border-b border-line px-4 py-2.5">
        <div className="text-[13px] font-semibold">{say(m.title)}</div>
        {m.line && <p className="text-[12px] text-muted">{say(m.line)}</p>}
      </div>
      <ul className="divide-y divide-line">
        {m.rows.map((r) => (
          <li key={r.name.en} className="px-4 py-3">
            <div className="flex items-start gap-2">
              {r.needless ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" /> : <CircleDashed className="mt-0.5 size-4 shrink-0 text-muted" />}
              <div className="min-w-0 text-[13px]"><span className="font-medium">{say(r.name)}</span><span className="text-muted"> · {say(r.says)}</span></div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The documents a credit calls for, ticked as it lists them: the usual ones first, the rest on demand. */
function Calls({ value, usual, names, seller, onChange }: { value: Entered["calls"] & {}; usual: Entered["calls"] & {}; names: Partial<Record<DocType, Bi>>; seller?: Bi; onChange: (v: NonNullable<Entered["calls"]>) => void }) {
  const say = useSay();
  const { L } = useT();
  const [more, setMore] = useState(false);
  // (not one the file's own document already stands for under its name: its sea waybill)
  const rest = BANK_TYPES.filter((t) => !usual.includes(t) && !Object.values(names).some((n) => n?.en === DOC[t].name.en));
  const shown = [...usual, ...rest.filter((t) => more || value.includes(t))];
  const box = (t: (typeof BANK_TYPES)[number]) => (
    <label key={t} className="flex items-center gap-2 text-[13px]">
      <input type="checkbox" checked={value.includes(t)} onChange={(e) => onChange(e.target.checked ? [...value, t] : value.filter((x) => x !== t))} className="size-4 shrink-0 accent-sea-500" />
      {L(names[t] ?? DOC[t].name)}
    </label>
  );
  return (
    <fieldset>
      <legend className={label}>{say(ENTRY_UI.documentsItCallsFor)}</legend>
      {/* what they are: the beneficiary's presentation, later; Sila asks for them once the credit is in */}
      <p className="-mt-0.5 mb-2 text-[12px] text-muted">{say(callsForWords(seller))}</p>
      <div className="grid gap-1.5 sm:grid-cols-2">{shown.map(box)}</div>
      {!more && rest.some((t) => !value.includes(t)) && <button type="button" onClick={() => setMore(true)} className="mt-2 text-[12.5px] font-medium text-accent-text">{say(ENTRY_UI.otherDocuments)}</button>}
    </fieldset>
  );
}
